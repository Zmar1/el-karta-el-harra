#!/usr/bin/env node
/**
 * Générateur de questions par IA (Google Gemini, niveau GRATUIT) : l'IA rédige, une 2e IA vérifie, toi tu valides.
 *
 *   node tools/generer.js <thème> [nombre] [--sujet "تاريخ الحفصيين"] [--niveau moyen|difficile|mixte]
 *                         [--modele gemini-flash-latest] [--sans-verif]
 *
 *   ex. node tools/generer.js tunisie 30 --sujet "الحركة الوطنية"
 *
 * Clé gratuite : https://aistudio.google.com/apikey → fichier « .env » à la racine du projet :
 *   GEMINI_API_KEY=ta_clé
 * (« .env » est ignoré par git : la clé ne part jamais sur GitHub.)
 *
 * Déroulement, par paquets de 10 (sans --sujet : un sous-sujet différent par paquet, voir SOUS_SUJETS) :
 *   1. Rédaction : consigne détaillée (derja, 3 niveaux du jeu, 3 réponses plausibles et homogènes, anecdote,
 *      variantes FR), exemples et LISTE de toutes les questions existantes du thème (jeu, lots, base en ligne,
 *      export complet contenu/base-complete.json s'il existe).
 *   2. Contrôles locaux : règles de tools/regles-questions.js (format, doublons sous toutes formes et tous thèmes,
 *      indice dans la question, propositions homogènes, jouable à l'écrit).
 *   3. Vérification : une 2e passe, avec la recherche Google, contrôle chaque fait, l'unicité de la bonne réponse,
 *      l'anecdote, la difficulté (pas trop facile) et l'équilibre des propositions.
 *   4. Résultat : TOUTES les propositions → contenu/<lot>/<thème>.a-revoir.md (aucun .txt n'est écrit).
 * Ensuite : « node tools/review-lot.js <lot> » (tri conservateur → .txt), relecture, puis « node tools/lot-to-sql.js <lot> ».
 * Pour les 9 thèmes d'un coup : « node tools/generer-tous.js --count 100 ».
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { loadBundled } = require('./export-seed');
const { clean } = require('./lot-to-sql');
const rules = require('./regles-questions');

const ROOT = path.resolve(__dirname, '..');
const CONTENU = path.join(ROOT, 'contenu');
const MAJ = path.join(ROOT, 'supabase', 'maj');
// Aucun fichier .txt n'est créé ni rempli par ce générateur.

const BATCH = 10;      // questions validées visées par appel
const EXTRA = 3;       // questions demandées en plus (compensent les rejets)
const PAUSE = 6000;    // ms entre deux appels (niveau gratuit : ~10 requêtes / minute)

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- consignes par thème
const GUIDE = {
  tunisie: `Histoire de la Tunisie (Carthage punique, Numides, Afrique romaine, Vandales, conquête arabe, Aghlabides,
Fatimides, Zirides, Hafsides, Ottomans, Husseinites, protectorat, mouvement national, indépendance), patrimoine et
sites, villes et régions, traditions, artisanat, cuisine, fêtes, dialecte, personnalités. Pas de politique partisane
récente (après 2011) ni de sujets qui divisent.`,
  culture: `Culture générale : littérature (arabe, tunisienne, mondiale), philosophie, arts, grandes inventions,
histoire mondiale, langues, monnaies, institutions internationales.`,
  geographie: `Géographie : pays, capitales non évidentes, fleuves, montagnes, déserts, lacs, détroits, îles, records
naturels, frontières ; Tunisie, Maghreb, monde arabe et monde. Pas de chiffres qui changent chaque année
(population exacte…), sauf avec une date et un ordre de grandeur nettement différent pour les mauvaises réponses.`,
  sciences: `Sciences : corps humain, biologie, chimie (éléments, formules), physique, astronomie, mathématiques,
inventeurs et savants (y compris savants arabes et musulmans), technologie.`,
  'cinema-musique': `Cinéma et musique : cinéma tunisien (Férid Boughedir, Moufida Tlatli, Nouri Bouzid…), arabe et
mondial ; musique tunisienne (malouf, mezoued, Saliha, Hédi Jouini, Ali Riahi, Lotfi Bouchnak, Saber Rebaï…),
arabe (Oum Kalthoum, Fairouz, Abdelhalim…) et internationale ; festivals (JCC, Carthage, Hammamet).`,
  sport: `Sport : football tunisien (Espérance, Club Africain, Étoile du Sahel, CS Sfaxien, sélection, CAN 2004,
Coupes du monde), athlétisme et JO (Mohamed Gammoudi, Oussama Mellouli, Habiba Ghribi, Ahmed Hafnaoui…), tennis
(Ons Jabeur), handball, et grands faits du sport mondial. Uniquement des résultats définitifs (pas de saison en cours).`,
  alghaz: `Devinettes et énigmes (ألغاز) en derja : devinettes traditionnelles, jeux de mots, petites énigmes logiques
ou mathématiques. Une seule réponse logique, sans contestation possible. Mauvaises réponses tentantes. Anecdote
facultative (peut être vide).`,
  din: `Religion (islam) : Coran (sourates, versets, nombre, ordre), prophètes, sîra, compagnons, piliers, histoire
islamique, mosquées célèbres (dont la Zitouna et Okba à Kairouan). UNIQUEMENT des faits consensuels et vérifiables ;
aucun avis juridique (fatwa), aucune question qui oppose écoles ou courants ; JAMAIS de hadith inventé ou approximatif ;
préciser sourate/verset quand c'est utile. Ton respectueux.`,
  amthal: `Proverbes tunisiens (أمثال تونسية) AUTHENTIQUES et connus : « كمّل المثل: … » (le début du proverbe dans la
question, la fin dans les réponses) UNIQUEMENT. INTERDIT : les questions « شنوّة معنى المثل » (deviner le sens). Ne JAMAIS
inventer ni modifier un proverbe. L'anecdote commence par « معناه: » et explique le sens en derja.`,
  choufli: `Sitcom tunisienne « Choufli Hal » (شوفلي حل) : UNIQUEMENT l'HISTOIRE de la série (déroulement, intrigues
des saisons, personnages, liens de parenté, métiers des personnages, situations, lieux de l'histoire). INTERDIT : réalisateur,
scénariste, acteurs, chaîne, dates de diffusion, nombre d'épisodes ou de saisons, coulisses. Repères sûrs (Wikipédia) :
Slimane (طبيب نفساني) partage sa salle d'attente avec la voyante Jannet (propriétaire de l'immeuble) ; sa mère Fadhila
(mariée à Hattab puis Omrane) ; Sboui, son demi-frère, secrétaire puis coursier ; Zeineb (femme de Slimane), Amani et
Fatma (leurs filles) ; Azza (fille adoptive de Jannet, femme de Sboui, jumeaux Omrane et Sabra) ; Dalenda « Daddou » ;
Kalthoum et « Sidi Daoued » ; Douja et Houssi ; Foufa et Taïeb ; Béji Matrix ; Farid « Fouchika ». Ne JAMAIS inventer
un personnage, un lien de parenté, une réplique ou un épisode ; les mauvaises réponses sont d'autres personnages ou lieux
de la série.`,
};

const NIVEAUX = {
  moyen: 'niveau INTERMÉDIAIRE : un Tunisien cultivé connaît la réponse, les autres hésitent.',
  difficile: 'niveau DIFFICILE : pour les passionnés ; la réponse s\'apprend, elle ne se devine pas.',
  mixte: 'environ 40 % de niveau INTERMÉDIAIRE (un Tunisien cultivé sait) et 60 % de niveau DIFFICILE (passionnés).',
};

// Sous-sujets : sans --sujet, chaque paquet en prend un autre (variété, volume, moins de doublons)
const SOUS_SUJETS = {
  tunisie: ['Carthage punique', 'Numides et Afrique romaine', 'conquête arabe, Aghlabides et Fatimides', 'Zirides et Hafsides',
    'époque ottomane et beys husseinites', 'protectorat et mouvement national', 'patrimoine et sites archéologiques',
    'villes, régions et gouvernorats', 'artisanat et métiers traditionnels', 'cuisine et pâtisserie tunisiennes',
    'fêtes, traditions et costumes', 'mots et expressions du dialecte', 'personnalités tunisiennes (savants, écrivains, artistes)',
    'nature, faune, flore, îles et oasis de Tunisie'],
  culture: ['littérature arabe classique', 'littérature mondiale', 'philosophie', 'peinture et sculpture', 'architecture',
    'grandes inventions et découvertes', 'histoire ancienne', 'Moyen Âge et monde islamique', 'histoire moderne',
    'XXe siècle', 'langues et écritures', 'mythologies', 'institutions et organisations internationales', 'monnaies et économie'],
  geographie: ['Afrique', 'Maghreb et monde arabe', 'Europe', 'Asie', 'Amériques', 'Océanie et pôles', 'fleuves et lacs',
    'montagnes et volcans', 'déserts et climats', 'îles, détroits et mers', 'frontières et enclaves', 'records naturels',
    'géographie de la Tunisie', 'villes célèbres et leurs surnoms'],
  sciences: ['corps humain', 'biologie animale', 'botanique', 'chimie et éléments', 'physique', 'astronomie',
    'mathématiques', 'savants arabes et musulmans', 'grands savants et inventeurs', 'géologie et Terre', 'médecine et santé',
    'technologie et informatique', 'unités et mesures', 'écologie et environnement'],
  'cinema-musique': ['cinéma tunisien', 'cinéma égyptien et arabe', 'cinéma mondial (réalisateurs)', 'films d\'animation',
    'malouf et musique tunisienne traditionnelle', 'chanson tunisienne moderne', 'grands chanteurs arabes', 'compositeurs et paroliers',
    'instruments de musique', 'musique classique', 'musique internationale', 'festivals', 'séries et feuilletons tunisiens',
    'comédiens et comédiennes'],
  sport: ['football tunisien (clubs)', 'sélection tunisienne', 'Coupe d\'Afrique des nations', 'Coupe du monde',
    'Jeux olympiques', 'athlétisme', 'tennis', 'handball', 'basket et volley', 'natation', 'sports de combat',
    'règles des sports', 'records et légendes du sport mondial', 'stades et compétitions de clubs'],
  alghaz: ['devinettes traditionnelles tunisiennes (objets de la maison)', 'devinettes sur la nature et les animaux',
    'devinettes sur le corps humain', 'jeux de mots', 'petites énigmes logiques', 'énigmes mathématiques simples',
    'énigmes sur le temps et le calendrier', 'devinettes sur les métiers et les outils'],
  din: ['prophètes dans le Coran', 'sourates (noms, ordre, contenu)', 'sîra du Prophète', 'compagnons et compagnes',
    'piliers et adoration (faits consensuels)', 'histoire islamique', 'mosquées et lieux saints', 'Ramadan et fêtes',
    'savants musulmans et imams', 'récits coraniques'],
  amthal: ['proverbes sur le travail et l\'argent', 'proverbes sur la famille et les voisins', 'proverbes sur la parole',
    'proverbes sur la patience et le destin', 'proverbes sur l\'amitié', 'proverbes sur la nourriture', 'proverbes sur la ruse',
    'proverbes sur les animaux'],
  choufli: ['saison 1 : le cabinet et la voyante', 'saison 2 : Sboui au chômage, Dalenda secrétaire',
    'saison 3 : fiançailles de Sboui et Azza, Fouchika', 'saison 4 : la maison d\'Ennasr, le bac d\'Amani',
    'saison 5 : le spa de Zeineb, les jumeaux', 'saison 6 : la pub de Sboui, le mariage de Dalenda',
    'le téléfilm du Nouvel An', 'famille de Slimane (liens de parenté)', 'voisins de l\'immeuble',
    'métiers et manies des personnages'],
};

// ---------------------------------------------------------------- outils
function loadEnv() {
  const file = path.join(ROOT, '.env');
  if (!fs.existsSync(file)) return;
  fs.readFileSync(file, 'utf8').split(/\r?\n/).forEach((l) => {
    const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  });
}

function parseArgs(argv) {
  const o = { theme: '', nombre: 20, sujet: '', niveau: 'mixte', lot: '', modele: '', verif: true };
  const pos = [];
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--sujet') o.sujet = argv[++i] || '';
    else if (a === '--niveau') o.niveau = argv[++i] || 'mixte';
    else if (a === '--lot') o.lot = argv[++i] || '';
    else if (a === '--modele') o.modele = argv[++i] || '';
    else if (a === '--sans-verif') o.verif = false;
    else pos.push(a);
  }
  o.theme = pos[0] || '';
  if (pos[1]) o.nombre = parseInt(pos[1], 10);
  return o;
}

// Dernier lot sans fichier SQL généré, sinon un nouveau lot
function defaultLot() {
  const nums = fs.readdirSync(CONTENU).map((d) => /^lot-(\d+)$/.exec(d)).filter(Boolean).map((m) => +m[1]);
  const maj = fs.existsSync(MAJ) ? fs.readdirSync(MAJ) : [];
  const open = nums.sort((a, b) => a - b).filter((n) => !maj.some((f) => f.endsWith(`-lot-${n}-questions.sql`)));
  return `lot-${open.length ? open[open.length - 1] : Math.max(0, ...nums) + 1}`;
}

// Nettoyage d'un texte produit par l'IA : pas de « | », guillemets « », espaces
const tidy = (s) => clean(String(s ?? '').replace(/\|/g, '/').replace(/"([^"]+)"/g, '«$1»').replace(/"/g, ''));

function normalizeItem(raw) {
  return {
    question: tidy(raw.question),
    good: tidy(raw.bonne),
    bad: [tidy(raw.mauvaise1), tidy(raw.mauvaise2)],
    fact: tidy(raw.anecdote),
    variants: (Array.isArray(raw.variantes) ? raw.variantes : []).map((v) => tidy(v).replace(/[;\u061B]/g, ','))
      .filter(Boolean).slice(0, 5),
    niveau: raw.niveau || '',
    source: tidy(raw.source),
    confiance: Number(raw.confiance) || 0,
  };
}

// Contrôles locaux : règles communes (tools/regles-questions.js : format, doublons sous toutes formes, indices,
// propositions homogènes) + source et confiance déclarées par l'IA
function checkFormat(it, topicId, pool) {
  const r = rules.checkItem(it, topicId, pool);
  if (r.errors.length) return { problem: r.errors.join(' ; '), typable: r.typable };
  if (!it.source || it.confiance < 5) return { problem: `source absente ou confiance insuffisante (${it.confiance || 0}/5)`, typable: r.typable };
  return { problem: null, typable: r.typable };
}

const toLine = (it) => [it.question, it.good, it.bad[0], it.bad[1], it.fact, it.variants.join('; ')].join(' | ');

function appendReview(file, title, entries, topicId) {
  if (!entries.length) return;
  let content = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(/\s+$/, '') : [
    `# À revoir — ${topicId}`,
    '',
    `Questions mises de côté par la vérification. Pour en garder une : vérifie le fait, corrige si besoin,`,
    `puis copie la ligne (sans la ligne « ↳ ») dans ${topicId}.txt.`,
  ].join('\n');
  content += `\n\n## ${new Date().toLocaleString('fr-FR')} — ${title}\n\n`;
  content += entries.map((e) => `${toLine(e.it)}\n   ↳ ${e.raison}${e.source ? ` — ${e.source}` : ''}`).join('\n\n');
  fs.writeFileSync(file, `${content}\n`, 'utf8');
}

// ---------------------------------------------------------------- appel Gemini
// Modèles gratuits, du meilleur au plus léger. Google retire régulièrement des modèles ou les sature :
// en cas de 404, de quota du jour atteint ou de saturation répétée, l'outil passe au suivant.
const MODELS = ['gemini-3.5-flash', 'gemini-flash-latest', 'gemini-3-flash-preview', 'gemini-flash-lite-latest'];
const DEFAULT_MODEL = MODELS[0];
const TIMEOUT = 180000; // ms par requête
let KEY = '';
let MODEL = '';
const tried = new Set();

function nextModel(reason) {
  tried.add(MODEL);
  const next = MODELS.find((m) => !tried.has(m));
  if (!next) return false;
  console.log(`   ⚠️  Modèle « ${MODEL} » ${reason} : passage à « ${next} »`);
  MODEL = next;
  return true;
}
let searchOK = true;

async function gemini({ system, prompt, schema, search, temperature }) {
  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature },
  };
  if (schema) Object.assign(body.generationConfig, { responseMimeType: 'application/json', responseSchema: schema });
  if (search) body.tools = [{ google_search: {} }];

  let busy = 0; // 503 / délai dépassé d'affilée sur le modèle courant
  for (let attempt = 1; ; attempt += 1) {
    let res;
    try {
      res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT),
      });
    } catch (e) {
      if (attempt >= 8) throw e;
      busy += 1;
      if (nextModel(`sans réponse en ${TIMEOUT / 1000} s`)) busy = 0;
      else console.log(`   ⏳ ${e.name === 'TimeoutError' ? 'délai dépassé' : e.message} : nouvel essai`);
      continue;
    }
    if (res.ok) {
      const data = await res.json();
      const cand = data.candidates && data.candidates[0];
      const text = ((cand && cand.content && cand.content.parts) || []).filter((p) => !p.thought)
        .map((p) => p.text || '').join('').trim();
      if (!text) throw new Error(`réponse vide (${(cand && cand.finishReason) || (data.promptFeedback && data.promptFeedback.blockReason) || '?'})`);
      return text;
    }
    const err = await res.text();
    if (/API_KEY_INVALID|API key not valid/i.test(err)) {
      const e = new Error('clé Gemini invalide : vérifie GEMINI_API_KEY dans le fichier .env');
      e.fatal = true;
      throw e;
    }
    if (res.status === 404 && nextModel('indisponible')) continue;
    if (search && res.status === 429) {
      // La recherche Google a son propre quota (souvent 0 au niveau gratuit) : inutile d'attendre
      const e = new Error('recherche Google hors quota');
      e.status = 429;
      throw e;
    }
    if (res.status === 429 && /per ?day|PerDay/i.test(err)) {
      if (nextModel('quota gratuit du jour atteint')) continue;
      const e = new Error('quota GRATUIT du jour atteint sur tous les modèles : réessaie demain');
      e.fatal = true;
      throw e;
    }
    if (res.status === 503 && (busy += 1) >= 2 && nextModel('saturé')) {
      busy = 0;
      continue;
    }
    if ((res.status === 429 || res.status >= 500) && attempt < 8) {
      const m = err.match(/"retryDelay":\s*"(\d+)/);
      const wait = m ? +m[1] + 1 : 10 * attempt;
      console.log(`   ⏳ Gemini occupé (${res.status}) : nouvel essai dans ${wait} s`);
      await sleep(wait * 1000);
      continue;
    }
    const e = new Error(`Gemini ${res.status} : ${err.slice(0, 400)}`);
    e.status = res.status;
    e.fatal = (res.status === 400 && /API key/i.test(err)) || (res.status === 403 && !search) || res.status === 404;
    throw e;
  }
}

// JSON dans une réponse libre (la recherche Google n'autorise pas le mode JSON strict)
function extractJson(text) {
  const t = text.replace(/```(?:json)?/g, '');
  const a = t.indexOf('[');
  const b = t.lastIndexOf(']');
  if (a < 0 || b < a) throw new Error('pas de JSON dans la réponse');
  return JSON.parse(t.slice(a, b + 1));
}

// ---------------------------------------------------------------- 1. rédaction
const GEN_SCHEMA = {
  type: 'ARRAY',
  items: {
    type: 'OBJECT',
    properties: {
      question: { type: 'STRING' },
      bonne: { type: 'STRING' },
      mauvaise1: { type: 'STRING' },
      mauvaise2: { type: 'STRING' },
      anecdote: { type: 'STRING' },
      variantes: { type: 'ARRAY', items: { type: 'STRING' } },
      niveau: { type: 'STRING', enum: ['moyen', 'difficile'] },
      source: { type: 'STRING' },
      confiance: { type: 'INTEGER' },
    },
    required: ['question', 'bonne', 'mauvaise1', 'mauvaise2', 'anecdote', 'variantes', 'niveau', 'source', 'confiance'],
    propertyOrdering: ['question', 'bonne', 'mauvaise1', 'mauvaise2', 'anecdote', 'variantes', 'niveau', 'source', 'confiance'],
  },
};

function genSystem(topic) {
  return `Tu es l'auteur des questions de « الكارطة الحارّة », un jeu de quiz 100 % tunisien. Tes questions sont réputées
pour leur exactitude, leur intérêt et leur style tunisien. Thème : « ${topic.name} » (${topic.description || topic.id}).

PÉRIMÈTRE DU THÈME
${GUIDE[topic.id] || 'Questions de culture générale sur ce thème.'}

RÈGLES (toutes obligatoires)
1. Langue : derja tunisienne écrite en lettres arabes, exactement comme les exemples (شكون، شنوّة، شنيّة، قدّاش،
   وقتاش، في شنيّة، علاش، كمّل…). Phrase naturelle, claire, sans ambiguïté. Pas d'arabe littéraire lourd.
   Vocabulaire tunisien juste (ex. « تمضّات » pour signée — jamais « تصحّحت » qui veut dire corrigée ;
   « تبنات » construite ; « تولد » né). Relis chaque phrase : aucune répétition de mot ni coquille.
2. Exactitude : UNIQUEMENT des faits établis, stables et vérifiables dans des sources sérieuses (encyclopédies,
   sites officiels, ouvrages de référence). Rien de récent ou d'encore en évolution. Si tu as le moindre doute sur
   un fait, n'écris PAS la question. Mieux vaut moins de questions que des questions fausses.
3. Une seule bonne réponse, incontestable. Les 2 mauvaises réponses sont PLAUSIBLES et de la MÊME NATURE que la bonne
   (personne contre personne, ville contre ville, œuvre contre œuvre, date proche, même ordre de grandeur, longueur
   proche) ; elles doivent faire hésiter quelqu'un qui connaît un peu le sujet, mais aucune ne doit pouvoir être
   considérée comme juste. INTERDIT : une mauvaise réponse d'une autre catégorie ou évidemment fausse (une couleur
   contre deux autres couleurs, un pays contre une ville, un sport sans rapport), une réponse écartée par le bon sens,
   une bonne réponse reconnaissable à sa forme. Jamais « tous », « aucun », ni réponse absurde.
4. Réponses courtes (idéalement 1 à 5 mots, 80 caractères maximum). La question ne contient pas la réponse, ni aucun
   indice qui la donne : AUCUN titre original ou nom en alphabet latin entre parenthèses (ex. interdit : « … (The Godfather) »),
   AUCUNE formule du type « يعرفوه بـ … » dans la question, et les propositions ne reprennent pas ces indices.
5. Anecdote 💡 : UNE phrase en derja (250 caractères maximum) qui apprend un fait VRAI de plus au joueur, sans
   répéter la question. Si tu n'as pas d'anecdote sûre, laisse-la vide.
6. Variantes : orthographes acceptées à l'écrit pour la bonne réponse, surtout en français / lettres latines
   (ex. « Zama », « Hadrumetum », « Ibn Khaldoun ») et synonymes arabes. Vide pour un nombre ou une date.
7. Pas de question triviale (du type « capitale de la France », « couleur du carton rouge ») ni de question de pure
   mémoire de chiffres sans intérêt, ni question qu'on résout par élimination. Chaque question doit donner envie de
   connaître la réponse (valeur ajoutée : le joueur apprend quelque chose de vrai et d'utile).
8. Variété : alterne les sous-sujets, les époques et les tournures ; ne commence pas toutes les questions pareil.
9. Interdit : reprendre une question de la liste « DÉJÀ DANS LE JEU », même reformulée, inversée (« X est la capitale
   de quoi ? » après « capitale de Y ? »), ou demander le même fait sous un autre angle ; et pas deux questions dont la
   bonne réponse est la même.
10. Pas de caractère « | » ; guillemets « ».
11. « source » : où vérifier le fait (ouvrage, encyclopédie, site officiel). « confiance » : de 1 à 5, ta certitude
    que TOUT est exact (question, bonne réponse, fausseté des 2 autres, anecdote).

${rules.REGLES_PROMPT}`;
}

function sample(list, n) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n);
}

function genPrompt(topic, opts, count, known, session, sujet) {
  const examples = sample(known.filter((k) => k.fact && k.bad.every(Boolean)), 10)
    .map((k) => `- ${k.q} | ${k.good} | ${k.bad[0]} | ${k.bad[1]} | ${k.fact}`).join('\n');
  const done = known.concat(session).map((k) => `- ${k.q}${k.good ? ` → ${k.good}` : ''}`).join('\n');
  return `Écris ${count} NOUVELLES questions pour le thème « ${topic.name} ».
Niveau : ${NIVEAUX[opts.niveau] || NIVEAUX.mixte}
${sujet ? `Sous-sujet de ce paquet : « ${sujet} » (toutes les questions portent sur ce sous-sujet).\n` : ''}
EXEMPLES DU STYLE ATTENDU (question | bonne | mauvaise | mauvaise | anecdote) :
${examples || '(aucun)'}

DÉJÀ DANS LE JEU (question → bonne réponse) — à ne pas reprendre, même reformulé, ni le même fait, ni la même réponse :
${done || '(rien)'}`;
}

// ---------------------------------------------------------------- 2. vérification
const VERIF_SYSTEM = `Tu es vérificateur de faits pour un jeu de quiz tunisien. Tu es exigeant et sceptique : une question
fausse dans le jeu est grave. Pour CHAQUE question, vérifie avec la recherche Google (sources fiables) :
a) la bonne réponse est exacte ;
b) aucune des 2 mauvaises réponses n'est aussi juste ou défendable ;
c) la question est claire et sans ambiguïté (date, lieu, personne bien définis) ET ne donne pas la réponse (titre
   original entre parenthèses, nom latin, formule qui révèle la bonne réponse) : sinon verdict « douteux » ;
d) l'anecdote est exacte (si elle est vide, anecdote_ok = true) ;
e) pour la religion : fait consensuel, aucun hadith douteux ; pour les proverbes : proverbe tunisien authentique ;
f) la derja est correcte (mot juste, pas de coquille) : sinon verdict « douteux » avec la correction dans « raison » ;
g) la question n'est PAS trop facile (réponse connue de tous, ou trouvable par élimination / bon sens) et elle a de
   l'intérêt (le joueur apprend un fait utile, pas un chiffre arbitraire) : sinon verdict « douteux » ;
h) les 3 propositions se ressemblent (même nature, même forme, longueur proche) et aucune n'est absurde : sinon « douteux ».
Verdicts : « ok » (tout est sûr), « douteux » (pas de confirmation claire, ambiguïté, sources contradictoires,
trop facile, propositions déséquilibrées), « faux » (bonne réponse fausse ou une mauvaise réponse est juste).
En cas d'hésitation : « douteux ».
Une anecdote fausse avec une question juste : verdict « ok » et anecdote_ok = false.
Réponds UNIQUEMENT par un tableau JSON :
[{"n": 1, "verdict": "ok|douteux|faux", "anecdote_ok": true, "raison": "explication courte en français", "source": "site ou ouvrage consulté"}]`;

async function verify(items) {
  const prompt = items.map((it, i) => `${i + 1}. Question : ${it.question}\n   Bonne réponse : ${it.good}\n`
    + `   Mauvaises réponses : ${it.bad.join(' / ')}\n   Anecdote : ${it.fact || '(vide)'}`).join('\n\n');
  let text;
  try {
    text = await gemini({ system: VERIF_SYSTEM, prompt, search: searchOK, temperature: 0.1 });
  } catch (e) {
    if (!searchOK || e.fatal || ![400, 403, 429].includes(e.status)) throw e;
    searchOK = false;
    console.log('   ℹ️  Recherche Google non incluse dans ton quota gratuit : vérification par l\'IA seule (relis bien).');
    text = await gemini({ system: VERIF_SYSTEM, prompt, search: false, temperature: 0.1 });
  }
  const list = extractJson(text);
  return items.map((_, i) => list.find((v) => Number(v.n) === i + 1)
    || { verdict: 'douteux', anecdote_ok: true, raison: 'non vérifiée (absente de la réponse du vérificateur)' });
}

// ---------------------------------------------------------------- programme
async function main() {
  loadEnv();
  const opts = parseArgs(process.argv.slice(2));
  const { topics } = loadBundled();
  const quiz = topics.filter((t) => t.type === 'quiz');
  const topic = quiz.find((t) => t.id === opts.theme);
  if (!topic || !(opts.nombre > 0)) {
    console.log('Usage : node tools/generer.js <thème> [nombre] [--sujet "…"] [--niveau moyen|difficile|mixte] [--lot lot-N] [--modele …] [--sans-verif]');
    console.log(`Thèmes : ${quiz.map((t) => t.id).join(', ')}`);
    process.exit(1);
  }
  KEY = process.env.GEMINI_API_KEY || '';
  MODEL = opts.modele || process.env.GEMINI_MODEL || DEFAULT_MODEL;
  if (!KEY) {
    console.error('❌ Clé Gemini manquante. Crée-la gratuitement sur https://aistudio.google.com/apikey');
    console.error('   puis crée le fichier .env à la racine du projet avec la ligne :  GEMINI_API_KEY=ta_clé');
    process.exit(1);
  }

  const lot = opts.lot || defaultLot();
  const dir = path.join(CONTENU, lot);
  fs.mkdirSync(dir, { recursive: true });
  const review = path.join(dir, `${topic.id}.a-revoir.md`);

  const all = await rules.loadKnown();
  const seenQ = new Set();
  const known = all.known.filter((k) => k.topic === topic.id && k.good && !seenQ.has(rules.strong(k.q)) && seenQ.add(rules.strong(k.q)));
  const pool = rules.makePool(all.known);
  const session = [];
  const stats = { ok: 0, douteux: 0, faux: 0, rejet: 0, anecdote: 0, ecrit: 0 };
  const maxRounds = Math.ceil(opts.nombre / BATCH) * 2 + 1;
  const subjects = opts.sujet ? [opts.sujet] : sample(SOUS_SUJETS[topic.id] || [''], 99);

  console.log(`🤖 ${topic.emoji || ''} ${topic.id} : ${opts.nombre} questions → contenu/${lot}/ (modèle ${MODEL}, `
    + `${known.length} questions du thème déjà connues, ${all.known.length} au total — base en ligne : ${all.live}`
    + `${all.full ? ', export complet inclus' : ''})`);
  if (!all.full) console.log('   ℹ️  Sans contenu/base-complete.json, les questions archivées ou en brouillon ne sont pas prises en compte.');

  for (let round = 1; stats.ok < opts.nombre && round <= maxRounds; round += 1) {
    const ask = Math.min(BATCH, opts.nombre - stats.ok) + EXTRA;
    const sujet = subjects[(round - 1) % subjects.length];
    console.log(`\n✍️  Paquet ${round} : ${ask} questions demandées${sujet ? ` (« ${sujet} »)` : ''}…`);
    let raw;
    try {
      raw = JSON.parse(await gemini({
        system: genSystem(topic),
        prompt: genPrompt(topic, opts, ask, known, session, sujet),
        schema: GEN_SCHEMA,
        temperature: 0.9,
      }));
    } catch (e) {
      console.error(`   ❌ ${e.message}`);
      if (e.fatal) break;
      await sleep(PAUSE);
      continue;
    }

    // Contrôles locaux (règles communes)
    const fresh = [];
    const rejected = [];
    (Array.isArray(raw) ? raw : []).forEach((r) => {
      const it = normalizeItem(r);
      const { problem, typable } = checkFormat(it, topic.id, pool);
      session.push({ q: it.question, good: it.good });
      if (problem) {
        rejected.push({ it, raison: `écartée : ${problem}` });
        return;
      }
      it.typable = typable;
      pool.push(rules.poolEntry({ topic: topic.id, q: it.question, good: it.good, bad: it.bad, src: 'cette session' }));
      fresh.push(it);
    });
    stats.rejet += rejected.length;
    rejected.forEach((r) => console.log(`   ✖ ${r.raison}`));

    // Vérification des faits
    let verdicts = fresh.map(() => ({ verdict: 'ok', anecdote_ok: true }));
    if (opts.verif && fresh.length) {
      await sleep(PAUSE);
      console.log(`🔎 Vérification de ${fresh.length} questions${searchOK ? ' (recherche Google)' : ''}…`);
      try {
        verdicts = await verify(fresh);
      } catch (e) {
        console.error(`   ⚠️  Vérification impossible (${e.message}) : questions mises « à revoir ».`);
        verdicts = fresh.map(() => ({ verdict: 'douteux', raison: `non vérifiée : ${e.message.slice(0, 120)}` }));
        if (e.fatal) stats.stop = true;
      }
    }

    const good = [];
    const doubtful = [];
    fresh.forEach((it, i) => {
      const v = verdicts[i] || {};
      const verdict = String(v.verdict || 'douteux').toLowerCase();
      if (verdict === 'ok' && stats.ok + good.length < opts.nombre) {
        if (v.anecdote_ok === false && it.fact) {
          it.fact = '';
          stats.anecdote += 1;
        }
        good.push(it);
      } else if (verdict === 'ok') {
        // surplus : on ne l'enregistre pas, il reste libre pour une prochaine génération
      } else {
        stats[verdict === 'faux' ? 'faux' : 'douteux'] += 1;
        doubtful.push({ it, raison: `${verdict === 'faux' ? '❌ FAUX' : '⚠️ douteux'} : ${v.raison || '?'}`, source: v.source || it.source });
      }
    });
    stats.ok += good.length;
    stats.ecrit += good.filter((it) => it.typable).length;
    appendReview(review, 'à valider AVANT import — aucune génération automatique', good.map((it) => ({
      it,
      raison: `proposée par l'IA : vérification humaine obligatoire avant copie dans le fichier .txt — `
        + `${it.typable ? '✍️ jouable à l\'écrit (صعيب)' : '⚠️ R5 pas jouable à l\'écrit : ساهل et متوسّط seulement'}`,
      source: it.source,
    })), topic.id);
    appendReview(review, 'mises de côté par la vérification', doubtful, topic.id);
    // Le .txt n'est jamais rempli automatiquement : seule une copie humaine après vérification est autorisée.
    console.log(`   ✅ ${good.length} proposées en quarantaine, ${doubtful.length} à revoir — total : ${stats.ok}/${opts.nombre}`);
    if (stats.stop) break;
    if (stats.ok < opts.nombre) await sleep(PAUSE);
  }

  console.log(`\n📊 Bilan ${topic.id} : ${stats.ok} propositions en attente de validation humaine`
    + ` (${stats.ecrit} jouables à l'écrit, niveau صعيب)`);
  console.log(`   ${stats.douteux} douteuses + ${stats.faux} fausses → contenu/${lot}/${topic.id}.a-revoir.md`);
  console.log(`   ${stats.rejet} écartées par les règles (doublons sous toutes formes, indices, propositions, source…)`);
  console.log(`   Aucun .txt n'a été créé ou rempli automatiquement.`);
  if (!opts.verif) console.log('   ⚠️  --sans-verif : AUCUNE vérification des faits, jamais utiliser pour l\'import.');
  console.log(`\n👉 Vérifie chaque ligne dans contenu/${lot}/${topic.id}.a-revoir.md, puis copie manuellement les lignes acceptées dans le .txt avant node tools/lot-to-sql.js ${lot}.`);
}

main().catch((e) => {
  console.error(`❌ ${e.stack || e.message}`);
  process.exit(1);
});

