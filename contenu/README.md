# 📚 Contenu — lots de nouvelles questions

Chaque dossier `lot-N/` contient les fichiers validés `.txt` et les propositions rejetées `.a-revoir.md`.

- Lot 1 : contenu humain déjà relu (248 questions), SQL `03-lot-1-questions.sql`.
- Lot 3 : 429 questions validées par le tri conservateur, puis **relues une par une** : 168 retirées (fausses,
  douteuses ou en double), 134 corrigées → **261 questions**, SQL `08-lot-3-questions.sql` ; les propositions
  douteuses restent en quarantaine.
- Le script `07-nettoyage-lots-generes.sql` archive les anciens lots Gemini rejetés.
- Les relectures sont dans `09-relecture-questions.sql` et `10-relecture-questions.sql` (voir plus bas).
- Lot 5 : **107 questions ديني / أمثال / ألغاز** repêchées de la quarantaine du lot 3 après relecture une par une
  (56 ديني, 29 أمثال, 22 ألغاز ; erreurs corrigées, hadiths faibles, proverbes inventés et devinettes ambiguës
  écartés), SQL `11-lot-5-questions.sql`. Thèmes sensibles : un coup d'œil humain sur `contenu/lot-5/*.txt`
  avant d'exécuter ce SQL est recommandé (le n° 4 n'est pas réutilisé : c'était un ancien lot Gemini archivé).
- Lot 6 : **108 questions** (alghaz 6, amthal 9, cinema-musique 14, culture 9, din 12, geographie 16, sciences 13,
  sport 19, tunisie 10) après retrait de 36 doublons, SQL `12-lot-6-questions.sql` (généré par `node tools/lot-to-sql.js lot-6`, contrôles OK).
  Comme le lot 5, les thèmes `din`, `amthal` et `alghaz` demandent un coup d'œil humain sur `contenu/lot-6/*.txt`
  avant d'exécuter ce SQL. À exécuter après `11-lot-5-questions.sql` si les deux lots sont utilisés.
- Lot 7 : **253 questions** (alghaz 14, amthal 14, cinema-musique 25, culture 26, din 25, geographie 40, sciences 29,
  sport 38, tunisie 42) après retrait des doublons avec le jeu et les lots 1, 3, 5 et 6, et des questions trop faciles
  (`16-retrait-doublons-lot-7.sql` archive celles déjà en base) ; SQL `13-lot-7-questions.sql`
  (généré par `node tools/lot-to-sql.js lot-7`). Les thèmes `din`, `amthal` et `alghaz` demandent une relecture humaine
  avant d'exécuter ce SQL. Objectif de 100 questions par thème : pas encore atteint (alghaz et amthal sont courts).
- Lot 16 : **50 questions 📺 شوفلي حل** rédigées et vérifiées une par une à partir des articles Wikipédia
  « شوفلي حل (سلسلة) » (ar : intrigue + distribution) et « Choufli Hal » (fr : fil des saisons) : 23 sur l'histoire
  et 27 sur la distribution ; SQL `36-lot-16-questions.sql`. Les propositions IA contredites par ces sources ont été
  retirées de `choufli.a-revoir.md` (le reste y reste en quarantaine, non vérifié).
  Les 50 questions intégrées au jeu ont été relues en derja tunisienne (21 corrigées : mots de fusha remplacés,
  « ممرّض » retiré des propositions car le wiki ar le décrit ainsi) → `35-relecture-questions.sql`.
  Ordre d'exécution dans Supabase : `34-theme-choufli.sql` (si pas encore fait) → `35` → `36`.


Chaque dossier `lot-N/` contient **un fichier par thème** (le nom du fichier = identifiant du thème :
`tunisie.txt`, `culture.txt`, `geographie.txt`, `sciences.txt`, `cinema-musique.txt`, `sport.txt`,
`alghaz.txt`, `din.txt`, `amthal.txt`, `choufli.txt`).

## Nouveau thème intégré (ex. 📺 شوفلي حل)

