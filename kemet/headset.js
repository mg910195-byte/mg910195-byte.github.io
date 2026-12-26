/* Helmet headset (Cardo and any other Bluetooth headset). In the Android app this uses the native plugin; in a browser, the browser's own voice. */
const Headset = (() => {
  const P = window.Capacitor?.isNativePlatform?.() ? window.Capacitor.registerPlugin?.('Headset') || window.Capacitor.Plugins?.Headset : null;
  let lock = null;
  const web = t => new Promise((ok, no) => {
    const s = window.speechSynthesis; if (!s) return no(new Error('الصوت مش متاح في المتصفح ده'));
    const u = new SpeechSynthesisUtterance(t); u.lang = /[\u0621-\u064A]/.test(t) ? 'ar' : 'en'; const v = s.getVoices().find(v => v.lang.startsWith(u.lang)); if (v) u.voice = v;
    u.onend = ok; u.onerror = e => e.error === 'interrupted' || e.error === 'canceled' ? ok() : no(new Error('الصوت مااشتغلش في المتصفح ده')); s.cancel(); s.speak(u);
  });
  return {
    native: !!P,
    status: async () => { try { return P ? await P.status() : { connected: false, name: '' }; } catch (e) { return { connected: false, name: '' }; } },
    speak: t => P ? P.speak({ text: t }).catch(x => { throw new Error({ NOTTS: 'محرّك النطق مش شغال على الموبايل ده', NOAR: 'نزّل الصوت العربي من إعدادات تحويل النص لكلام في الموبايل' }[x.code] || 'الصوت مااشتغلش. جرّب تاني'); }) : web(t),
    stop: () => { try { P ? P.stop() : window.speechSynthesis?.cancel(); } catch (e) {} },
    awake: on => { try { if (P) return P.awake({ on }); if (on) navigator.wakeLock?.request('screen').then(l => { lock?.release(); lock = l; }, () => {}); else { lock?.release(); lock = null; } } catch (e) {} },
  };
})();
