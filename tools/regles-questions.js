#!/usr/bin/env node
/**
 * Règles de qualité des nouvelles questions — module commun à tools/generer.js et tools/review-lot.js.
 *
 *   node tools/regles-questions.js contenu/lot-9        → contrôle les .txt et .a-revoir.md d'un lot (rapport)
 *
 * Une question sert aux 3 niveaux du jeu (js/core.js) :
 *   ساهل   : 2 choix (bonne réponse + 1 mauvaise)  → la question doit être juste, claire, et avoir du sens ;
 *   متوسّط : 3 choix                               → les propositions ne sont pas dans la question et se ressemblent ;
 *   صعيب   : réponse écrite (si « typable »)       → réponse courte, sans mauvaise réponse trop proche.
 *
 * Règles bloquantes (erreurs) :
 *   R1 format       longueurs, 3 réponses différentes, pas de « | », pas de caractère abîmé ;
 *   R2 doublon      la question existe déjà SOUS AUCUNE FORME : jeu, tous les lots (validés ET à revoir),
 *                   base en ligne (questions publiées) et, si présent, export complet de la base
 *                   (contenu/base-complete.json : brouillons et archivées compris), TOUS thèmes confondus ;
 *   R3 indice       ni la bonne réponse ni un mot-clé propre à elle dans l'énoncé ; aucune proposition dans l'énoncé ;
 *   R4 propositions même nature (nombre ↔ nombre, « سورة … » ↔ « سورة … »), longueurs comparables, pas de « كلّ / لا شيء ».
 * Avertissement :
 *   R5 écrit        question non jouable au niveau صعيب (réponse trop longue ou mauvaise réponse trop proche) :
 *                   acceptée pour ساهل / متوسّط, mais à éviter (objectif : ≥ 70 % du lot jouable à l'écrit).
 * Le reste (exactitude, « pas trop facile », intérêt) est contrôlé par la 2e passe IA puis par la relecture humaine.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { loadBundled } = require('./export-seed');
const { clean, norm } = require('./lot-to-sql');

const ROOT = path.resolve(__dirname, '..');
const CONTENU = path.join(ROOT, 'contenu');
const LIVE_CACHE = path.join(CONTENU, '.catalogue-en-ligne.json');
const FULL_EXPORT = path.join(CONTENU, 'base-complete.json');

// ---------------------------------------------------------------- texte
const strong = (s) => norm(s).replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
  .replace(/[«»"'“”‘’؟?!.,،:;؛()[\]\-–—…/]/g, ' ').replace(/\s+/g, ' ').trim();
const tokens = (s) => strong(s).split(' ').filter(Boolean);
// Racine simple : préfixes (و ف ب ل ك + ال) et suffixes fréquents
function stem(w) {
  let x = w.replace(/^(و|ف|ب|ل|ك)?(ال)/, '');
  if (x.length > 4) x = x.replace(/^(و|ف|ب|ل)/, '');
  if (x.length > 4) x = x.replace(/(ات|ين|ون|يه|ها|هم|و|ه|ي)$/, '');
  return x;
}
const STOP = new Set(['شنوه', 'شنيه', 'شكون', 'اللي', 'متاع', 'متاعو', 'متاعها', 'هو', 'هي', 'في', 'من', 'على', 'و', 'ما',
  'الي', 'قداش', 'وين', 'كيفاش', 'علاش', 'وقتاش', 'كان', 'عند', 'عندو', 'سنه', 'عام', 'كمل', 'المثل', 'هاذي', 'هذا',
  'بين', 'مع', 'او', 'ولا', 'لا', 'كل', 'برشا', 'اسم', 'شنيا', 'تونس', 'التونسي', 'التونسيه', 'the', 'of', 'and', 'de', 'la', 'le', 'les', 'du', 'des']);
const contentWords = (s) => new Set(tokens(s).filter((w) => w.length >= 3 && !STOP.has(w)).map(stem).filter((w) => w.length >= 3));
const answerKey = (s) => tokens(s).map((w) => w.replace(/^ال/, '')).join(' ');

function jaccard(a, b) {
  let inter = 0;
  a.forEach((w) => { if (b.has(w)) inter += 1; });
  const union = a.size + b.size - inter;
  return union ? inter / union : 0;
}

// ---------------------------------------------------------------- tout ce qui existe déjà
function readLotLines(file) {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8').split(/\r?\n/)
    .filter((l) => l.includes('|') && !/^\s*[#↳>]/.test(l) && !/^question\s*\|/i.test(l.trim()))
    .map((l) => {
      const [q = '', good = '', b1 = '', b2 = '', fact = ''] = l.split('|').map(clean);
      return { q, good, bad: [b1, b2], fact };
    })
    .filter((x) => x.q);
}

function configKeys() {
  const src = fs.readFileSync(path.join(ROOT, 'js', 'config.js'), 'utf8');
  const get = (f) => ((src.match(new RegExp(`${f}:\\s*'([^']*)'`)) || [])[1] || '').trim();
  return { url: get('supabaseUrl').replace(/\/+$/, ''), key: get('supabasePublishableKey') || get('supabaseAnonKey') };
}

// Questions publiées en ligne (lecture seule, comme le jeu) ; copie locale si pas de réseau
async function liveQuestions() {
  const { url, key } = configKeys();
  if (url && key) {
    try {
      const res = await fetch(`${url}/rest/v1/rpc/game_catalog`, {
        method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: '{"known":null}',
        signal: AbortSignal.timeout(30000),
      });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.questions)) {
          fs.writeFileSync(LIVE_CACHE, JSON.stringify(json.questions), 'utf8');
          return { list: json.questions, from: 'en ligne' };
        }
      }
    } catch (_) { /* hors ligne : copie locale */ }
  }
  if (fs.existsSync(LIVE_CACHE)) return { list: JSON.parse(fs.readFileSync(LIVE_CACHE, 'utf8')), from: 'copie locale' };
  return { list: [], from: 'indisponible' };
}