1. Créer `js/topics/<id>.js` (au moins 10 questions), l'ajouter dans `index.html` (balise `<script>`) et dans `sw.js`.
2. Réponses acceptées à l'écrit : `js/topics/_answers.js` (clés `<id>-N`).
3. `node tools/export-seed.js` puis `node tools/theme-to-sql.js <id>` → `supabase/maj/NN-theme-<id>.sql` à exécuter dans
   Supabase **avant** tout lot de ce thème (le thème doit exister dans la base).
4. Pour la génération IA : consigne et sous-sujets dans `tools/generer.js` (`GUIDE`, `SOUS_SUJETS`).
   Le thème `choufli` est traité comme un thème sensible : relecture humaine obligatoire (personnages, liens de
   parenté et répliques sont faciles à inventer pour une IA).

## Format (une question par ligne)

```
question | bonne réponse | mauvaise réponse 1 | mauvaise réponse 2 | anecdote 💡 (optionnel) | variantes acceptées à l'écrit, séparées par ; (optionnel)
```

- La 1ʳᵉ ligne (en-tête) est ignorée.
- Pas de `|` dans les textes ; guillemets « ».
- Les mauvaises réponses doivent être **plausibles** (même catégorie, même ordre de grandeur) : c'est ce qui
  rend le niveau ساهل (2 choix) non évident.
- Variantes : surtout l'orthographe française des noms (ex. `Zama`, `Hadrumetum`) pour le niveau صعيب.
- **Pas d'indice dans la question** : pas de titre original entre parenthèses (ex. `(The Godfather)`), pas de nom latin,
  pas de formule « يعرفوه بـ … » qui donne la réponse, et les propositions ne reprennent pas ces indices. Le générateur
  met ces questions de côté automatiquement ; `lot-to-sql.js` ne contrôle pas encore cette règle sur les `.txt` existants.

## Mettre un lot dans le jeu

**Option 1 — en une fois (recommandé)** :
```cmd
node tools/lot-to-sql.js lot-1
```
→ vérifie tout (format, 3 réponses différentes, longueurs, doublons avec les questions existantes et à l'intérieur
du lot) puis génère `supabase/maj/03-lot-1-questions.sql` : à coller dans **Supabase → SQL Editor → Run**.
Ré-exécutable : une question déjà présente dans la base n'est jamais ajoutée deux fois.

**Option 2 — thème par thème** : page admin → **📥 Import en masse** → choisir le thème → coller le contenu du
fichier → **Vérifier** → **Importer**.

Les nouvelles questions sortent **en premier** chez chaque joueur (✨ جديد, pendant 30 jours) et entrent dans le
défi du jour 2 jours après leur publication.

## 🤖 Générer un lot avec l'IA (gratuit : Google Gemini)

> **Règles d'un nouveau lot** (3 niveaux du jeu, doublons sous toutes formes, indices, propositions homogènes,
> jouable à l'écrit) et procédure complète pour un gros lot : voir **[REGLES.md](REGLES.md)**.
> Contrôle d'un lot à tout moment : `node tools/regles-questions.js contenu/lot-N`.

