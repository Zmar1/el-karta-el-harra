#!/usr/bin/env node
/**
 * Banc d'essai de la correction des proverbes « كمّل المثل » (niveau صعيب, js/answer.js).
 *
 *   node tools/test-amthal.js            → cas écrits à la main + contrôle automatique de tous les proverbes
 *   node tools/test-amthal.js -v         → affiche aussi les proverbes impossibles à poser à l'écrit
 *
 * Proverbes contrôlés : ceux du jeu (js/topics/amthal.js) + ceux publiés dans la base (contenu/base-complete.json).
 * Pour chacun : la bonne réponse passe, chaque mauvais choix est refusé, la bonne réponse recopiée AVEC le début
 * du proverbe passe, avec une faute de frappe passe, et la même réponse au sens inversé (négation) est refusée.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { sandbox } = require('./check-catalog');

const ROOT = path.join(__dirname, '..');
const verbose = process.argv.includes('-v');
const game = sandbox({ configured: false });
const run = (code) => game.run(code);
const check = (q, text) => run(`Answer.check(${JSON.stringify(text)}, ${JSON.stringify(q)})`);
const typable = (q) => run(`Answer.typable(${JSON.stringify(q)})`);

/* ---------- Proverbes : jeu + base ---------- */
const byId = new Map();
JSON.parse(run(`JSON.stringify(TOPICS.find((t) => t.id === 'amthal').questions
  .map((x, i) => ({ id: 'amthal-' + i, question: x.q, answers: x.a, correct: x.c })))`))
  .forEach((x) => byId.set(x.id, x));
const dump = path.join(ROOT, 'contenu', 'base-complete.json');
if (fs.existsSync(dump)) {
  const raw = JSON.parse(fs.readFileSync(dump, 'utf8'));
  const list = (Array.isArray(raw) ? raw[0] : raw).questions || [];
  list.filter((x) => x.topic_id === 'amthal' && x.status === 'published' && Array.isArray(x.answers))
    .forEach((x) => byId.set(x.id, { id: x.id, question: x.question, answers: x.answers, correct: x.correct }));
}
const all = [...byId.values()];

let failures = 0;
const fail = (msg) => { failures += 1; console.log(`  ✗ ${msg}`); };