/**
 * Toutes les questions connues, tous thèmes : [{ topic, q, good, bad, fact, src }]
 *   exclude : nom de lot à ignorer (ex. le lot qu'on est en train de trier)
 */
async function loadKnown({ exclude = '' } = {}) {
  const out = [];
  const stats = {};
  const add = (src, topic, q, good, bad, fact) => {
    if (!q) return;
    out.push({ topic, q, good: good || '', bad: bad || [], fact: fact || '', src });
    stats[src] = (stats[src] || 0) + 1;
  };
  const { topics } = loadBundled();
  topics.forEach((t) => t.questions.forEach((q) => {
    if (typeof q === 'string') add('jeu', t.id, q, '', []);
    else add('jeu', t.id, q.q, q.a[q.c], q.a.filter((_, i) => i !== q.c), q.f);
  }));
  fs.readdirSync(CONTENU).filter((d) => /^lot-\d+$/.test(d) && d !== exclude).forEach((d) => {
    fs.readdirSync(path.join(CONTENU, d)).filter((f) => /\.(txt|a-revoir\.md)$/.test(f)).forEach((f) => {
      const topic = f.replace(/\.(txt|a-revoir\.md)$/, '');
      readLotLines(path.join(CONTENU, d, f)).forEach((x) => add(d, topic, x.q, x.good, x.bad, x.fact));
    });
  });
  const live = await liveQuestions();
  live.list.forEach((q) => add('base en ligne', q.topic, q.q, Array.isArray(q.a) ? q.a[q.c] : '',
    Array.isArray(q.a) ? q.a.filter((_, i) => i !== q.c) : [], q.f));
  if (fs.existsSync(FULL_EXPORT)) {
    const rows = JSON.parse(fs.readFileSync(FULL_EXPORT, 'utf8'));
    (Array.isArray(rows) ? rows : []).forEach((r) => add(`base complète (${r.status || '?'})`, r.topic_id, r.question,
      Array.isArray(r.answers) ? r.answers[r.correct] : '', Array.isArray(r.answers) ? r.answers.filter((_, i) => i !== r.correct) : [],
      r.fact));
  }
  return { known: out, stats, live: live.from, full: fs.existsSync(FULL_EXPORT) };
}

// ---------------------------------------------------------------- R2 doublons
const poolEntry = (k) => ({ ...k, key: strong(k.q), words: contentWords(k.q), goodKey: answerKey(k.good) });
const makePool = (known) => known.map(poolEntry);

function duplicateOf(it, topic, pool) {
  const key = strong(it.question);
  const w = contentWords(it.question);
  const g = answerKey(it.good);
  const meaningful = g.length >= 4 && !/^\d+$/.test(g.replace(/\s/g, ''));
  for (const p of pool) {
    if (p.key === key) return { p, why: 'même question' };
    const j = jaccard(w, p.words);
    if (j >= 0.55) return { p, why: `question presque identique (${Math.round(j * 100)} %)` };
    if (g && p.goodKey === g && j >= 0.2) return { p, why: 'même fait (même réponse, mots proches)' };
    if (meaningful && p.topic === topic && p.goodKey === g) return { p, why: 'même bonne réponse déjà dans le thème' };
  }
  return null;
}

