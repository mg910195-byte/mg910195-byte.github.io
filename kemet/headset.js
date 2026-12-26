/* Helmet headset (Cardo and any other Bluetooth headset). In the Android app this uses the native plugin; in a browser, the browser's own voice. */
const Headset = (() => {
  const P = window.Capacitor?.isNativePlatform?.() ? window.Capacitor.registerPlugin?.('Headset') || window.Capacitor.Plugins?.Headset : null;
  let lock = null;
  const web = t => new Promise((ok, no) => {
    const s = window.speechSynthesis; if (!s) return no(new Error('الصوت مش متاح في المتصفح ده'));
    const u = new SpeechSynthesisUtterance(t); u.lang = 'ar'; const v = s.getVoices().find(v => v.lang.startsWith('ar')); if (v) u.voice = v;
    u.onend = ok; u.onerror = e => e.error === 'interrupted' || e.error === 'canceled' ? ok() : no(new Error('الصوت مااشتغلش في المتصفح ده')); s.cancel(); s.speak(u);
  });
  return {
    native: !!P,
    status: async () => { try { return P ? await P.status() : { connected: false, name: '' }; } catch (e) { return { connected: false, name: '' }; } },
    speak: t => P ? P.speak({ text: t }) : web(t),
    stop: () => { try { P ? P.stop() : window.speechSynthesis?.cancel(); } catch (e) {} },
    awake: on => { try { if (P) return P.awake({ on }); if (on) navigator.wakeLock?.request('screen').then(l => { lock?.release(); lock = l; }, () => {}); else { lock?.release(); lock = null; } } catch (e) {} },
  };
})();