1. **Clé gratuite** (une seule fois) : https://aistudio.google.com/apikey → *Create API key*. Crée le fichier
   `.env` à la racine du projet (il n'est jamais envoyé sur GitHub) :
   ```
   GEMINI_API_KEY=ta_clé
   ```
2. **Générer** :
   ```cmd
   node tools/generer.js tunisie 30
   node tools/generer.js tunisie 20 --sujet "تاريخ الحفصيين" --niveau difficile
   node tools/generer.js din 20 --niveau moyen --lot lot-4
   ```
   Thèmes : `tunisie`, `culture`, `geographie`, `sciences`, `cinema-musique`, `sport`, `alghaz`, `din`, `amthal`.
   Niveaux : `moyen`, `difficile`, `mixte` (par défaut). Lot par défaut : le dernier lot pas encore converti en SQL.
3. **Ce que fait l'outil**, par paquets de 10 :
   - **rédaction** avec une consigne détaillée (derja, faits vérifiables, 3 réponses plausibles, anecdote 💡,
     variantes FR), des exemples de tes questions et la liste de **toutes** les questions existantes (anti-doublons) ;
   - **contrôles** : format, longueurs, réponses différentes, réponse devinable, doublons et quasi-doublons ;
   - **vérification des faits** par une 2ᵉ passe avec la **recherche Google** (bonne réponse exacte, aucune mauvaise
     réponse défendable, anecdote exacte).
4. **Résultat** : toutes les propositions vont dans `contenu/lot-N/<thème>.a-revoir.md`. Le générateur n'écrit
   jamais dans un `.txt` (aucune option ne le permet).
5. **Tri conservateur** : `node tools/review-lot.js lot-N` (ou `npm run review:lot -- lot-N`) écrit les questions
   sûres dans les `.txt` et laisse les autres en quarantaine (`.a-revoir.md`, `review-rapport.md`). Les thèmes
   `din`, `amthal` et `alghaz` restent toujours en quarantaine : ils exigent une vérification humaine.
6. **Relis les `.txt`**, puis lance `node tools/lot-to-sql.js lot-N`.

Pour générer les 9 thèmes d'un coup : `node tools/generer-tous.js --count 100` (ou `npm run generer:tous -- --count 100`).

Niveau gratuit : environ 10 requêtes par minute et quelques centaines par jour, l'outil attend tout seul. Si le quota du
jour est atteint, l'outil passe tout seul au modèle suivant (`gemini-3.5-flash` → `gemini-flash-latest` →
`gemini-3-flash-preview` → `gemini-flash-lite-latest`) ; on peut aussi en imposer un avec `--modele …`.
La recherche Google n'est en général **pas incluse** dans le quota gratuit : la vérification se fait alors par l'IA seule
(2ᵉ passage sceptique), d'où l'importance de ta relecture.

## 🔎 Relire et corriger des questions (jeu + lots, même déjà en ligne)

1. **Lister** les questions d'un thème, toutes sources confondues :
   ```cmd
   node tools/lister-questions.js tunisie > liste-tunisie.txt
   ```
   Chaque ligne commence par sa source : `B12` = 12ᵉ question intégrée au jeu (`js/topics/tunisie.js`),
   `L3:57` = ligne 57 de `contenu/lot-3/tunisie.txt`.
2. **Écrire les corrections** dans un dossier (hors du projet), un fichier `<thème>.json` par thème :
   ```json
   [
     { "src": "L3:57", "check": "صفاقس", "variants": "القرن 9; القرن التاسع" },
     { "src": "L3:19", "check": "المدرب", "question": "…", "fact": "…" },
      { "src": "L3:12", "check": "…", "del": true, "motif": "doublon" },

     { "src": "B12", "check": "…", "good": "…", "bad": ["…", "…"], "accepted": ["…"] }
   ]
   ```
   `check` = un morceau de la question actuelle (protège contre une ligne décalée). Champs possibles :
   `question`, `good`, `bad` (les 2 mauvaises), `fact` (`""` = retirer), `variants` (lots) ou `accepted` (jeu),
    `del` (lots seulement : une question du jeu ne se supprime pas, ses identifiants doivent rester) ; avec `del`, le
    `motif` est obligatoire : `doublon`, `reponse-douteuse`, `trop-facile`, `reponse-dans-question` ou `autre`.

3. **Essayer puis appliquer** :
   ```cmd
   node tools/appliquer-relecture.js C:\chemin\corrections --essai
   node tools/appliquer-relecture.js C:\chemin\corrections
   ```
   → corrige `js/topics/*.js`, `_answers.js` et `contenu/lot-N/*.txt`, et crée `supabase/maj/NN-relecture-questions.sql`
   qui corrige les questions **déjà en ligne** (retrouvées par thème + texte) et **archive** celles retirées.
   Une question modifiée entre-temps depuis la page admin n'est pas touchée. Ré-exécutable.
4. **Ensuite** : `node tools/lot-to-sql.js lot-N` pour chaque lot touché (SQL des lots à jour), `node tools/export-seed.js`
   si des questions du jeu ont changé, puis `npm run check`. Dans Supabase, exécute le nouveau fichier `NN-relecture`.
