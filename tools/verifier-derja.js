#!/usr/bin/env node
/**
 * Vérifie que les textes du jeu sont en derja tunisienne et sans faute courante.
 *
 *   node tools/verifier-derja.js            (ou : npm run derja)
 *
 * Parcourt l'interface (js/lang.js, index.html), les questions intégrées (js/topics) et les lots (contenu/lot-N/*.txt)
 * et signale, hors citations « … » :
 *   - les fautes d'orthographe fréquentes (hamza de liaison : « إسم » → « اسم », « إختار » → « اختار », « أكتب » → « اكتب »…) ;
 *   - les mots d'arabe standard ou d'un autre dialecte, avec l'équivalent tunisien (« الذي » → « اللي », « كم » → « قدّاش »…).
 * Les réponses des thèmes « ديني » et « كمّل المثل » ne sont pas vérifiées (versets, hadiths, proverbes).
 * Code de sortie 1 s'il reste quelque chose à corriger.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { loadBundled } = require('./export-seed');

const ROOT = path.resolve(__dirname, '..');
const A = '\\u0621-\\u064A\\u0651\\u064B-\\u0652';

// mot (ou expression) → correction proposée
const ORTHO = {
  'إسم': 'اسم', 'إسمو': 'اسمو', 'إسمها': 'اسمها', 'إسمك': 'اسمك', 'الإسم': 'الاسم', 'بإسم': 'باسم', 'بإسمو': 'باسمو',
  'إختار': 'اختار', 'إختيارات': 'اختيارات', 'الإختيارات': 'الاختيارات', 'إختراع': 'اختراع', 'إخترع': 'اخترع',
  'إستقلال': 'استقلال', 'الإستقلال': 'الاستقلال', 'إستعمل': 'استعمل', 'الإستعمار': 'الاستعمار', 'إكتشف': 'اكتشف',
  'إبدا': 'ابدا', 'إبعث': 'ابعث', 'إضغط': 'اضغط', 'إلعب': 'العب', 'إحكي': 'احكي', 'إسأل': 'اسأل', 'إكتب': 'اكتب',
  'أكتب': 'اكتب', 'أدخل': 'ادخل', 'أوصف': 'اوصف', 'ألعب': 'العب', 'الإثنين': 'الاثنين', 'الإربعاء': 'الأربعاء',
  'الإضحى': 'الأضحى', 'برشة': 'برشا', 'خذى': 'خذا',
};
const DERJA = {
  'الذي': 'اللي', 'التي': 'اللي', 'الذين': 'اللي', 'هذه': 'هاذي', 'هؤلاء': 'هاذوما', 'ذلك': 'هاكا', 'تلك': 'هاكي',
  'ماذا': 'آش / شنوّة', 'لماذا': 'علاش', 'أين': 'وين', 'متى': 'وقتاش', 'كيف حال': 'شنيّة أحوال', 'هل': '(à retirer)',
  'كم': 'قدّاش', 'أنهي': 'أناهو / أناهي', 'يعتبر': 'يتحسب', 'تعتبر': 'تتحسب', 'يسمى': 'يتسمّى', 'تسمى': 'تتسمّى',
  'يقع': 'موجود', 'تقع': 'موجودة', 'تحتوي': 'فيها', 'يحتوي': 'فيه', 'يوجد': 'فمّا', 'توجد': 'فمّا', 'تم': '(tournure active)',
  'فاز': 'ربح', 'فازت': 'ربحت', 'مباراة': 'ماتش', 'جدا': 'برشا', 'جداً': 'برشا', 'فقط': 'برك', 'أيضا': 'زادة', 'أيضاً': 'زادة',
  'الآن': 'توّا', 'لأن': 'خاطر', 'عندما': 'كي', 'منذ': 'من', 'دون': 'بلا', 'بدون': 'بلا', 'ثم': 'و من بعد', 'شيء': 'حاجة',
  'سوف': 'باش', 'يجب': 'لازم', 'ليس': 'موش', 'ليست': 'موش', 'لم': 'ما …ش', 'لن': 'ما …ش', 'قد': '(à retirer)', 'إذا': 'كان',
  'أصبح': 'ولّى', 'أصبحت': 'ولّات', 'توفي': 'مات', 'نحو': 'لـ / قريب', 'حيث': '(reformuler)', 'عنده': 'عندو', 'منه': 'منّو',
  'له': 'ليه', 'لها': 'ليها', 'به': 'بيه', 'بها': 'بيها', 'إليه': 'ليه', 'كانوا': 'كانو', 'إلى': 'لـ',
  // autres dialectes
  'بزاف': 'برشا', 'ديال': 'متاع', 'دابا': 'توّا', 'واش': 'آش / (à retirer)', 'شحال': 'قدّاش', 'كاين': 'فمّا', 'علاه': 'علاش',
  'كيفاه': 'كيفاش', 'وقتاه': 'وقتاش', 'درك': 'توّا', 'عايز': 'نحبّ', 'دلوقتي': 'توّا',
  'كده': 'هكّا', 'إيه': 'آش', 'ليش': 'علاش', 'شو': 'شنوّة', 'هيك': 'هكّا', 'كتير': 'برشا', 'منيح': 'باهي', 'وايد': 'برشا',
  'إيش': 'آش', 'زي': 'كيف', 'عشان': 'باش / خاطر', 'علشان': 'باش / خاطر', 'كمان': 'زادة', 'بتاع': 'متاع', 'بصّ': 'شوف / خزر',
  'يناير': 'جانفي', 'فبراير': 'فيفري', 'أبريل': 'أفريل', 'يونيو': 'جوان', 'يوليو': 'جويلية',
};
// Mots ambigus à ne pas signaler dans ces contextes (noms propres, expressions figées)
const EXCEPTIONS = /هو تشي منه|رضي الله عن(ه|ها|هما|هم)|ذو القرنين|ذو الرمة|لينكد إن|قسماً|بوابة ليس/g;

const rules = [...Object.entries(ORTHO).map(([w, fix]) => ({ w, fix, kind: 'orthographe' })),
  ...Object.entries(DERJA).map(([w, fix]) => ({ w, fix, kind: 'derja' }))]
  .map((r) => ({ ...r, re: new RegExp(`(?<![${A}])${r.w.replace(/ /g, '\\s+')}(?![${A}])`, 'g') }));

const strip = (s) => String(s || '').replace(/«[^»]*»/g, ' ').replace(/"[^"]*"/g, ' ').replace(/“[^”]*”/g, ' ')
  .replace(/[\uFD3E\uFD3F][^\uFD3E\uFD3F]*[\uFD3E\uFD3F]/g, ' ').replace(EXCEPTIONS, ' ')
  .replace(/([0-9]|ألف|مليون)\s*كم/g, ' '); // « 10 كم », « 300 ألف كم » = kilomètres

const found = [];
function check(where, text) {
  const t = strip(text);
  rules.forEach((r) => {
    r.re.lastIndex = 0;
    if (r.re.test(t)) found.push({ where, kind: r.kind, w: r.w, fix: r.fix, text: String(text).slice(0, 110) });
  });
}

// 1. Interface
['js/lang.js', 'index.html', 'confidentialite.html', 'manifest.webmanifest', 'js/words.js'].forEach((rel) => {
  fs.readFileSync(path.join(ROOT, rel), 'utf8').split(/\r?\n/).forEach((line, i) => {
    if (/^\s*(\/\/|\*|\/\*|<!--)/.test(line)) return; // commentaires
    if (/[\u0621-\u064A]/.test(line)) check(`${rel}:${i + 1}`, line);
  });
});

// 2. Questions intégrées
const { topics } = loadBundled();
topics.forEach((t) => {
  check(`${t.id} (thème)`, `${t.name} ${t.description || ''}`);
  const loose = ['din', 'amthal'].includes(t.id);
  t.questions.forEach((q, i) => {
    if (typeof q === 'string') return check(`${t.id} B${i}`, q);
    check(`${t.id} B${i}`, q.q);
    if (!loose) q.a.forEach((a) => check(`${t.id} B${i} (réponse)`, a));
    if (q.f && t.id !== 'amthal') check(`${t.id} B${i} (anecdote)`, q.f);
  });
});

// 3. Lots
fs.readdirSync(path.join(ROOT, 'contenu')).filter((d) => /^lot-\d+$/.test(d)).forEach((d) => {
  fs.readdirSync(path.join(ROOT, 'contenu', d)).filter((f) => f.endsWith('.txt')).forEach((f) => {
    const theme = f.replace('.txt', '');
    const loose = ['din', 'amthal'].includes(theme);
    fs.readFileSync(path.join(ROOT, 'contenu', d, f), 'utf8').split(/\r?\n/).forEach((line, i) => {
      if (!line.includes('|') || /^\s*#/.test(line)) return;
      const [q, good, b1, b2, fact] = line.split('|');
      const where = `${d}/${f}:${i + 1}`;
      check(where, q);
      if (!loose) [good, b1, b2].forEach((a) => check(`${where} (réponse)`, a));
      check(`${where} (anecdote)`, fact);
    });
  });
});

if (!found.length) {
  console.log('✅ Derja tunisienne : aucun mot à corriger.');
  process.exit(0);
}
const byKind = (k) => found.filter((f) => f.kind === k);
[['orthographe', '✏️  Orthographe'], ['derja', '🇹🇳 Mots non tunisiens']].forEach(([k, title]) => {
  const l = byKind(k);
  if (!l.length) return;
  console.log(`\n${title} (${l.length}) :`);
  l.forEach((f) => console.log(`   - ${f.where} : « ${f.w} » → ${f.fix}\n       ${f.text}`));
});
console.log(`\n⚠️ ${found.length} point(s) à relire (certains peuvent être voulus : noms propres, titres…).`);
process.exit(1);