// ---------------------------------------------------------------- R3 indices
function leakOf(it) {
  const q = ` ${strong(it.question)} `;
  const g = strong(it.good);
  if (g.length >= 3 && q.includes(` ${g} `)) return 'la bonne réponse est écrite dans la question';
  const qStems = new Set(tokens(it.question).map(stem));
  const badStems = new Set(it.bad.flatMap((b) => tokens(b).map(stem)));
  const hit = tokens(it.good).filter((w) => w.length >= 3 && !STOP.has(w)).map(stem)
    .find((s) => s.length >= 3 && qStems.has(s) && !badStems.has(s));
  if (hit) return `un mot de la bonne réponse (« ${hit} ») est dans la question, pas dans les mauvaises : indice`;
  const inQ = it.bad.find((b) => strong(b).length >= 3 && q.includes(` ${strong(b)} `));
  if (inQ) return `une mauvaise réponse (« ${inQ} ») est écrite dans la question`;
  return null;
}

// ---------------------------------------------------------------- R4 propositions
const CATEGORY = new Set(['سوره', 'غزوه', 'جبل', 'جبال', 'شلالات', 'معركه', 'مدينه', 'صلاه', 'منظمه', 'نهر', 'وادي', 'بحر',
  'خليج', 'جزيره', 'جزر', 'مضيق', 'سلسله', 'حزب', 'جامع', 'مسجد', 'قصر', 'باب', 'ملعب', 'نادي', 'منتخب', 'فيلم', 'اغنيه',
  'كتاب', 'روايه', 'مهرجان', 'بحيره', 'صحراء', 'قناه', 'عمق', 'ايام', 'سيدي', 'برج', 'حلف', 'غار', 'بيعه', 'صلح']);
const hasDigit = (s) => /[0-9٠-٩]/.test(s);

function distractorProblem(it) {
  const answers = [it.good, ...it.bad];
  if (answers.some((a) => /(^|\s)(كل|الكل|جميع|لا شيء|ولا واحد|حتى حد)(\s|$)/.test(strong(a)))) {
    return 'proposition « كلّ / لا شيء » : réponse devinable';
  }
  if (hasDigit(it.good) !== hasDigit(it.bad[0]) || hasDigit(it.good) !== hasDigit(it.bad[1])) {
    return 'nombre contre texte : les 3 propositions doivent être de même nature';
  }
  const head = (s) => (tokens(s)[0] || '').replace(/^ال/, '');
  const h = head(it.good);
  if (CATEGORY.has(h) && it.bad.some((b) => head(b) !== h)) {
    return `la bonne réponse commence par « ${h} … » et pas les mauvaises : même forme obligatoire`;
  }
  const len = answers.map((a) => a.length);
  if (it.good.length > 15 && it.good.length > 2 * Math.max(...len.slice(1))) return 'bonne réponse bien plus longue : devinable';
  if (Math.min(...len) * 4 < Math.max(...len) && Math.max(...len) > 20) return 'longueurs des propositions trop différentes';
  return null;
}

// ---------------------------------------------------------------- R5 niveau صعيب (vraies règles du jeu, js/answer.js)
let game = null;
let tmpId = 0;
function typable(it, topic = '') {
  if (!game) game = require('./check-catalog').sandbox({ configured: false });
  tmpId += 1;
  // Préfixe du thème : les proverbes (amthal-…) sont corrigés par le sens, comme dans le jeu
  const id = `${topic ? `${topic}-` : ''}__regle-${tmpId}`;
  const q = { id, question: it.question, answers: [it.good, ...it.bad], correct: 0 };
  return game.run(`(() => { ANSWERS[${JSON.stringify(id)}] = ${JSON.stringify(it.variants || [])};
    return Answer.typable(${JSON.stringify(q)}); })()`);
}

// ---------------------------------------------------------------- contrôle complet
function formatProblem(it) {
  const answers = [it.good, ...it.bad];
  if (it.question.length < 10 || it.question.length > 250) return 'question trop courte ou trop longue';
  if (answers.some((a) => !a)) return 'il manque une réponse';
  if (answers.some((a) => a.length > 80)) return 'réponse trop longue';
  if (new Set(answers.map(strong)).size < 3) return 'réponses identiques';
  if ([it.question, ...answers, it.fact || ''].some((s) => s.includes('|') || s.includes('\uFFFD'))) return 'caractère interdit (| ou abîmé)';
  if ((it.fact || '').length > 250) return 'anecdote trop longue';
  if (/\([^)]*\p{Script=Latin}/u.test(it.question)) return 'indice en alphabet latin entre parenthèses';
  if (/يعرفوه\s*بـ|يسمّيوه|يتسمّى/.test(it.question) && leakOf(it)) return 'la question donne le nom';
  return null;
}

