# ✅ Règles d'un nouveau lot de questions

Ces règles s'appliquent à **chaque** question de **chaque** thème. Elles sont contrôlées automatiquement par
`tools/regles-questions.js`, utilisé par la génération (`tools/generer.js`) et par le tri (`tools/review-lot.js`).
Les points que la machine ne peut pas juger (exactitude, intérêt, difficulté) passent par la 2ᵉ passe IA, puis par
**ta relecture**.

## Une question sert aux 3 niveaux du jeu

| Niveau | Ce que voit le joueur | Ce que la question doit garantir |
|---|---|---|
|  ساهل | 2 choix : la bonne réponse + 1 mauvaise | Question **juste**, claire, logique, qui a du sens et apprend quelque chose |
|  متوسّط | 3 choix | **Aucune proposition dans la question**, et les 3 propositions **se ressemblent** (la réponse ne doit pas sauter aux yeux) |
|  صعيب | Le joueur **écrit** la réponse | Bonne réponse **courte** (1 à 3 mots ou un nombre), variantes d'écriture fournies, aucune mauvaise réponse qui s'écrit presque pareil |

## Règles contrôlées automatiquement

| Règle | Bloquante | Contenu |
|---|---|---|
| **R1 format** | oui | Question de 10 à 250 caractères, 3 réponses différentes (≤ 80 caractères), pas de `|`, pas de caractère abîmé, pas de titre latin entre parenthèses |
| **R2 doublon** | oui | La question n'existe **sous aucune forme**, **tous thèmes confondus** : même question, question presque identique, même fait demandé autrement, ou même bonne réponse déjà dans le thème. Sources : jeu, tous les lots (validés et à revoir), base en ligne, et `contenu/base-complete.json` (brouillons et archivées) |
| **R3 indice** | oui | Ni la bonne réponse ni un de ses mots-clés dans l'énoncé (sauf si les mauvaises réponses partagent ce mot) ; aucune mauvaise réponse dans l'énoncé |
| **R4 propositions** | oui | Même nature (nombre ↔ nombre, « سورة … » ↔ « سورة … », « جبل … » ↔ « جبل … »), longueurs comparables, jamais « كلّ / لا شيء » |
| **R5 écrit** | non (avertissement) | Jouable au niveau صعيب selon les vraies règles du jeu (`js/answer.js`). Objectif : **au moins 70 %** du lot |

## Règles vérifiées par l'IA puis par toi

- **Exacte** : fait établi, stable, vérifiable (source citée) ; une seule bonne réponse, incontestable.
- **Pas trop facile** : pas de « capitale de la France », pas de réponse trouvable par élimination ou bon sens.
- **Valeur ajoutée** : le joueur apprend un fait utile ou étonnant (pas un chiffre arbitraire) ; anecdote  vraie.
- **Logique et claire** : sans ambiguïté (date, lieu, personne précisés), derja correcte.
- **Thèmes sensibles** (`din`, `amthal`, `alghaz`) : toujours relus par un humain (hadiths, proverbes authentiques,
  devinettes à une seule réponse).

## Produire un gros lot (tous les thèmes)

1. **Export de la base complète** (pour ne jamais refaire une question archivée ou en brouillon) : exécute
   `supabase/export-base-complete.sql` dans Supabase et colle le résultat dans `contenu/base-complete.json`.
2. **Génération** (par paquets de 10, un sous-sujet différent à chaque paquet) :
   ```cmd
   node tools/generer-tous.js --count 100 --lot lot-9
   ```
   Pour un seul thème : `node tools/generer.js sport 100 --lot lot-9` (ou `--sujet "…"` pour imposer un sous-sujet).
3. **Tri automatique** : `node tools/review-lot.js lot-9` → les questions conformes vont dans les `.txt`, les autres
   restent dans les `.a-revoir.md` avec la règle non respectée.
4. **Relecture humaine** des `.txt` (et des thèmes sensibles), puis **contrôle final** :
   ```cmd
   node tools/regles-questions.js contenu/lot-9
   ```
   → 0 erreur attendue, et la part jouable à l'écrit.
5. **SQL** : `node tools/lot-to-sql.js lot-9` → fichier `supabase/maj/NN-lot-9-questions.sql` à exécuter dans Supabase.