/* ---------- 1. Cas écrits à la main ---------- */
let caseId = 0;
const q = (question, good, wrong) => {
  caseId += 1;
  return { id: `amthal-test-${caseId}`, question: `كمّل المثل: «${question}…»`, answers: [good, ...wrong], correct: 0 };
};
const CASES = [
  // [question, réponses, saisies acceptées, saisies refusées]
  [q('اللي ضربتو يدّو', 'ما يبكيش', ['يضحك', 'يشكي']),
    ['ما يبكيش', 'مايبكيش', 'ما يبكي', 'ما يبكيشش', 'اللي ضربتو يدو ما يبكيش', 'مايبكيييش', 'موش يبكي', 'ما تبكيش'],
    ['يبكي', 'يضحك', 'ما يضحكش', 'يبكي ولا يضحك']],
  [q('إضرب الحديد', 'و هو سخون', ['و هو بارد', 'قبل ما يطيب']),
    ['و هو سخون', 'وهو سخون', 'هو سخون', 'سخون', 'و هو ساخن', 'وهو حامي', 'اضرب الحديد و هو سخون', 'و هو سخن'],
    ['و هو بارد', 'بارد', 'و هو سخون ولا بارد', 'قبل ما يبرد']],
  [q('اللي تعرفو', 'خير من اللي ما تعرفوش', ['كيف اللي ما تعرفوش', 'أخيب من اللي ما تعرفوش']),
    ['خير من اللي ما تعرفوش', 'خير ملي ما تعرفوش', 'احسن من اللي ما تعرفوش', 'أفضل من الي ماتعرفوش', 'خير من اللي ما تعرفهش'],
    ['كيف اللي ما تعرفوش', 'اخيب من اللي ما تعرفوش', 'خير من اللي تعرفو', 'اسوا من اللي ما تعرفوش']],
  [q('دخول الحمّام', 'موش كيف خروجو', ['أصعب من خروجو', 'كيف خروجو']),
    ['موش كيف خروجو', 'مش كيف خروجه', 'ماهوش كيف خروجو', 'موش كي خروجو', 'موش مثل خروجو'],
    ['كيف خروجو', 'اصعب من خروجو', 'خروجو']],
  [q('عصفور في اليد', 'خير من عشرة على الشجرة', ['خير من عشرة في القفص', 'ما يساوي شي قدّام عشرة']),
    ['خير من عشرة على الشجرة', 'خير من عشرة في الشجرة', 'احسن من عشرة فوق الشجرة', 'خير من 10 على الشجرة', 'خير من عشرة على الشجره'],
    ['خير من عشرة في القفص', 'خير من عشرة', 'ما يساوي شي']],
  [q('الجار', 'قبل الدار', ['بعد الدار', 'ولا الدار']),
    ['قبل الدار', 'قبل البيت', 'قبل دار', 'الجار قبل الدار', 'قبلالدار'],
    ['بعد الدار', 'ولا الدار', 'الدار', 'قبل']],
  [q('قطرة قطرة', 'يحمل الواد', ['ينشف الواد', 'يهرب الماء']),
    ['يحمل الواد', 'تحمل الواد', 'يحمل الوادي', 'يحملالواد', 'قطرة قطرة يحمل الواد', 'يحمّل الواد'],
    ['ينشف الواد', 'الواد', 'يهرب الماء']],
  [q('اللي يحفر حفرة لخوه', 'يطيح فيها', ['يلقى فيها كنز', 'يدفن فيها همّو']),
    ['يطيح فيها', 'يطيح', 'طاح فيها', 'يقع فيها', 'يطيح هو فيها', 'يطيحفيها'],
    ['يلقى فيها كنز', 'كنز', 'يدفن فيها']],
  [q('اللي فات', 'مات', ['عاش', 'يعود']),
    ['مات', 'ماات', 'اللي فات مات'],
    ['عاش', 'يعود', 'ما مات', 'فات']],
  [q('من جدّ', 'وجد', ['قعد', 'سكت']),
    ['وجد', 'من جد وجد', 'لقى'],
    ['قعد', 'سكت', 'جد']],
  [q('مدّ ساقيك', 'على قدّ لحافك', ['على قدّ فراشك', 'وين ما تحبّ']),
    ['على قد لحافك', 'على قدّ لحافك', 'عل قد لحافك', 'قد لحافك', 'على قدر لحافك', 'على قد الغطاء'],
    ['على قد فراشك', 'وين ما تحب', 'لحافك ولا فراشك']],
  [q('الكلب في حومتو', 'سبع', ['يعضّ', 'ينبح']),
    ['سبع', 'أسد', 'سبعع'],
    ['يعض', 'ينبح', 'كلب']],
  [q('الطيور', 'على أشكالها تقع', ['تطير مع بعضها', 'ترجع لعشّها']),
    ['على أشكالها تقع', 'على اشكالها تطيح', 'تقع على أشكالها', 'علي اشكالهم تقع'],
    ['تطير مع بعضها', 'ترجع لعشها', 'تقع']],
  [q('الصبر', 'مفتاح الفرج', ['مفتاح الدار', 'باب الجنّة']),
    ['مفتاح الفرج', 'مفتاح  الفرج', 'مفتاح الفرجج', 'الصبر مفتاح الفرج'],
    ['مفتاح الدار', 'باب الفرج', 'مفتاح', 'باب الجنة']],
  [q('اليد الوحدة', 'ما تصفّقش', ['ما تكتبش', 'ما تخدمش']),
    ['ما تصفقش', 'ماتصفقش', 'ما تصفق', 'ما يصفقش'],
    ['تصفق', 'ما تكتبش', 'تخدم']],
  [q('الكذب', 'حبالو قصار', ['يجيب الفلوس', 'يدوم ديما']),
    ['حبالو قصار', 'حباله قصيرة', 'حبالو قصيرين', 'الكذب حبالو قصار'],
    ['يدوم ديما', 'حبالو طوال', 'يجيب الفلوس']],
  [q('عاش ما كسب', 'مات ما خلّى', ['شاف العجب', 'قعد يستنّى']),
    ['مات ما خلّى', 'مات ما خلاش', 'مات و ما خلى شي'],
    ['مات', 'مات خلى', 'شاف العجب']],
];
console.log('1. Cas écrits à la main');
CASES.forEach(([question, yes, no]) => {
  yes.forEach((t) => { if (!check(question, t).ok) fail(`« ${t} » refusé pour « ${question.question} » (attendu : accepté)`); });
  no.forEach((t) => { if (check(question, t).ok) fail(`« ${t} » accepté pour « ${question.question} » (attendu : refusé)`); });
  if (!typable(question)) fail(`« ${question.question} » pas proposable à l'écrit`);
});