/** → { errors: [...], warnings: [...], typable: bool } ; it = { question, good, bad: [2], fact, variants: [] } */
function checkItem(it, topic, pool) {
  const errors = [];
  const f = formatProblem(it);
  if (f) errors.push(`R1 ${f}`);
  const d = duplicateOf(it, topic, pool);
  if (d) errors.push(`R2 doublon (${d.why}) : « ${d.p.q} » [${d.p.src}, ${d.p.topic}]`);
  const l = leakOf(it);
  if (l) errors.push(`R3 ${l}`);
  const p = distractorProblem(it);
  if (p) errors.push(`R4 ${p}`);
  const t = !f && typable(it, topic);
  const warnings = t ? [] : ['R5 pas jouable au niveau صعيب (réponse longue ou mauvaise réponse trop proche)'];
  return { errors, warnings, typable: !!t };
}

// Consigne commune aux générateurs (reprise dans le prompt)
const REGLES_PROMPT = `CHAQUE QUESTION SERT AUX 3 NIVEAUX DU JEU :
- ساهل (2 choix : la bonne + 1 mauvaise) : la question est juste, claire, logique, elle a du sens et apprend quelque chose ;
- متوسّط (3 choix) : AUCUNE proposition n'est écrite ni suggérée dans la question ; les 3 propositions se RESSEMBLENT
  (même nature, même forme, même longueur, même époque ou même ordre de grandeur) pour que la réponse ne soit pas évidente ;
- صعيب (le joueur ÉCRIT la réponse) : bonne réponse COURTE (1 à 3 mots, ou un nombre), sans orthographe compliquée,
  et aucune mauvaise réponse ne s'écrit presque pareil ; donne les variantes d'écriture (français, sans « ال »…).
INTERDIT : question déjà dans le jeu SOUS N'IMPORTE QUELLE FORME (même fait demandé autrement, question inversée,
autre thème) ; question trop facile (tout le monde sait, ou se résout par élimination) ; question sans intérêt
(chiffre arbitraire, détail inutile) ; question ambiguë ou discutée.`;

module.exports = { loadKnown, makePool, poolEntry, checkItem, duplicateOf, leakOf, distractorProblem, typable, strong, REGLES_PROMPT, readLotLines };

// ---------------------------------------------------------------- en ligne de commande : contrôle d'un lot
if (require.main === module) {
  (async () => {
    const dir = path.resolve(process.argv[2] || '');
    if (!process.argv[2] || !fs.existsSync(dir)) {
      console.error('Usage : node tools/regles-questions.js contenu/lot-N');
      process.exit(1);
    }
    const lot = path.basename(dir);
    const { known, stats, live, full } = await loadKnown({ exclude: lot });
    const pool = makePool(known);
    console.log(` ${known.length} questions connues (${Object.entries(stats).map(([k, v]) => `${k} : ${v}`).join(', ')})`);
    console.log(`   base en ligne : ${live}${full ? '' : ' — astuce : exporte la base complète (archivées comprises) dans contenu/base-complete.json'}`);
    let total = 0;
    let bad = 0;
    let typed = 0;
    fs.readdirSync(dir).filter((f) => /\.(txt|a-revoir\.md)$/.test(f)).sort().forEach((f) => {
      const topic = f.replace(/\.(txt|a-revoir\.md)$/, '');
      const lines = fs.readFileSync(path.join(dir, f), 'utf8').split(/\r?\n/);
      lines.forEach((line, i) => {
        if (!line.includes('|') || /^\s*[#↳>]/.test(line) || /^question\s*\|/i.test(line.trim())) return;
        const [question = '', good = '', b1 = '', b2 = '', fact = '', v = ''] = line.split('|').map(clean);
        const it = { question, good, bad: [b1, b2], fact, variants: v.split(/[;\u061B]/).map(clean).filter(Boolean) };
        total += 1;
        const r = checkItem(it, topic, pool);
        if (r.typable) typed += 1;
        if (r.errors.length) {
          bad += 1;
          console.log(`❌ ${f}:${i + 1}  ${question}\n   ${r.errors.join('\n   ')}`);
        } else if (r.warnings.length) console.log(`⚠️  ${f}:${i + 1}  ${question}\n   ${r.warnings.join('\n   ')}`);
        pool.push(poolEntry({ topic, q: question, good, bad: [b1, b2], src: `${lot}/${f}` }));
      });
    });
    console.log(`\n ${total} questions : ${total - bad} conformes, ${bad} à corriger ou retirer ; `
      + `${total ? Math.round((typed / total) * 100) : 0} % jouables au niveau صعيب.`);
    process.exitCode = bad ? 1 : 0;
  })();
}
