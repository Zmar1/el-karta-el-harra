# 📲 Publier « الكارطة الحارّة » sur les stores — étape par étape

> Ordre conseillé : **Google Play d'abord** (Windows suffit, 25 $ une seule fois), **App Store ensuite** (Mac obligatoire,
> 99 $ par an). Les questions se mettent à jour toutes seules depuis la base : on ne republie l'appli que si le code change.

> ⚠️ **Avant la 1ʳᵉ publication** : Supabase → SQL Editor → exécuter `supabase/maj/52-signaler-bloquer.sql`
> (🚩 signaler / 🚫 bloquer un joueur, exigé par Apple et Google). Ensuite, **chaque jour** : page admin →
> **👥 Joueurs → 🚩 Joueurs signalés** (pastille rouge sur l'onglet) → traiter en **moins de 24 h**.

---

## 🤖 PARTIE 1 — Google Play (Android)

### Étape 1 · Créer le compte développeur (1 fois, ~1 à 3 jours de vérification)
1. Va sur https://play.google.com/console avec ton compte Gmail → **Compte personnel**.
2. Paye **25 $** (carte bancaire internationale) et envoie ta **pièce d'identité** (vérification Google).
3. Google demande aussi de **valider un vrai téléphone Android** : installe l'appli « Google Play Console » sur ton
   téléphone et connecte-toi avec le même compte quand c'est demandé.

> 🪪 **Noms et adresse e-mail : ce qui doit correspondre à la pièce d'identité**
> | Champ | Valeur | Doit correspondre à la pièce d'identité ? |
> |---|---|---|
> | Compte Gmail de connexion | `qallebellaaba@gmail.com` | Non (n'importe quelle adresse, mais garde-la à vie + validation en 2 étapes) |
> | **Nom légal** + adresse (profil de paiement / vérification) | ton vrai nom, **exactement** comme sur la CIN / le passeport | **Oui** : c'est ce que Google compare |
> | Carte bancaire des 25 $ | de préférence à **ton** nom | Conseillé (une carte au nom d'un autre peut bloquer la vérification) |
> | **Nom du développeur** (affiché sur le Play Store) | `El Karta` (ou `الكارطة الحارّة`) | Non : nom public libre |
> | E-mail de contact (public) | `qallebellaaba@gmail.com` | Non |
>
> ⚠️ Si ce compte Gmail a déjà un **profil de paiement Google** à un autre nom, il ne peut pas être renommé : crée-en
> un nouveau à ton nom pendant l'inscription. Apple (compte « Individual ») affichera ton **nom légal** comme vendeur ;
> « El Karta » comme vendeur exige un compte **Organisation** (société + numéro D-U-N-S).

> 💳 **Payer depuis la Tunisie** (les 25 $ de Google, puis les 99 $/an d'Apple) — par ordre de préférence :
> 1. **Carte Technologique Internationale (CTI)** demandée à ta banque tunisienne : à **ton nom**, débitée en TND,
>    faite pour payer des services en ligne à l'étranger (plafond annuel fixé par la BCT). Aucun risque pour la
>    vérification, et elle resservira pour Apple chaque année.
> ❌ Les **cartes cadeaux Google Play** ne marchent pas pour les frais d'inscription.

### Étape 2 · Préparer la version (à chaque publication)
1. Dans `android/app/build.gradle` : `versionCode` **+1** à chaque envoi (2, 3, 4…) et `versionName` (« 1.1 », « 1.2 »…).
   Actuellement : `versionCode 2`, `versionName "1.1"`.
2. Dans le dossier du projet :
   ```cmd
   npm run android
   ```

### Étape 3 · Fabriquer le fichier signé `.aab`
1. Android Studio → **Build → Generate Signed App Bundle or APK…** → **Android App Bundle** → *Next*.
2. **Key store path → Create new…** (la 1ʳᵉ fois seulement) :
   - Emplacement : HORS du projet, par ex. `C:\Users\m.zarrouki\Documents\cles\karta-harra.jks` ;
   - Mots de passe (fichier + clé), alias `karta-harra`, validité **25 ans** ou plus, ton nom.
   - ⚠️ **Sauvegarde ce fichier `.jks` + les mots de passe** (clé USB + gestionnaire de mots de passe). Sans eux, plus
     aucune mise à jour possible. Il n'est jamais envoyé sur GitHub (`.gitignore`).
3. *Next* → choisis **release** → *Create*.
4. Le fichier est ici : `android\app\release\app-release.aab`.

### Étape 4 · Créer l'application dans la Play Console
**Créer une application** :
- Nom : `الكارطة الحارّة` · Langue par défaut : **Arabe – ar** · **Jeu** · **Sans frais** · coche les déclarations.

### Étape 5 · « Configurer votre application » (tableau de bord, une tâche à la fois)
| Tâche | Réponse |
|---|---|
| Règles de confidentialité | `https://zmar1.github.io/el-karta-el-harra/confidentialite.html` |
| Accès à l'application | **Certaines fonctionnalités sont limitées** → *Ajouter des instructions* : nom « Compte facultatif », identifiant/mot de passe : laisser vide, autres infos : `No account needed to play. Online play (🌐), friends (👥) and leaderboards need a free sign-in: tap 👤, enter ANY e-mail address you own and type the code received (sign-up is open).` |
| Annonces | **Non**, pas de publicité |
| Classification du contenu | Catégorie **Jeu** → questionnaire : pas de violence, pas de sexe, pas de jeux d'argent, pas de drogue ; **interaction entre utilisateurs : Oui** (jeu en ligne 🌐, amis 👥, pseudos dans les classements) mais **pas de chat / messages libres**, pas de partage de position, pas d'achats → tout public. Pseudos filtrés (mots grossiers refusés, `maj/42`), avatars = emojis imposés, **signaler / bloquer un joueur** (bouton « ⋯ », `maj/52`), règles de conduite acceptées à la création du compte, bannissement depuis l'admin |
| Public cible | **13 ans et plus** (évite le programme « Familles ») · l'appli n'est pas destinée aux enfants |
| Sécurité des données | Collecte : **Infos personnelles → Adresse e-mail** (gestion du compte), **Nom** (le pseudo) et **ID utilisateur** + **Activité dans l'application → Autres contenus générés par l'utilisateur** (réponse signalée 📮) et **Autres actions** (scores, liste d'amis). Toutes : non partagées · chiffrées en transit · **suppression possible** · collecte **facultative** · finalité **Fonctionnement de l'appli** / **Gestion du compte**. Le rappel 🔔 est une notification **locale** : aucune donnée envoyée, rien à déclarer |
| Suppression du compte | Lien : la page de confidentialité (section 5) — et c'est possible dans l'appli (👤 حسابي → 🗑️) |
| Applis gouvernementales / financières / santé | Non |
| Catégorie | **Jeux → Quiz** · e-mail de contact : qallebellaaba@gmail.com |

### Étape 6 · Fiche du Play Store (Croissance → Présence sur le Play Store → Fiche principale)
Images : `npm run store:assets` les fabrique dans `store/` :
- Icône **512 × 512** : `store/play-icon-512.png`
- Image de présentation **1024 × 500** : `store/play-feature-1024x500.png`
- **Captures d'écran** (2 minimum, 4 à 8 conseillées) : sur le téléphone, ouvre l'appli et fais des captures
  (accueil, une carte avec question, 🦉 للفهايمية, 🔐 كلمة السرّ, écran de fin). Format portrait, telles quelles.

Textes (copier-coller) — ajoute aussi la **traduction française** (« Gérer les traductions → Français »).

**Nom (30 max)** : `الكارطة الحارّة`

**Description courte (80 max)** :
- ar : `لعبة أسئلة 100% تونسية: تونس، أمثال، ديني، رياضة، ألغاز و كلمة السرّ 🇹🇳`
- fr : `Quiz 100 % tunisien : culture, proverbes, sport, énigmes et Mot de passe 🇹🇳`

**Description longue (ar)** :
```
🃏 الكارطة الحارّة: لعبة أسئلة 100% تونسية، بالدارجة!
قلّب كارطة، اقرا السؤال و جاوب قبل ما يوفى الوقت ⏱️

🇹🇳 تونس، 🕌 ديني، ⚽ رياضة، 🧠 ثقافة عامّة، 🌍 جغرافيا، 🔬 علوم، 🎬 سينما و مزيكة، 🗣️ كمّل المثل، 📺 شوفلي حل…
🦉 للفهايمية: ألغاز في تصاور، خمّم على راحتك و بعد الجواب تلقى الحلّ مفسّر.
🔐 كلمة السرّ: فريق ضدّ فريق، دقيقة لكل فريق… قدّاش من كلمة تلقاو؟

🎚️ 3 مستويات: ساهل، متوسّط و صعيب (تكتب الجواب بالعربي ولا بالفرنسي)
🌶️ كارطات حارّة: النقاط بزوز! · 🧿 خمسة مخبّية: فرصة ثانية
🗓️ تحدّي اليوم: نفس الـ10 أسئلة لكل التوانسة، شارك نتيجتك
🤝 تحدّى صحابك برابط · 👥 من 2 لـ 6 على نفس التليفون · ⚔️ وجه لوجه
🏆 ترتيب اليوم، الجمعة و الولايات (حساب اختياري)
📴 تخدم بلاش إنترنت · بلاش · بلا إشهار

أسئلة جدد كل جمعة! 🔥
```

**Description longue (fr)** :
```
🃏 El Karta El Harra : le jeu de cartes-quiz 100 % tunisien, en derja !
Retourne une carte, lis la question et réponds avant la fin du temps ⏱️

🇹🇳 Tunisie, 🕌 religion, ⚽ sport, 🧠 culture générale, 🌍 géographie, 🔬 sciences, 🎬 cinéma & musique,
🗣️ proverbes à compléter, 📺 Choufli Hal…
🦉 « للفهايمية » : des énigmes en images, avec la solution expliquée.
🔐 « Mot de passe » : équipe contre équipe, une minute chacune… combien de mots allez-vous trouver ?

🎚️ 3 niveaux : facile, moyen, difficile (réponse écrite en arabe ou en français)
🌶️ Cartes piquantes : points doublés · 🧿 Khamsa cachée : seconde chance
🗓️ Défi du jour : les mêmes 10 questions pour tous, partage ton score
🤝 Défie tes amis par lien · 👥 de 2 à 6 sur le même téléphone · ⚔️ face à face
🏆 Classements du jour, de la semaine et des gouvernorats (compte facultatif)
📴 Fonctionne sans Internet · gratuit · sans publicité
```

### Étape 7 · Test fermé obligatoire (compte personnel : 12 testeurs, 14 jours)
1. Crée un **Google Groupe** (https://groups.google.com) « testeurs-karta-harra » et ajoute-y **au moins 12** amis / famille
   (adresses Gmail). C'est plus simple que de saisir les adresses une à une.
2. Play Console → **Tester → Test fermé → Créer un canal** → *Testeurs* : l'adresse du Google Groupe.
3. **Créer une release** → envoie `app-release.aab` → notes de version (« النسخة الأولى 🎉 ») → *Enregistrer* →
   *Envoyer pour examen*. Accepte **la signature d'application par Google Play** (recommandé).
4. Envoie aux testeurs le **lien d'inscription** (onglet *Testeurs*) : chacun clique sur « Devenir testeur » puis
   installe l'appli depuis le Play Store. ⚠️ Ils doivent rester inscrits **14 jours d'affilée** (qu'ils ouvrent l'appli
   de temps en temps).

### Étape 8 · Passer en production
1. Après 14 jours : tableau de bord → **Demander l'accès à la production** (quelques questions sur le test : qui a
   testé, ce qui a été amélioré…).
2. Une fois accepté : **Production → Créer une release** → réutilise le même `.aab` (ou un nouveau avec `versionCode` +1)
   → pays : **tous** (ou Tunisie + pays du Maghreb/Europe) → *Envoyer pour examen*.
3. Examen Google : de quelques heures à ~7 jours. Ensuite l'appli est en ligne 🎉

### Mises à jour Android
`versionCode` +1 → `npm run android` → **Generate Signed App Bundle** avec **la même clé `.jks`** → Production →
Nouvelle release → envoyer.

---

## 🍏 PARTIE 2 — App Store (iPhone)

### Ce qu'il faut
- Un **Mac** récent avec **Xcode** (gratuit sur le Mac App Store). Pas de Mac ? Emprunte-en un, loue un Mac en ligne
  (ex. MacinCloud) ou utilise un service de build comme Codemagic.
- Le **Apple Developer Program** : **99 $ / an**, https://developer.apple.com/programs/enroll/ (avec ton identifiant
  Apple, en « Individual » ; vérification d'identité, 1 à 2 jours).
- Un iPhone pour tester (conseillé, pas obligatoire : le simulateur suffit pour les captures).

### Étape 1 · Créer le projet iOS (sur le Mac, 1 fois)
1. Installe **Xcode**, ouvre-le une fois (accepte la licence et laisse-le installer les composants iOS).
2. Installe **Node.js LTS** (https://nodejs.org) et **Git**, puis récupère le projet :
   ```bash
   git clone https://github.com/Zmar1/el-karta-el-harra.git && cd el-karta-el-harra
   npm install
   npm run ios:add      # installe Capacitor iOS, crée le dossier ios/ et ses icônes
   npm run ios:open     # ouvre le projet dans Xcode
   ```
3. Envoie le nouveau dossier `ios/` sur GitHub (commit) pour ne pas avoir à le recréer.

### Étape 2 · Réglages dans Xcode (cible « App »)
- **General** → *Display Name* : `الكارطة الحارّة` · *Bundle Identifier* : `tn.kartaharra.app` ·
  *Version* : `1.1` · *Build* : `1`.
- **Supported Destinations** : garde **iPhone** seulement (retire iPad et Mac) → pas de captures iPad à fournir.
- **Signing & Capabilities** → coche *Automatically manage signing* → *Team* : ton compte développeur.
- **Info** → ajoute la clé `App Uses Non-Exempt Encryption` = **NO** (l'appli n'utilise que le HTTPS standard).
- **Info → URL Types → +** : *Identifier* `tn.kartaharra.app`, *URL Schemes* `kartaharra` (les liens partagés et le
  lien de connexion de l'e-mail ouvrent l'appli, comme sur Android).
- **Manifeste de confidentialité** (exigé par Apple depuis 2024) : si `App/App/PrivacyInfo.xcprivacy` n'existe pas,
  **File → New → File… → App Privacy** (cible *App*), puis ouvre-le en *Source Code* et colle :
  ```xml
  <?xml version="1.0" encoding="UTF-8"?>
  <!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
  <plist version="1.0"><dict>
    <key>NSPrivacyTracking</key><false/>
    <key>NSPrivacyTrackingDomains</key><array/>
    <key>NSPrivacyCollectedDataTypes</key><array>
      <dict><key>NSPrivacyCollectedDataType</key><string>NSPrivacyCollectedDataTypeEmailAddress</string>
        <key>NSPrivacyCollectedDataTypeLinked</key><true/><key>NSPrivacyCollectedDataTypeTracking</key><false/>
        <key>NSPrivacyCollectedDataTypePurposes</key><array><string>NSPrivacyCollectedDataTypePurposeAppFunctionality</string></array></dict>
      <dict><key>NSPrivacyCollectedDataType</key><string>NSPrivacyCollectedDataTypeUserID</string>
        <key>NSPrivacyCollectedDataTypeLinked</key><true/><key>NSPrivacyCollectedDataTypeTracking</key><false/>
        <key>NSPrivacyCollectedDataTypePurposes</key><array><string>NSPrivacyCollectedDataTypePurposeAppFunctionality</string></array></dict>
      <dict><key>NSPrivacyCollectedDataType</key><string>NSPrivacyCollectedDataTypeGameplayContent</string>
        <key>NSPrivacyCollectedDataTypeLinked</key><true/><key>NSPrivacyCollectedDataTypeTracking</key><false/>
        <key>NSPrivacyCollectedDataTypePurposes</key><array><string>NSPrivacyCollectedDataTypePurposeAppFunctionality</string></array></dict>
    </array>
    <key>NSPrivacyAccessedAPITypes</key><array>
      <dict><key>NSPrivacyAccessedAPIType</key><string>NSPrivacyAccessedAPICategoryUserDefaults</string>
        <key>NSPrivacyAccessedAPITypeReasons</key><array><string>CA92.1</string></array></dict>
    </array>
  </dict></plist>
  ```
- Essaie : choisis un simulateur iPhone (ou ton iPhone branché) → ▶️ **Run**.

### Étape 3 · Créer la fiche dans App Store Connect
https://appstoreconnect.apple.com → **Apps → + → Nouvelle app** :
- Plateforme **iOS** · Nom `الكارطة الحارّة` · Langue principale **Arabe** · Bundle ID `tn.kartaharra.app` ·
  SKU `karta-harra-ios` · Accès complet.

Puis remplis :
| Rubrique | Réponse |
|---|---|
| Informations › Sous-titre (30 max) | `لعبة أسئلة 100% تونسية` |
| Catégorie | **Jeux → Quiz** (secondaire : Jeux → Famille) |
| Classification par âge | Questionnaire : aucun contenu sensible ; contenu généré (pseudos des classements) modéré par l'admin → âge proposé par Apple |
| Prix et disponibilité | **Gratuit** · tous les pays |
| Confidentialité de l'app | URL : la page de confidentialité · Données collectées : **Adresse e-mail**, **Identifiant utilisateur**, **Contenu de jeu** (scores) → usage *Fonctionnalités de l'app*, **liées** à l'utilisateur, **pas de suivi (tracking)** |
| Version › Mots-clés (100 max) | `quiz,tunisie,tunisia,تونس,أسئلة,ثقافة,أمثال,derja,jeu,famille,كلمة السر,ألغاز` |
| Version › Description | la description longue arabe ci-dessus (ajoute la localisation **Français** avec la description fr) |
| URL d'assistance | `https://zmar1.github.io/el-karta-el-harra/` |
| Captures d'écran | **iPhone 6,9 pouces** obligatoires (1320 × 2868 ou 1290 × 2796) : simulateur « iPhone 16 Pro Max » → **⌘ + S** sur chaque écran |
| Icône App Store | automatique (venue du projet) ; au besoin `store/appstore-icon-1024.png` (sans transparence) |

### Étape 4 · Envoyer la version à Apple
1. Xcode → en haut, choisis **Any iOS Device (arm64)** → menu **Product → Archive**.
2. Fenêtre *Organizer* → **Distribute App → App Store Connect → Upload** (tout par défaut).
3. Attends le traitement (15 à 30 min, e-mail d'Apple). Option : teste via **TestFlight** sur ton iPhone.
4. App Store Connect → ta version → **Build** : sélectionne celui envoyé.
5. **Informations pour l'examen** : tes coordonnées + note pour le testeur Apple, par ex. :
   > No login is required: all games work without an account (the account is optional, sign-in by e-mail code).
   > Online play, friends and leaderboards need a free sign-in: tap 👤, enter any e-mail address and the code
   > received (sign-up is open, so you can use your own address). There is no free text chat between players.
   > The app is a Tunisian-dialect (Arabic) quiz game with offline content, native sharing and local multiplayer modes.
   > Notifications are optional: a daily-challenge reminder (local notification, no server) is offered only after
   > the first daily challenge is completed. Nicknames shown in leaderboards are filtered and can be banned by the admin.
   > User safety (guideline 1.2): users accept the community rules (zero tolerance) when creating their profile; the
   > "⋯" button next to any other player (leaderboards, friends, online rooms) lets you REPORT or BLOCK that player.
   > Reports are reviewed within 24 hours (rename / suspension / ban); a player reported by 3 users is suspended
   > automatically. Rules and contact: https://zmar1.github.io/el-karta-el-harra/confidentialite.html#regles
6. **Soumettre pour examen** → réponse en général sous 24 à 48 h.

### Points qu'Apple vérifie (déjà prêts)
- ✅ **Suppression du compte dans l'appli** (👤 حسابي → 🗑️) — obligatoire chez Apple.
- ✅ **Pas de connexion Google dans l'appli** (seulement le code par e-mail) : sinon Apple exigerait aussi
  « Sign in with Apple ».
- ✅ Contenu jouable **hors ligne**, partage natif, modes multijoueur, rappel quotidien : l'appli n'est pas « un simple
  site web emballé » (règle 4.2). En cas de refus sur ce point, réponds poliment dans le *Resolution Center* en listant ces fonctions.
- ✅ **Contenu généré par les joueurs** (règle 1.2 : pseudos, réponses écrites en ligne) — les 4 points exigés :
  1. **règles acceptées** à la création du profil (case « قواعد اللعب », page `confidentialite.html#regles`, aucune tolérance) ;
  2. **filtre** des pseudos grossiers (`maj/42`) ;
  3. **signaler** et **bloquer** un joueur : bouton « ⋯ » (classements, amis, salle en ligne) → `maj/52` ;
  4. **réaction sous 24 h** : page admin → 👥 Joueurs → 🚩 (bannir / renommer) + suspension automatique à 3 signalements ;
     **e-mail de contact** dans l'appli (fenêtre de signalement) et dans la politique de confidentialité.
- ✅ **Notifications demandées au bon moment** (après le 1ᵉʳ défi du jour, avec une explication), jamais au lancement.
- ✅ **Manifeste de confidentialité** (`PrivacyInfo.xcprivacy`, étape 2) cohérent avec la rubrique « Confidentialité de l'app ».

### Mises à jour iOS
*Version* (1.2…) et/ou *Build* +1 dans Xcode → `npm run ios` → **Product → Archive** → Upload → nouvelle version dans
App Store Connect → Soumettre.

---

## 📵 PARTIE 3 — Après les stores : « application seulement » (plus de version web)

Le site `https://zmar1.github.io/el-karta-el-harra/` reste en ligne, mais ne montre plus le jeu : il affiche la page
**« 📲 حمّل التطبيق »** (`telecharger.html`) avec les boutons Google Play / App Store.

**Ce qui reste en ligne (obligatoire)** : la **page de confidentialité** (exigée par les stores), la **page admin**, et
le site lui-même, qui sert de « relais » : un **lien partagé** depuis l'appli (🤝 défi, 🌐 invitation à une salle,
🗓️ défi du jour) ou le **lien de connexion reçu par e-mail** ouvre directement l'appli (`kartaharra://`) ; si l'appli
n'est pas installée, Android envoie vers Google Play.

### Quand ?
Quand l'appli est **en production** sur Google Play (et sur l'App Store si tu veux aussi les iPhone). Tant que
l'iPhone n'est pas publié, les joueurs iPhone n'auront plus rien : attends idéalement les deux.

### Comment (2 minutes)
1. `js/config.js` :
   - `webGame: false`
   - `playStoreUrl` : déjà rempli (`https://play.google.com/store/apps/details?id=tn.kartaharra.app`)
   - `appStoreUrl` : colle l'adresse de la fiche App Store (App Store Connect → ta fiche → *Afficher sur l'App Store*)
2. Double-clique sur `publier.bat`. C'est tout : pas besoin de republier l'appli (le réglage n'a aucun effet dedans).
3. Vérifie sur un téléphone : `https://zmar1.github.io/el-karta-el-harra/` → page « 📲 حمّل التطبيق ».

Revenir en arrière : `webGame: true` puis `publier.bat`.

⚠️ Ne supprime **pas** le dépôt GitHub ni GitHub Pages : la page de confidentialité, l'admin et les liens partagés en
dépendent. (Le dépôt peut rester public ; pour le rendre privé, voir la discussion « dépôt privé » : il faut alors un
dépôt public séparé pour le site, ou GitHub Pro.)

