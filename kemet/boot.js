/* يشغّل Store على السيرفر. KEMET_EMU للاختبارات بس. */
const Store = (() => {
  const a = firebase.initializeApp(window.KEMET_FIREBASE), emu = window.KEMET_EMU;
  if (emu) { a.auth().useEmulator('http://127.0.0.1:9099', { disableWarnings: true }); a.firestore().useEmulator('127.0.0.1', 8080); }
  a.firestore().enablePersistence().catch(() => {});
  a.auth().languageCode = window.KLANG || 'ar';
  return makeCloud(firebase, a, localStorage);
})();
