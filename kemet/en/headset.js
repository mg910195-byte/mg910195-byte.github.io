
const Headset = (() => {
  const P = window.Capacitor?.isNativePlatform?.() ? window.Capacitor.registerPlugin?.('Headset') || window.Capacitor.Plugins?.Headset : null;
  let lock = null;
  const web = t => new Promise((ok, no) => {
    const s = window.speechSynthesis; if (!s) return no(new Error('Voice is not available in this browser'));
    const u = new SpeechSynthesisUtterance(t); u.lang = /[\u0621-\u064A]/.test(t) ? 'ar' : 'en'; const v = s.getVoices().find(v => v.lang.startsWith(u.lang)); if (v) u.voice = v;
    u.onend = ok; u.onerror = e => e.error === 'interrupted' || e.error === 'canceled' ? ok() : no(new Error('Voice did not work in this browser')); s.cancel(); s.speak(u);
  });
  return {
    native: !!P,
    status: async () => { try { return P ? await P.status() : { connected: false, name: '' }; } catch (e) { return { connected: false, name: '' }; } },
    speak: t => P ? P.speak({ text: t }).catch(x => { throw new Error({ NOTTS: 'Text to speech is not working on this phone', NOAR: 'Download the Arabic voice from the phone’s text-to-speech settings' }[x.code] || 'The voice did not work. Try again'); }) : web(t),
    stop: () => { try { P ? P.stop() : window.speechSynthesis?.cancel(); } catch (e) {} },
    awake: on => { try { if (P) return P.awake({ on }); if (on) navigator.wakeLock?.request('screen').then(l => { lock?.release(); lock = l; }, () => {}); else { lock?.release(); lock = null; } } catch (e) {} },
  };
})();
