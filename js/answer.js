/**
 * Correction des réponses écrites (niveau صعيب).
 *
 * Fiabilité :
 *  - normalisation arabe (hamza, ة/ه, ى/ي, voyelles, chadda, « ال », ڨ/ڤ) et française (accents, articles) ;
 *  - chiffres arabes ٠-٩ acceptés ; un nombre doit être EXACT (1956 ≠ 1957), l'unité est facultative ;
 *  - aucune faute tolérée jusqu'à 3 lettres, 1 faute de 4 à 6 lettres, 2 fautes au-delà ;
 *  - garde-fou : une saisie aussi proche d'un mauvais choix que de la bonne réponse est refusée ;
 *  - une question n'est posée à l'écrit que si ses mauvais choix ne peuvent pas passer pour la bonne réponse ;
 *  - proverbes « كمّل المثل » (thème joué uniquement en صعيب) : correction PAR LE SENS (voir plus bas),
 *    vérifiée par node tools/test-amthal.js.
 * Réponses acceptées en plus (français, variantes) : ANSWERS dans js/topics/_answers.js.
 */
const Answer = (() => {
  'use strict';

  const STOP = new Set(['le', 'la', 'les', 'l', 'un', 'une', 'des', 'du', 'de', 'd', 'au', 'aux', 'et', 'en', 'the', 'and', 'و', 'في']);
  const MAX_TYPABLE = 20; // réponse plus longue (sans variante courte) → pas proposée à l'écrit

  const digit = (zero) => (d) => String(d.charCodeAt(0) - zero);

  function tokens(text, keepArticle = false) {
    return String(text)
      .toLowerCase()
      .replace(/[\u0660-\u0669]/g, digit(0x0660))
      .replace(/[\u06F0-\u06F9]/g, digit(0x06F0))
      .replace(/[\u2080-\u2089]/g, digit(0x2080))
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')                 // accents latins
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')     // voyelles, chadda, hamza, tatweel
      .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627') // آ أ إ ٱ → ا
      .replace(/\u0649/g, '\u064A')                     // ى → ي
      .replace(/\u0629/g, '\u0647')                     // ة → ه
      .replace(/\u0624/g, '\u0648')                     // ؤ → و
      .replace(/\u0626/g, '\u064A')                     // ئ → ي
      .replace(/\u06A8/g, '\u0642')                     // ڨ → ق
      .replace(/\u06A4/g, '\u0641')                     // ڤ → ف
      .replace(/\u06AF/g, '\u0643')                     // گ → ك
      .replace(/\u067E/g, '\u0628')                     // پ → ب
      .replace(/\u0686/g, '\u062C')                     // چ → ج
      .replace(/œ/g, 'oe')
      .replace(/(\d)[,\u066B](\d)/g, '$1.$2')           // 42,195 → 42.195
      .split(/[^0-9a-z.+\-\u0621-\u064A]+/)
      .map((t) => t.replace(/^[-.]+(?!\d)|[-.]+$/g, '')) // « O- » → « o », mais « -10 » reste négatif
      .map((t) => (!keepArticle && t.length > 3 && t.startsWith('\u0627\u0644') ? t.slice(2) : t)) // « ال »
      .filter((t) => t && !STOP.has(t));
  }

  const isNum = (t) => /^-?\d+(\.\d+)?$/.test(t);
  const keyOf = (text) => tokens(text).join('');
  const fullKeyOf = (text) => tokens(text, true).join(''); // avec « ال » (fautes sur des mots courts)
  const setOf = (text) => tokens(text).sort().join(' ');
  const numbersOf = (text) => tokens(text).filter(isNum).join(' ');
  const wordsOf = (text) => tokens(text).filter((t) => !isNum(t));
  const tolerance = (key) => (key.length <= 2 ? 0 : key.length <= 4 ? 1 : key.length <= 8 ? 2 : 3);

  /* ---------- Sens identique en arabe et en français : comparaison phonétique ---------- */
  // « Kairouan » ↔ « القيروان », « Carthage » ↔ « قرطاج » : on compare le squelette des consonnes
  const AR = {
    ب: 'b', ت: 't', ث: 't', ج: 'j', خ: 'k', د: 'd', ذ: 'd', ر: 'r', ز: 'z', س: 's', ش: 'c',
    ص: 's', ض: 'd', ط: 't', ظ: 'd', غ: 'k', ف: 'f', ق: 'k', ك: 'k', ل: 'l', م: 'm', ن: 'n',
  };
  const LAT = [[/dj/g, 'j'], [/(ch|sh)/g, 'c'], [/(kh|gh)/g, 'k'], [/th/g, 't'], [/ph/g, 'f'],
    [/(qu|ck|q)/g, 'k'], [/x/g, 'ks'], [/c(?=[eiy])/g, 's'], [/g(?=[eiy])/g, 'j'], [/[cg]/g, 'k'],
    [/v/g, 'f'], [/p/g, 'b'], [/[aeiouyhw]/g, '']];
  const isArabic = (text) => /[\u0621-\u064A]/.test(text);
  function skeleton(text) {
    let s = keyOf(text);
    if (isArabic(s)) s = [...s].map((ch) => AR[ch] || (/[a-z]/.test(ch) ? ch : '')).join('');
    else LAT.forEach(([re, to]) => { s = s.replace(re, to); });
    return s.replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1');
  }
  function phonetic(input, answer) {
    const i = skeleton(input);
    if (i.length < 4) return Infinity; // 3 consonnes ou moins : trop de mots se ressemblent
    const all = tokens(answer);
    const parts = [answer, ...(all.length > 1 ? all.filter((t) => t.length >= 4 && !GENERIC.has(t)) : [])];
    return Math.min(Infinity, ...parts.map((p) => {
      const a = skeleton(p);
      if (a.length < 4) return Infinity;
      const d = distance(i, a);
      return d <= (a.length <= 6 ? 1 : 2) ? d + 0.5 : Infinity; // toujours « approximatif » → garde dictionnaire
    }));
  }

  // La réponse figure telle quelle (mot à mot) dans une courte phrase : « هو بورقيبة », « c'est Carthage »
  function inPhrase(input, answer) {
    const a = tokens(answer).join(' ');
    return keyOf(answer).length >= 4 && ` ${tokens(input).join(' ')} `.includes(` ${a} `)
      && keyOf(input).length - keyOf(answer).length <= 6;
  }

  // Un mot distinctif d'une réponse en plusieurs mots suffit (« هوغو » pour « فيكتور هوغو »)
  const GENERIC = new Set(['كبير', 'اكبر', 'عظيم', 'دولي', 'وطني', 'عملاق', 'عملاقه', 'قدامي', 'جامع', 'جبل', 'وادي',
    'بحر', 'بحيره', 'مدينه', 'جزيره', 'قناه', 'مضيق', 'مهرجان', 'طبقه', 'سلم', 'عظمه', 'حرف', 'عاصمه',
    'احمر', 'ابيض', 'اسود', 'ازرق', 'اخضر', 'اصفر', 'ثاني', 'عقارب', 'عقرب',
    // Unités : « 1 كيلو » ne doit pas passer pour « زوز كيلو » grâce au seul mot « كيلو »
    'كيلو', 'درجه', 'درجات', 'دقيقه', 'دقايق', 'ثانيه', 'ثواني', 'متر', 'مليم', 'دينار', 'سوايع', 'ساعات']);
  const PROVERB = /^amthal-/; // proverbes : correction par le sens (voir plus bas), jamais un seul mot
  const isProverb = (q) => !!q && PROVERB.test(String(q.id || ''));
  function tokenGap(input, answer, q) {
    const all = tokens(answer);
    if (all.length < 2 || isProverb(q)) return Infinity;
    const i = keyOf(input);
    return Math.min(Infinity, ...all.filter((t) => t.length >= 4 && !GENERIC.has(t) && !isNum(t))
      .map((t) => { const d = distance(i, t); return d <= tolerance(t) ? d : Infinity; }));
  }

  function distance(a, b) { // Levenshtein + inversion de 2 lettres voisines = 1 faute (Damerau, OSA)
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[a.length][b.length];
  }

  // « الكاهنة (ديهيا) » → la forme complète, « الكاهنة » et « ديهيا »
  function variants(text) {
    const out = [text];
    const m = String(text).match(/^(.*?)\s*\((.+)\)\s*$/);
    if (m) out.push(m[1], m[2]);
    return out.filter((v) => keyOf(v));
  }

  // Écart entre une saisie et une réponse (0 = identique ; Infinity = incompatible)
  function gap(input, answer, q = null) {
    const a = keyOf(answer);
    const i = keyOf(input);
    if (!a || !i) return Infinity;
    const num = numbersOf(answer);
    if (num) {
      if (numbersOf(input) !== num) return Infinity;
      const extra = wordsOf(input);
      const ref = wordsOf(answer);
      if (!extra.length || !ref.length) return 0; // le nombre seul suffit (unité libre si la réponse n'en a pas)…
      // …l'unité écrite doit correspondre ; sinon, doute (1)
      return extra.every((t) => ref.some((r) => distance(t, r) <= tolerance(r))) ? 0 : 1;
    }
    if (i === a || setOf(input) === setOf(answer)) return 0;
    if (isArabic(input) !== isArabic(answer)) return phonetic(input, answer); // arabe ↔ français
    if (inPhrase(input, answer)) return 0; // « هو بورقيبة »
    return Math.min(distance(i, a), distance(fullKeyOf(input), fullKeyOf(answer)), tokenGap(input, answer, q));
  }

  const accepts = (input, answer, q = null) => gap(input, answer, q) <= tolerance(keyOf(answer));

  /* ---------- Réponses d'une question ---------- */
  const extraOf = (q) => (typeof ANSWERS !== 'undefined' && Array.isArray(ANSWERS[q.id]) ? ANSWERS[q.id] : []);
  const accepted = (q) => [...variants(q.answers[q.correct]), ...extraOf(q).flatMap(variants)];
  const wrongOnes = (q) => q.answers.filter((_, i) => i !== q.correct).flatMap(variants);

  /* =====================================================================
   *  Proverbes « كمّل المثل » : correction PAR LE SENS
   *  On ne compare pas des lettres mais des MOTS PORTEURS DE SENS. Une fin de proverbe est juste si :
   *   1. chaque mot important de la bonne réponse se retrouve dans la saisie, sous n'importe quelle forme :
   *      fautes de frappe, lettres confondues (ظ/ض, ذ/د, ث/ت), lettres répétées, « و / ف / ب / ل / ال » collés,
   *      pronom tunisien ou classique (يدّو = يده), conjugaison (طاح / يطيح / تطيح), synonyme (خير = أحسن,
   *      برشا = ياسر = كثير…) — pour une réponse de 4 mots importants ou plus, un mot peut manquer ;
   *   2. le sens n'est pas inversé : une négation (ما…ش, موش, لا…) doit être là si et seulement si elle est
   *      dans la bonne réponse (« ما يبكيش » ≠ « يبكي ») ;
   *   3. aucun mot ne vient d'un mauvais choix (« و هو بارد » est refusé même noyé dans une phrase) ;
   *   4. pas de « X ولا Y » et pas de remplissage (au plus 2 mots importants de plus que la réponse).
   *  Le joueur peut réécrire le début du proverbe : il est ignoré. Mots vides (اللي, هو, على, من…) facultatifs.
   *  Variantes régionales d'un proverbe : réponses acceptées (page admin) ou ANSWERS (js/topics/_answers.js).
   * ===================================================================== */
  // Lettres que le tunisien confond (ظ/ض, ذ/د, ث/ت) et lettres répétées (« ماااات » ; « لل » initial gardé : للدار)
  const softLetters = (t) => {
    const s = t.replace(/ظ/g, 'ض').replace(/ذ/g, 'د').replace(/ث/g, 'ت');
    return s[0] + s.slice(1).replace(/(.)\1+/g, '$1');
  };
  const normSet = (list) => new Set(list.flatMap((w) => tokens(w, true).map(softLetters)));
  const NEG = normSet(['ما', 'لا', 'موش', 'مش', 'ميش', 'مهوش', 'ماهوش', 'ماهيش', 'ماهمش', 'مانيش', 'ماناش', 'ماكش',
    'ماكمش', 'ليس', 'لم', 'لن', 'مو']);
  const FN = normSet(['اللي', 'الي', 'لي', 'الذي', 'التي', 'هو', 'هي', 'هوما', 'هما', 'هم', 'انت', 'انا', 'احنا', 'يا',
    'راهو', 'راهي', 'راه', 'را', 'على', 'عل', 'ع', 'من', 'مع', 'إلى', 'لل', 'ل', 'ب', 'ف', 'ك', 'عن', 'فيه', 'فيها',
    'فيهم', 'عليه', 'عليها', 'عليهم', 'منو', 'منه', 'منها', 'بيه', 'بيها', 'ليه', 'ليها', 'لو', 'كان', 'غير', 'إلا',
    'حتى', 'باش', 'بش', 'أن', 'إذا', 'أما', 'ثم', 'بعدين']);
  // Synonymes (tunisien ↔ arabe classique) : écrits n'importe comment, ils sont normalisés comme les saisies
  const SYNONYMS = [
    ['خير', 'احسن', 'أحسن', 'افضل', 'أفضل'],
    ['اخيب', 'أخيب', 'اسوا', 'أسوأ', 'اقبح', 'اشين'],
    ['برشا', 'برشة', 'ياسر', 'كثير', 'بزاف', 'بالزاف'],
    ['شوية', 'شويا', 'شوي', 'قليل'],
    ['يطيح', 'طاح', 'تطيح', 'يقع', 'وقع', 'تقع', 'يسقط', 'سقط'],
    ['سخون', 'سخونة', 'ساخن', 'سخن', 'حامي', 'حار'],
    ['واد', 'وادي', 'نهر'],
    ['دار', 'بيت', 'منزل', 'حوش'],
    ['يشوف', 'شاف', 'تشوف', 'يرى', 'رأى', 'يبصر'],
    ['يقول', 'قال', 'تقول', 'يحكي', 'حكى'],
    ['ياكل', 'كلا', 'تاكل', 'يأكل', 'أكل'],
    ['صاحب', 'صديق', 'رفيق', 'صاحبك', 'صديقك', 'رفيقك'],
    ['خو', 'اخ', 'خوك', 'أخوك'],
    ['كيف', 'كي', 'مثل', 'زي', 'كما', 'شبه'],
    ['يجي', 'جا', 'جاء', 'يأتي', 'أتى', 'تجي'],
    ['برا', 'بره', 'خارج'],
    ['داخل', 'جوا', 'جوه'],
    ['يمشي', 'مشى', 'يروح', 'راح', 'يذهب'],
    ['يقعد', 'قعد', 'يبقى', 'بقى', 'يظل'],
    ['يلقى', 'لقى', 'تلقى', 'يجد', 'وجد'],
    ['يحب', 'حب', 'تحب', 'يبغي', 'يريد'],
    ['ريح', 'رياح', 'هواء', 'هوا'],
    ['حوت', 'حوتة', 'سمك', 'سمكة'],
    ['ديما', 'ديمة', 'دايما', 'دائما'],
    ['فلوس', 'مال', 'دراهم'],
    ['خدمة', 'عمل', 'شغل'],
    ['يخدم', 'يعمل', 'يشتغل'],
    ['يموت', 'مات', 'يتوفى', 'توفى'],
    ['عشرة', 'عشر', '10'],
    ['سكات', 'سكوت', 'صمت'],
    ['كلام', 'حكي', 'هدرة', 'حديث'],
    ['مزيان', 'جميل', 'باهي'],
    ['يبان', 'بان', 'تبان', 'يظهر', 'ظهر', 'تظهر'],
    ['عافس', 'عفس', 'داس', 'دايس', 'يدوس'],
    ['لحاف', 'غطاء', 'غطا', 'كوفرتة'],
    ['شجرة', 'شجر', 'سجرة'],
    ['يد', 'ايد', 'يدين'],
    ['ماء', 'مية', 'مياه'],
    ['يضحك', 'ضحك', 'تضحك', 'يتمسخر'],
    ['يبكي', 'بكى', 'تبكي'],
    ['وقت', 'زمن', 'زمان'],
    ['ناس', 'عباد', 'بشر'],
    ['طريق', 'ثنية', 'درب'],
    ['قد', 'قدر', 'حجم'],
    ['حاجة', 'شيء', 'شي'],
    ['ساهل', 'سهل'],
    ['صعيب', 'صعب'],
    ['يربح', 'ربح', 'يكسب', 'كسب'],
    ['يخسر', 'خسر', 'يضيع', 'ضاع'],
    ['سبع', 'أسد'],
    ['يهز', 'هز', 'يحرك', 'حرك'],
    ['يسكر', 'سكر', 'يغلق', 'غلق', 'سد', 'يسد'],
    ['يرتاح', 'استريح', 'ارتاح', 'يستريح'],
  ];

  const bare = (t) => (t.length > 3 && t.startsWith('ال') ? t.slice(2) : t);
  // Racine approximative : préfixe de conjugaison et pronom final retirés (يطيح → طيح, خروجو → خروج)
  function stem(w) {
    let s = w;
    const pre = ['ست', 'ت', 'ي', 'ن', 'ا'].find((p) => s.startsWith(p) && s.length - p.length >= 3);
    if (pre) s = s.slice(pre.length);
    const suf = ['وها', 'وهم', 'هم', 'ها', 'كم', 'ني', 'ون', 'ين', 'ات', 'وا', 'و', 'ه', 'ك', 'ي', 'ش']
      .find((x) => s.endsWith(x) && s.length - x.length >= 2);
    return suf ? s.slice(0, -suf.length) : s;
  }
  const skel = (w) => { const s = stem(w); return s[0] + s.slice(1).replace(/[اوي]/g, ''); }; // طاح = يطيح = تطيح
  const PRONOUN = ['وها', 'وهم', 'ها', 'هم', 'كم', 'ني', 'ك', 'ه', 'و'];

  function word(w, neg = false) {
    const b = bare(w);
    const forms = new Set([w, b]);
    const art = w.match(/^(?:و|ف)?(?:ب|ل|ك)?ال(.{2,})$/) || w.match(/^(?:و|ف)?لل(.{2,})$/); // بالساهل, للدار
    if (art) forms.add(art[1]);
    if (w.length >= 4 && /^[وف]/.test(w)) forms.add(bare(w.slice(1)));                    // واليد, فيبان
    [...forms].forEach((f) => { if (f.length >= 3 && f.endsWith('و')) forms.add(`${f.slice(0, -1)}ه`); }); // يدّو = يده
    // Clés de synonymes : chaque forme, avec et sans pronom final (صاحبك → صاحب)
    const keys = new Set(forms);
    [...forms].forEach((f) => {
      const p = PRONOUN.find((x) => f.endsWith(x) && f.length - x.length >= 3);
      if (p) keys.add(f.slice(0, -p.length));
    });
    const fn = neg || [...forms].some((f) => FN.has(f)) || (/^[وف]/.test(w) && FN.has(w.slice(1))); // وهو, فيها
    return { w, b, forms, keys, sk: skel(b), neg, fn };
  }

  // Texte → liste de mots (négations repérées : « ما يبكيش » / « مايبكيش » → négation + « يبكي »)
  function analyse(text) {
    const raw = tokens(text, true).map(softLetters);
    return raw.map((w, k) => {
      if (NEG.has(w)) return word(w, true);
      if (w.length >= 5 && w.startsWith('ما') && w.endsWith('ش')) return { ...word(w.slice(2, -1)), negIn: true };
      if (w.length >= 4 && w.endsWith('ش') && NEG.has(raw[k - 1] || '')) return word(w.slice(0, -1));
      return word(w);
    });
  }
  const view = (list) => ({
    list,
    neg: list.some((t) => t.neg || t.negIn),
    content: list.filter((t) => !t.fn),
  });

  let synMap = null;
  function synonymOf(t) {
    if (!synMap) {
      synMap = new Map();
      SYNONYMS.forEach((group, g) => group.forEach((s) => analyse(s).forEach((x) => x.keys.forEach((k) => {
        if (k.length >= 2 && !synMap.has(k)) synMap.set(k, g);
      }))));
    }
    for (const k of t.keys) if (synMap.has(k)) return synMap.get(k);
    return -1;
  }

  const tolWord = (n) => (n <= 3 ? 0 : n <= 5 ? 1 : 2);
  const exact = (a, b) => [...a.forms].some((f) => b.forms.has(f));
  // Deux mots ont-ils le même sens ?
  function same(a, b) {
    if (exact(a, b)) return true;
    const la = a.b.length;
    const lb = b.b.length;
    if (la >= 3 && la === lb && /[يتنا]/.test(a.b[0]) && /[يتنا]/.test(b.b[0]) && a.b.slice(1) === b.b.slice(1)) return true; // يحمل = تحمل
    if (distance(a.b, b.b) <= tolWord(Math.min(la, lb))) return true;
    // Même racine (طاح = يطيح, مات = يموت) : prudence sur les racines de 2 lettres (دار ≠ دوّارة, كل ≠ كولو)
    if (a.sk === b.sk && Math.min(la, lb) >= 3 && Math.max(la, lb) <= (a.sk.length <= 2 ? 4 : a.sk.length + 3)) return true;
    if (Math.min(a.sk.length, b.sk.length) >= 3 && Math.max(a.sk.length, b.sk.length) >= 4 && distance(a.sk, b.sk) <= 1) return true;
    const g = synonymOf(a);
    return g >= 0 && g === synonymOf(b);
  }
  // Écart entre deux mots : 0 = même mot ou synonyme, 1-2 = forme proche, Infinity = autre sens
  function gapWord(a, b) {
    if (exact(a, b)) return 0;
    if (!same(a, b)) return Infinity;
    const g = synonymOf(a);
    return g >= 0 && g === synonymOf(b) ? 0 : Math.max(1, Math.min(2, distance(a.b, b.b)));
  }

  // Chaque mot de « ref » retrouvé dans « input » (un mot de la saisie ne sert qu'une fois)
  function align(input, ref) {
    const used = new Set();
    let missing = 0;
    ref.forEach((r) => {
      const i = input.findIndex((t, k) => !used.has(k) && same(t, r));
      if (i < 0) missing += 1;
      else used.add(i);
    });
    return { missing, used };
  }

  // Début du proverbe (dans « … » ou après « : ») : le joueur a le droit de le recopier
  function startOf(q) {
    const s = String(q.question || '');
    const m = s.match(/«([^»]+)»/);
    return analyse((m ? m[1] : s.slice(s.lastIndexOf(':') + 1)).replace(/…|\.{3}/g, ' '));
  }
  function withoutStart(list, start) {
    let i = 0;
    let j = 0;
    let content = false;
    while (i < list.length) {
      let k = j;
      while (k < start.length && !same(list[i], start[k])) k += 1;
      if (k >= start.length) break;
      content = content || !list[i].fn;
      i += 1;
      j = k + 1;
    }
    // Il faut au moins un vrai mot du début (un « ما » seul ne compte pas : « ما يخسرك » ≠ « يخسرك »)
    return content && i < list.length ? list.slice(i) : null;
  }

  // Mots collés (« يطيحفيها », « قبلالدار ») : comparaison du texte entier sans espaces ni « ال »
  const joined = (list) => list.filter((t) => !t.neg).map((t) => t.b).join('').replace(/ال/g, '');
  const pcache = new Map();
  function proverbOf(q) {
    if (pcache.has(q.id)) return pcache.get(q.id);
    const good = accepted(q);
    const refs = good.map((v) => view(analyse(v))).filter((r) => r.list.length);
    // Mots propres aux mauvais choix (absents de toutes les bonnes réponses) : interdits dans la saisie
    const distinct = wrongOnes(q).map((v) => view(analyse(v)))
      .flatMap((w) => w.content.filter((t) => !refs.some((r) => r.list.some((x) => exact(t, x)))));
    const data = { refs, distinct, start: startOf(q), hedge: good.some((v) => tokens(v).some((t) => HEDGE.has(t))) };
    pcache.set(q.id, data);
    return data;
  }

  function checkProverb(input, q) {
    const p = proverbOf(q);
    const all = analyse(input);
    if (!all.length || !p.refs.length) return { ok: false, close: false };
    // Le début du proverbe recopié, sans la fin
    const inStart = (t) => p.start.some((s) => exact(t, s));
    if (all.every((t) => t.fn || inStart(t))) return { ok: false, close: false };
    const hedge = !p.hedge && all.some((t) => HEDGE.has(t.w));
    const cut = withoutStart(all, p.start);
    let ok = false;
    let ratio = 0;
    [all, ...(cut ? [cut] : [])].forEach((list) => {
      const I = view(list);
      if (!I.content.length) return;
      p.refs.forEach((R) => {
        const ref = R.content.length ? R.content : R.list.filter((t) => !t.neg);
        if (!ref.length) return;
        const m = align(I.content, ref);
        const n = ref.length;
        ratio = Math.max(ratio, (n - m.missing) / n);
        const covered = m.missing === 0 || (n >= 4 && m.missing === 1);
        const a = joined(I.list);
        const b = joined(R.list);
        const whole = !covered && I.list.length !== R.list.length && distance(a, b) <= Math.min(1, tolWord(b.length));
        // Mots en trop (hors début du proverbe) : au plus 1 pour 2 mots de la réponse
        const extras = I.content.filter((t, k) => !m.used.has(k) && !inStart(t)).length;
        // Un mot plus proche d'un mauvais choix que de la bonne réponse (« يشكي » ≠ « يبكي ») : refusé
        const trap = I.content.some((t) => {
          const toWrong = Math.min(Infinity, ...p.distinct.map((d) => gapWord(t, d)));
          return toWrong < Infinity && toWrong <= Math.min(Infinity, ...ref.map((r) => gapWord(t, r)));
        });
        if (I.neg === R.neg && ((covered && extras <= Math.floor(n / 2)) || whole) && !trap) ok = true;
      });
    });
    ok = ok && !hedge;
    return { ok, close: !ok && ratio >= 0.5 };
  }

  // Proverbe proposable à l'écrit : la bonne réponse passe, aucun mauvais choix ne passe
  const proverbTypable = (q) => checkProverb(q.answers[q.correct], q).ok
    && !wrongOnes(q).some((w) => checkProverb(w, q).ok);

  // Proposable à l'écrit ? (aucun mauvais choix ne doit pouvoir passer pour la bonne réponse)
  const cache = new Map();
  function typable(q) {
    if (!q || !Array.isArray(q.answers)) return false;
    if (cache.has(q.id)) return cache.get(q.id);
    const good = accepted(q);
    const ok = !(typeof ANSWERS !== 'undefined' && ANSWERS[q.id] === false)
      && (isProverb(q)
        ? proverbTypable(q)
        : good.some((v) => keyOf(v).length <= MAX_TYPABLE || numbersOf(v))
          && !wrongOnes(q).some((w) => good.some((v) => accepts(w, v, q) || accepts(v, w, q))));
    cache.set(q.id, ok);
    return ok;
  }

  // Indice affiché sous le champ : 'digits' | 'both' (arabe ou français) | 'arabic' | 'proverb'
  function hint(q) {
    if (isProverb(q)) return 'proverb';
    const main = q.answers[q.correct];
    if (numbersOf(main) && !wordsOf(main).length) return 'digits';
    return accepted(q).some((v) => /[a-z]/i.test(v)) ? 'both' : 'arabic';
  }

  // Garde « dictionnaire » : toutes les réponses connues du jeu (bonnes et mauvaises, toutes questions)
  const HEDGE = new Set(['ولا', 'او', 'ou', 'or']);
  let known = null;
  function knownKeys() {
    if (!known) {
      known = new Set();
      const add = (t) => variants(t).forEach((v) => known.add(keyOf(v)));
      if (typeof TOPICS !== 'undefined') TOPICS.forEach((t) => (t.questions || []).forEach((x) => x && Array.isArray(x.a) && x.a.forEach(add)));
      if (typeof ANSWERS !== 'undefined') Object.values(ANSWERS).forEach((list) => Array.isArray(list) && list.forEach(add));
    }
    return known;
  }

  // { ok, close } — close : la saisie était presque bonne (pour « قريب برشا ! »)
  function check(input, q) {
    if (!keyOf(input)) return { ok: false, close: false };
    if (isProverb(q)) return checkProverb(input, q);
    const good = accepted(q).map((v) => ({ g: gap(input, v, q), t: tolerance(keyOf(v)), k: keyOf(v) }));
    const best = Math.min(...good.map((x) => x.g - x.t));
    const nearest = Math.min(...good.map((x) => x.g));
    const trap = Math.min(...wrongOnes(q).map((w) => gap(input, w, q)));
    // Une saisie approximative qui est exactement UNE AUTRE réponse connue (ex. « طيّارة » ≠ « سيّارة ») est refusée
    const k = keyOf(input);
    const otherWord = nearest > 0 && knownKeys().has(k) && !good.some((x) => x.k === k);
    // « X ولا Y » / « X ou Y » : répondre deux choses à la fois ne compte pas
    const hedge = tokens(input).some((t) => HEDGE.has(t)) && !accepted(q).some((v) => tokens(v).some((t) => HEDGE.has(t)));
    const ok = best <= 0 && nearest < trap && !otherWord && !hedge;
    return { ok, close: !ok && Number.isFinite(best) && best <= 2 };
  }

  // Le catalogue a changé (js/data.js) : les caches calculés sur les anciennes questions sont vidés
  function reset() {
    cache.clear();
    pcache.clear();
    known = null;
  }
  if (typeof Data !== 'undefined') Data.onChange(reset);

  return { check, typable, hint, accepted, keyOf, distance, reset, isProverb };
})();










