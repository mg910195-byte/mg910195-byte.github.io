/* اللغة: العربي هو الأساس، والإنجليزي ملفاته جوه en/ وبتتعمل وقت البناء */
(() => {
  let l = ''; try { l = localStorage.getItem('kemet-lang'); } catch (e) {}
  const en = l === 'en', d = document.documentElement; window.KLANG = en ? 'en' : 'ar'; d.lang = window.KLANG; d.dir = en ? 'ltr' : 'rtl';
  const v = document.currentScript.src.split('?')[1] || '';
  for (const f of ['cloud', 'boot', 'headset', 'race', 'ui']) document.write(`<script src="${en && f !== 'boot' && f !== 'race' ? 'en/' : ''}${f}.js?${v}"><\/script>`);
})();