/* ---------- 2. Contrôle automatique de tous les proverbes ---------- */
console.log(`2. Contrôle automatique de ${all.length} proverbes`);
const typo = (s) => { // une lettre doublée au milieu du mot le plus long
  const words = s.split(' ');
  const k = words.reduce((best, w, i) => (w.length > words[best].length ? i : best), 0);
  const w = words[k];
  if (w.length < 4) return null;
  const m = Math.floor(w.length / 2);
  words[k] = w.slice(0, m) + w[m] + w.slice(m);
  return words.join(' ');
};
const negated = (s) => (/(^|\s)(ما|موش|مش|لا)\s/.test(s) || /^ما\S+ش(\s|$)/.test(s) ? null : `ما ${s}`);
const startOf = (x) => { const m = x.question.match(/«([^»]+)»/); return (m ? m[1] : x.question.split(':').pop()).replace(/…|\.\.\./g, '').trim(); };
const notTypable = [];
all.forEach((x) => {
  if (!typable(x)) { notTypable.push(x); return; }
  const good = x.answers[x.correct];
  const wrong = x.answers.filter((_, i) => i !== x.correct);
  const where = `${x.id} « ${startOf(x)}… ${good} »`;
  if (!check(x, good).ok) fail(`${where} : la bonne réponse est refusée`);
  wrong.forEach((w) => { if (check(x, w).ok) fail(`${where} : le mauvais choix « ${w} » est accepté`); });
  if (!check(x, `${startOf(x)} ${good}`).ok) fail(`${where} : proverbe recopié en entier refusé`);
  const t = typo(good);
  if (t && !check(x, t).ok) fail(`${where} : faute de frappe « ${t} » refusée`);
  const n = negated(good);
  if (n && check(x, n).ok) fail(`${where} : sens inversé « ${n} » accepté`);
  if (check(x, startOf(x)).ok) fail(`${where} : le début seul est accepté`);
  if (check(x, x.answers.join(' ')).ok) fail(`${where} : les 3 choix à la fois sont acceptés`);
  wrong.forEach((w) => { if (check(x, `${good} ${w}`).ok) fail(`${where} : « bonne + ${w} » accepté`); });
});

// La fin d'un AUTRE proverbe ne doit jamais passer (tout est calculé dans le bac à sable : rapide).
// Exception normale : l'autre réponse est un morceau du même proverbe (« أمّ الاختراع » pour « الحاجة أمّ… »).
const crossed = JSON.parse(run(`(() => {
  const list = ${JSON.stringify(all.filter((x) => !notTypable.includes(x)).map((x) => ({ ...x, full: `${startOf(x)} ${x.answers[x.correct]}` })))};
  const out = [];
  list.forEach((x) => list.forEach((y) => {
    const other = y.answers[y.correct];
    if (x === y || Answer.keyOf(x.full).includes(Answer.keyOf(other))) return;
    if (Answer.check(other, x).ok) out.push(x.id + ' ← « ' + other + ' » (' + y.id + ')');
  }));
  return JSON.stringify(out);
})()`));
crossed.forEach((c) => fail(`fin d'un autre proverbe acceptée : ${c}`));

console.log(`\nProposables à l'écrit : ${all.length - notTypable.length} / ${all.length}`);
if (notTypable.length) {
  console.log(`${notTypable.length} proverbe(s) jamais posés à l'écrit (un mauvais choix a le même sens que la bonne réponse) :`);
  if (verbose) notTypable.forEach((x) => console.log(`  - ${x.id} « ${startOf(x)}… » ${x.answers.join(' / ')} (bonne : ${x.answers[x.correct]})`));
  else console.log('  (détail : node tools/test-amthal.js -v)');
}
console.log(failures ? `\n❌ ${failures} échec(s)` : '\n✅ Tout est bon');
process.exit(failures ? 1 : 0);






