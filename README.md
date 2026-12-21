# Apprendre l'arabe

Application web progressive (PWA) pour apprendre l'arabe à partir de zéro, dans le but de lire
le Coran. L'interface est en français. Tout fonctionne dans le navigateur, sans serveur ni
compte, y compris hors ligne.

**Contenu actuel**

- **Comprendre (v12)** (`#/comprendre`, dans la barre du bas) : le **sens**, et non plus
  seulement la lecture. Les 145 mots les plus utiles pour couvrir environ 62 % du texte du
  Coran, du plus fréquent au moins fréquent ; 21 morceaux collés aux mots (« et », « pour »,
  « ton », « nous »…) ; 8 sourates mot à mot (1, 103, 108, 109, 110, 112, 113, 114), avec un
  exercice de compréhension. Un pourcentage indique la part des mots du Coran déjà compris.
- **Alphabet (v1)** : les 28 lettres, avec leurs 4 formes, leur translittération et leur
  prononciation approchée. Trois modes : Découverte, Reconnaissance et Association.
- **Harakāt (v2)** : 11 signes (voyelles brèves, sukūn, shadda, tanwīn, voyelles longues).
  Deux modes : Découverte et Reconnaissance.
- **Lecture (v2)** : 92 mots vocalisés en trois niveaux (57 ajoutés en v11). Deux modes : Lecture guidée lettre par
  lettre et Dictée visuelle. Lecture mot par mot des versets 1 à 6 d'al-Fātiḥa (texte en
  cours de validation).
- **Grammaire (v3)** : 9 règles utiles à la lecture du Coran (article et lettres solaires /
  lunaires, tanwīn, pause, hamza, tā' marbūṭa, genre, nombre, pronoms), 38 noms et 8 pronoms
  annotés. Quatre modes : Explication, Application, Identification, Lecture en pause.
- **Parcours (v4)** : l'accueil montre les étapes dans l'ordre (lettres, harakāt, mots, règles
  de lecture, grammaire, mots du Coran, puis versets « bientôt disponible »), leur état et leur pourcentage,
  un pourcentage global et un bouton « Continuer » qui ouvre l'exercice le plus utile. Un test
  de positionnement de 12 questions au plus permet de valider les étapes déjà connues.
- Une progression par répétition espacée, séparée pour chaque module et enregistrée dans le
  navigateur.
- **Sauvegarde (v5)** : export de la progression dans un fichier JSON et import, depuis
  les réglages (`#/sauvegarde`).
- **Pratique (v5)** : lecture libre des versets (marqués comme lus), « Revoir les erreurs »
  depuis « Pratiquer » (lettres, signes et mots ratés, en priorité), notes personnelles sur les
  lettres et les mots, sauvegardées avec la progression.
- **Écouter et répéter (v7)** (`#/lecture/ecouter`) : un verset en graphie ʿUthmānī lu pas à
  pas, le mot en cours en surbrillance ; un mot touché est lu seul ; répétition en boucle d'un
  mot ou d'un passage court, avec un compteur remis à zéro à la demande ; vitesse 0,5× à 1×
  appliquée aux mots et aux versets ; enregistrement de sa propre lecture au micro, gardé sur
  l'appareil, à réécouter à côté du récitateur, et à supprimer. Sans audio de récitateur
  (cas actuel), la surbrillance avance seule au rythme choisi.
- **Iʿrāb (v7)** : fonction et désinence sous certains mots des exemples de grammaire ; exercice
  d'accord (choisir la désinence d'un nom selon sa fonction) ; exercice des modes du verbe
  (indicatif, subjonctif, jussif) sur des versets, ouvert après l'import des versets.
- **Révision et suivi (v8)** : carnet de révision (`#/carnet`) des mots et versets à relire,
  avec la date de dernière lecture et la répétition espacée ; « Bien lu » / « À revoir » après
  la lecture d'un verset ; notes de prononciation qui font revenir les mots concernés en
  premier ; statistiques par semaine (`#/statistiques`) ; mode mémorisation (un mot masqué
  de plus à chaque tour).
- **Confort (v8)** : réglages (`#/reglages`, dans la barre du bas) du thème (comme l'appareil,
  clair, sombre) et de la taille du texte arabe (85 % à 175 %) ; raccourcis clavier sur
  ordinateur : Espace (lecture ou pause), ← → (verset précédent ou suivant), R (répétition).
- **Parcours et leçons courtes (v10)** : l'accueil est une carte verticale des étapes
  (acquise, en cours, à faire, verrouillée, avec ce qu'il faut faire pour ouvrir une étape) ;
  « Continuer » lance une leçon de 5 à 8 éléments, nouveautés et révisions mêlées, avec la
  correction juste après chaque réponse ; l'écran de fin liste les éléments acquis, en cours
  et ratés, et propose de réviser les ratés ; une série de jours d'affilée (une leçon terminée
  par jour), sans points ni classement. Les autres modes sont dans « Pratiquer »
  (`#/pratiquer`) ; la barre du bas a trois entrées : Parcours, Pratiquer, Réglages (v12 : et Comprendre).
- **Maîtrise des mots (v9)** : chaque mot est « Pas encore vu », « En cours » ou « Maîtrisé »,
  calculé sur l'historique des réponses (3 bonnes réponses sans erreur, sur au moins 2 jours
  différents) ; « Je le connais » / « Je ne le connais pas encore » pour le déclarer soi-même.
  Visible dans la lecture guidée (après chaque mot et sur l'écran de résultat, avec un
  récapitulatif), dans « Écouter et répéter » (un trait sous chaque mot) et sur la page Lecture.
- **Écoute (v5)** : vitesse 0,5×, 0,75× ou 1× (retenue), lecture en boucle des versets, bouton
  lecture / arrêt. Voir [docs/audio.md](docs/audio.md).
- **Bases des lettres (v6)** : un exemple pour chaque lettre ; la hamza et ses 5 formes
  (ء أ إ ؤ ئ) ; les lettres solaires et lunaires (leçon, classement d'un mot, ajout de ال
  et prononciation) ; les 8 paires de sons proches (repère d'articulation, paire minimale,
  exercice à l'oreille quand l'audio existe, sinon par la lecture).
- **Bases des voyelles (v6)** : les voyelles brèves sur chaque lettre, les voyelles longues
  (comme lettres et comme signes), brève ou longue, sukūn, shadda, tanwīn. Trois exercices :
  identifier et lire une voyelle, dictée des voyelles, erreurs fréquentes.
- **Texte coranique (v5)** : versets en graphie ʿUthmānī, graphie simplifiée repliée dessous ;
  iʿrāb sous certains mots d'al-Fātiḥa ; mention « non vérifié » sur le contenu pas encore
  relu.

> ⚠️ Le contenu pédagogique doit être validé par un enseignant avant publication :
> voir [docs/decisions-pedagogiques.md](docs/decisions-pedagogiques.md).

## Démarrer

Prérequis : Node.js 20 ou plus récent.

```bash
npm install
npm run dev        # serveur de développement : http://localhost:5173
```

| Commande                                             | Rôle                                                                                   |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `npm run dev`                                        | serveur de développement avec rechargement automatique                                 |
| `npm run dev:https`                                  | même serveur, en HTTPS sur le réseau local (micro sur téléphone, voir plus bas)        |
| `npm test`                                           | tests unitaires (Vitest)                                                               |
| `npm run test:watch`                                 | tests relancés à chaque modification                                                   |
| `npm run lint`                                       | vérification du code (ESLint)                                                          |
| `npm run format`                                     | mise en forme du code (Prettier)                                                       |
| `npm run build`                                      | compilation dans `dist/`                                                               |
| `npm run preview`                                    | aperçu de la version compilée, avec le service worker                                  |
| `npm run icons`                                      | régénère les icônes à partir de `public/icon.svg`                                      |
| `npm run check:content`                              | vérifie licences et textes coraniques à valider (`-- --strict` : échoue s'il en reste) |
| `npm run check:offline`                              | compile, puis vérifie que tout ce qu'il faut est mis en cache pour le hors-ligne       |
| `npm run import:verses -- <simple> <uthmani> <date>` | importe depuis Tanzil les versets listés dans `src/data/verses.json` (voir ci-dessous) |
| `npm run import:uthmani -- <fichier> <AAAA-MM-JJ>`   | ajoute le texte ʿUthmānī de Tanzil aux versets (voir ci-dessous)                       |

Le service worker n'est actif qu'avec la version compilée (`npm run build` puis
`npm run preview`). C'est avec elle qu'il faut tester le mode hors ligne.

## Tester sur un téléphone (micro)

Le navigateur n'autorise le micro qu'en HTTPS, ou sur `localhost`. Pour essayer
l'enregistrement sur un téléphone relié au même réseau Wi-Fi que l'ordinateur :

1. `npm run dev:https` : le serveur affiche une adresse « Network » (`https://192.168…:5173`).
2. L'ouvrir sur le téléphone. Le certificat est auto-signé : accepter l'avertissement
   (« Paramètres avancés » → « Continuer »). Il ne sert qu'à ce test, sur votre réseau.
3. Lecture → Écouter et répéter → « ● Enregistrer », autoriser le micro, lire, « ■ Arrêter »,
   réécouter, puis « Supprimer l'enregistrement ».

Sur ordinateur, `npm run dev` (http://localhost:5173) suffit.

## Importer des versets (modes du verbe)

L'exercice des modes du verbe utilise 8 versets (liste dans `src/data/verses.json`) dont le
texte n'est jamais saisi à la main :

1. Sur [tanzil.net/download](https://tanzil.net/download/), télécharger au format « Text (with
   aya numbers) » :
   - le texte « Simple », **sans** signes de pause, **avec** tatwīl sous l'alif suscrit ;
   - le texte « Uthmani », **avec** signes de pause, sajda et rubʿ, **avec** tatwīl.
2. `npm run import:verses -- quran-simple.txt quran-uthmani.txt AAAA-MM-JJ` (date du
   téléchargement). Le script refuse un mauvais fichier et n'écrit rien en cas d'erreur.
3. Il contrôle ensuite chaque verbe de l'exercice sur le texte importé, et signale ceux à
   corriger. Lancer `npm test`.

## Mode hors ligne

Après une première visite, l'application s'ouvre sans réseau : le service worker
(`src/sw.js`, Workbox) met en cache, dès son installation, la page, le JavaScript (qui contient
tout le contenu JSON), le CSS, la police Amiri (`.woff2`), le manifeste et les icônes.

- **Mise à jour** : chaque fichier mis en cache porte une empreinte de version. À chaque
  nouvelle compilation, le nouveau service worker remplace l'ancien sans attendre
  (`skipWaiting`, `clientsClaim`), ne retélécharge que les fichiers modifiés et supprime les
  anciennes entrées (`cleanupOutdatedCaches`).
- **Audio** : les fichiers placés dans `public/audio/` seront mis en cache automatiquement. Les
  audios provisoires d'`audio-local/` ne le sont jamais (voir `docs/audio.md`).

**Vérification automatique** : `npm run check:offline` compile l'application puis compare
`dist/` à la liste de mise en cache de `dist/sw.js`. La commande échoue si un fichier
nécessaire manque (page, JS, CSS, police arabe, manifeste) ou si la liste cite un fichier
inexistant. Il faut Node.js 20.12 ou plus récent. La logique est testée dans
`tools/offlineCheck.test.js`.

**Vérification manuelle** (Chrome ou Edge ; Firefox : outils de développement, onglet
Réseau, « Hors connexion ») :

1. `npm run build`, puis `npm run preview` ; ouvrir http://localhost:4173.
2. Outils de développement (F12), onglet **Application** → **Service workers** : `sw.js` est
   « activated and is running ». Dans **Cache storage**, `workbox-precache-v2-…` contient
   14 fichiers (dont `index.html` et les deux polices `amiri-arabic-…woff2`).
3. Cocher **Offline** (onglet Application → Service workers, ou onglet Réseau), ou arrêter
   `npm run preview`.
4. Recharger la page : l'application s'affiche, avec le texte arabe dans la police Amiri.
5. Naviguer : Lecture → Lecture libre, Grammaire… Tous les écrans s'ouvrent. Les boutons
   « Écouter » restent désactivés, puisqu'aucun fichier audio n'est fourni.
6. Décocher **Offline** (ou relancer `npm run preview`).

Vérifié le 2026-11-10 avec Chromium 1254 en mode headless : service worker installé,
14 fichiers en cache, serveur arrêté, rechargement et navigation hors ligne réussis. Le
navigateur intégré à l'application Claude n'accepte pas les service workers : il ne convient
pas pour ce test.

## Architecture

```
src/
├── data/                  contenu pédagogique (aucun code), chacun avec son test de validation
│   ├── alphabet.json        les 28 lettres
│   ├── harakat.json         les 11 signes, avec leur modèle d'application à une lettre
│   ├── words.json           les mots, découpés lettre par lettre (segments)
│   ├── fatiha.json          al-Fātiḥa 1 à 6 (texte Tanzil inchangé + aides à la lecture)
│   ├── grammar/             règles (avec exemples), noms et pronoms annotés (v3)
│   ├── hamza.json           les 5 formes de la hamza (v6)
│   ├── sunMoon.json         lettres solaires et lunaires : règle et un exemple par lettre (v6)
│   ├── soundPairs.json      les 8 paires de sons proches (v6)
│   ├── vowelLessons.json    voyelles longues, brève / longue, signes d'appui (v6)
│   ├── comprehension/       v12 : lexicon.json (mots fréquents et leur sens), affixes.json
│   │                        (morceaux collés), surahs.json (8 sourates mot à mot)
│   └── parcours.json        étapes du parcours : prérequis, seuil, durée, contenu (v4)
├── core/                  logique pure, sans DOM, entièrement testée
│   ├── spacedRepetition.js  niveaux, échéances, tirage pondéré, séries révisions + nouveautés
│   ├── progress.js          progression par collection (lettres, harakāt, mots), % de maîtrise
│   ├── migrations.js        migrations explicites du format enregistré (v1 → v2…)
│   ├── storage.js           lecture/écriture dans localStorage, migration, sauvegardes
│   ├── backup.js            export et import de la progression dans un fichier JSON (v5)
│   ├── mistakes.js          liste des éléments à revoir (v5)
│   ├── unlocks.js           règles de déblocage des exercices de la v2
│   ├── pathway.js           parcours : état des étapes, pourcentages, acquisitions (v4)
│   ├── nextActivity.js      exercice ouvert par le bouton « Continuer » (v4)
│   ├── placement.js         test de positionnement (v4)
│   ├── quiz.js              questions et distracteurs (alphabet)
│   ├── harakat.js           application d'un signe à une lettre, questions sur les signes
│   ├── reading.js           lecture guidée, variantes de lecture, dictée
│   ├── grammar/             moteur de règles : article, tanwīn, pause, hamza, questions ;
│   │                        v7 : accord.js (désinence selon la fonction), verbMoods.js
│   ├── basics/              v6 : solaires / lunaires, sons proches, voyelles, vocalisation,
│   │                        lettres incomplètes (letterAudit.js)
│   ├── contentAudit.js      audit des licences et des textes coraniques à valider
│   ├── verification.js      mention « non vérifié » des entrées pas encore validées (v5)
│   ├── quranText.js         lecture d'un fichier Tanzil, découpage d'un verset en mots (v5)
│   ├── irab.js              iʿrāb : désinences, validation, analyses à valider (v5)
│   ├── playback.js          écoute : vitesse retenue, boucle, lecteur unique (v5)
│   ├── preferences.js       thème et taille du texte arabe (v8)
│   ├── shortcuts.js         raccourcis clavier des écrans de lecture (v8)
│   ├── storageQuota.js      place occupée, alerte « stockage presque plein » (v8)
│   ├── activity.js          journal d'activité et statistiques par semaine (v8)
│   ├── notebook.js          carnet de révision, mots prioritaires (notes) (v8)
│   ├── memorize.js          mode mémorisation : mots masqués tour après tour (v8)
│   ├── wordMastery.js       maîtrise d'un mot : critères calculés sur l'historique (v9)
│   ├── lesson.js            leçon courte : étape, 5 à 8 éléments, ratés, bilan (v10)
│   ├── lessonQuestions.js   une question et sa correction par élément (v10)
│   ├── streak.js            série de jours d'affilée, lue dans le journal (v10)
│   ├── pathwayMap.js        carte du parcours : verrous expliqués, action par étape (v10)
│   ├── practice.js          écran Pratiquer : modes secondaires et déblocages (v10)
│   ├── comprehension.js     sens des mots et des versets : pourcentage, questions (v12)
│   ├── verseImport.js       import de versets choisis depuis Tanzil (v7)
│   ├── readAlong.js         lecture pas à pas : surbrillance, mot seul, boucle, compteur (v7)
│   ├── recordings.js        enregistrements personnels : IndexedDB, format, erreurs (v7)
│   ├── review.js            « revoir les erreurs » : série prioritaire et questions (v5)
│   ├── freeReading.js       lecture libre : versets marqués comme lus (v5)
│   ├── notes.js             notes personnelles sur les lettres et les mots (v5)
│   └── random.js            mélange et tirage pondéré (générateur injectable)
├── content/               accès au contenu pour les vues (alphabet, harakat, words, fatiha, parcours)
├── views/                 un fichier par écran ; harakat/, reading/ (v2), grammar/ (v3) et
│                          basics/ (v6, avec la série d'exercices commune session.js)
├── components/            éléments réutilisables (DOM, audio, question à choix, indicateur,
│                          enregistreur recorder.js en v7…)
├── styles/main.css        styles « mobile first », variables de couleurs, thème sombre
├── store.js               progression courante + sauvegarde automatique
├── router.js              routeur par hash (#/decouverte/ba, #/lecture/guidee…)
├── sw.js                  service worker (mise en cache hors ligne)
└── main.js                point d'entrée, routes et navigation
tools/                     plugin Vite servant l'audio provisoire en développement seulement
scripts/check-content.mjs  vérification du contenu avant publication
scripts/import-uthmani.mjs import du texte ʿUthmānī depuis un fichier Tanzil (v5)
docs/                      décisions pédagogiques, fichiers audio
public/                    icônes, futurs fichiers audio
```

**Principes**

- Le contenu (JSON) est séparé de la logique (`core/`, sans DOM et testée) et de
  l'affichage (`views/`).
- Les fonctions de `core/` sont pures : elles renvoient un nouvel objet sans modifier celui
  qu'on leur passe. Le hasard et l'heure sont passés en paramètres, ce qui rend les tests
  reproductibles.
- Le texte est toujours inséré comme texte, jamais comme HTML (`components/dom.js`).
- Le texte arabe est toujours marqué `lang="ar" dir="rtl"`. Le reste de l'interface est en
  français, de gauche à droite.
- Code et commentaires en français, noms de variables en anglais.

## Ajouter ou modifier du contenu

- **Lettres complètes (v6)** : chaque lettre doit avoir ses 4 formes, son nom en arabe et en
  français, sa prononciation et un exemple (`example`). Le test de `alphabet.json` et
  `npm run check:content` signalent toute lettre à laquelle il manque un de ces éléments.
- **Lettres, signes, mots** : modifier le fichier JSON de `src/data/`, puis lancer `npm test`.
  Chaque fichier a son test de validation. Pour les mots, le test vérifie par exemple que les
  segments reconstituent exactement le mot, et leurs sons la translittération.
- **Contenu de la v3** : chaque entrée porte `source`, `licence` (`status` : « à valider » /
  « validée ») et `validation` (« à valider » / « validé »). Lancer `npm run check:content`
  pour voir ce qui reste à valider avant publication.
- **Vérification (v5)** : toute entrée dont `validation.status` ne vaut pas « validé » (ou qui
  n'a pas de champ `validation`) affiche une petite mention « non vérifié » : fiches des
  lettres et des harakāt, mots en lecture guidée et en dictée, versets d'al-Fātiḥa, règles et
  exemples de grammaire. Pour retirer la mention, compléter le champ sans rien changer
  d'autre : `"validation": { "status": "validé", "reviewedBy": "Nom", "date": "AAAA-MM-JJ" }`.
- **Texte arabe** : il est enregistré en Unicode normalisé (NFC), ce qui fixe l'ordre des
  signes (par exemple la voyelle avant la shadda). Les tests le vérifient.
  **Exception : le texte coranique** (`text` et `textUthmani` des versets, exemples tirés de
  versets) est copié tel quel depuis Tanzil, sans normalisation. Pour le texte ʿUthmānī, la
  normalisation NFC modifierait 5 782 versets sur 6 236.
- **Minutage des mots (v7)** : pour activer la surbrillance synchronisée avec un récitateur,
  placer l'audio du verset (`audio`) et renseigner, pour chaque mot de `fatiha.json`,
  `"timing": { "start": 0.0, "end": 0.8 }` (en secondes dans l'audio du verset), ainsi que
  la provenance du minutage (`wordTimings` en tête du fichier). Tant qu'un seul mot n'a pas de
  minutage, l'écran reste en mode pas à pas. Les chemins `words[].audio` sont réservés à
  d'éventuels fichiers mot par mot.
- **Vérification (`verifie`)** : le champ `validation` (`status`, `reviewedBy`, `date`) joue ce
  rôle sur toutes les entrées, coraniques comprises ; aucun champ en double n'est ajouté.
- **Iʿrāb (v5)** : sur un mot de `fatiha.json` (`words[]`), ajouter
  `"irab": { "fonction": "…", "desinence": "damma", "statut": "a_valider" }` (et une `note`
  facultative). Valeurs de `desinence` : voir `DESINENCES` dans `src/core/irab.js`. L'analyse
  s'affiche dans un encart replié sous le mot ; passer `statut` à « valide » après relecture.
- **Texte ʿUthmānī (v5)** : les versets s'affichent en graphie ʿUthmānī (`textUthmani`), avec
  la graphie simplifiée (`text`) repliée en dessous. Le texte n'est jamais saisi à la main :
  1. télécharger sur [tanzil.net/download](https://tanzil.net/download/) le texte « Uthmani »,
     format « Text (with aya numbers) », avec signes de pause, sajda, rubʿ et tatwīl ;
  2. lancer `npm run import:uthmani -- chemin/quran-uthmani.txt AAAA-MM-JJ` (date du
     téléchargement). Le script ajoute `textUthmani` et son empreinte à chaque verset de
     `fatiha.json` et à chaque exemple « verse » de `rules.json`, sans rien changer d'autre ;
  3. ajouter les empreintes des nouveaux versets dans `src/data/uthmani.test.js`, calculées
     sur le fichier source (et non sur le JSON), puis lancer `npm test`.
- **Audio** : voir [docs/audio.md](docs/audio.md).
- **Parcours** : modifier `src/data/parcours.json` (ordre, prérequis, seuil, durée, objectif,
  `disponible`), puis lancer `npm test` : le test vérifie les identifiants, les prérequis
  (toujours placés avant l'étape, donc sans cycle) et que chaque contenu cité existe.
- **Nouveau module** :
  1. ajouter un fichier JSON dans `src/data/` et son accès dans `src/content/` ;
  2. ajouter ses écrans dans `src/views/` ;
  3. déclarer ses routes dans `src/main.js`.
     Pour suivre sa progression, ajouter une collection dans `COLLECTIONS` (`core/progress.js`)
     et une migration (voir ci-dessous).

## Données enregistrées

**Stockage presque plein (v8)** : à partir de 80 % (limite comptée : 5 millions de caractères),
un bandeau propose d'exporter la progression. L'écran Sauvegarde montre la place occupée et
permet de supprimer les copies de sécurité (`…:backup-vN`, `…:backup-avant-import`).

**Enregistrements personnels (v7)** : ils sont rangés à part, dans la base IndexedDB
`apprendre-arabe-enregistrements` du navigateur (un enregistrement par verset, remplacé à
chaque nouvel essai). Ils ne quittent jamais l'appareil et ne font pas partie de l'export JSON
de la progression. Effacer les données du site dans le navigateur les supprime.

La progression est stockée dans le `localStorage` du navigateur, sous la clé
`apprendre-arabe:progress`. Rien n'est envoyé sur Internet.

```json
{
  "version": 11,
  "letters": { "ba": { "level": 1, "dueAt": 0, "correct": 5, "wrong": 1, "lastReviewedAt": 0 } },
  "harakat": {},
  "words": {},
  "grammar": {},
  "sunMoon": { "shin": { "level": 2, "dueAt": 0, "correct": 2, "wrong": 0, "lastReviewedAt": 0 } },
  "soundPairs": {},
  "irab": {},
  "verses": { "1-2": { "level": 2, "dueAt": 0, "correct": 2, "wrong": 0, "lastReviewedAt": 0 } },
  "pathway": {
    "acquired": { "lettres": 1794222779633 },
    "placement": { "status": "done", "at": 1794222809772, "validated": ["lettres"] }
  },
  "mistakes": { "letters:ba": { "since": 1794222779633, "streak": 0 } },
  "notes": { "letters:ba": { "text": "Je confonds avec tā'.", "updatedAt": 1794222779633 } },
  "versesRead": { "1-1": 1794222779633 },
  "preferences": { "playbackRate": 1, "theme": "dark", "arabicScale": 1.3 },
  "activity": {
    "2026-11-13": { "words": 12, "verses": ["1-2"], "listeningMs": 95000, "lessons": 1 }
  },
  "wordHistory": {
    "words:min": [
      { "at": 1794222779633, "ok": true },
      { "at": 1794309179633, "ok": false }
    ],
    "quran:1-4:2": [{ "at": 1794309179633, "self": "known" }]
  }
}
```

v11 (module Comprendre) : `meaning`, suivi par répétition espacée sous des clés `mot:<id>`,
`morceau:<id>` et `verset:<sourate>-<verset>`. Elle part vide.

v10 : chaque jour du journal `activity` compte aussi les leçons terminées (`lessons`), pour la
série de jours d'affilée. Aucun autre champ ne change.

v9 : `wordHistory` (historique des réponses et auto-évaluations par mot, pour l'état de
maîtrise) : sous une clé `words:<id>` (mot du vocabulaire) ou `quran:<verset>:<position>`
(mot d'un verset sans équivalent dans le vocabulaire), une liste de `{ "at", "ok" }` (réponse)
ou `{ "at", "self": "known" | "unknown" }` (auto-évaluation), les 50 plus récents.

v8 : `preferences.theme` (« system », « light », « dark ») et `preferences.arabicScale`
(taille du texte arabe), facultatifs.

v8 : `verses` (versets du carnet de révision, en répétition espacée) et `activity` (pour
chaque jour : mots lus, versets travaillés, temps d'écoute, en ms).

v7 : `irab` (accord selon la fonction, modes du verbe), suivi par répétition espacée et dans
« Revoir les erreurs ».

v6 : `sunMoon` (classement solaire / lunaire, une entrée par lettre) et `soundPairs` (une
entrée par paire de sons proches), suivis par répétition espacée et dans « Revoir les
erreurs ».

v5 : `mistakes` (éléments à revoir, sous des clés « collection:identifiant »), `notes` (notes
personnelles), `versesRead` (versets marqués comme lus) et `preferences` (vitesse de lecture).

`pathway` (v4) ne contient que ce qui ne peut pas être recalculé : la date à laquelle chaque
étape a atteint son seuil (elle reste ensuite acquise) et le résultat du test de
positionnement. L'état des étapes est toujours recalculé à partir des autres collections.

**Changer de format**

1. Incrémenter `PROGRESS_VERSION` (`core/progress.js`).
2. Ajouter la migration dans `core/migrations.js`.
3. La tester avec un exemple réel de l'ancien format (`migrations.test.js`).

**Au chargement**

- Les anciennes données sont migrées automatiquement.
- Une copie brute est d'abord conservée sous `apprendre-arabe:progress:backup-vN` (N = ancienne
  version).
- Les migrations v1 → v2 → v3 → v4 → v5 → v6 → v7 → v8 → v9 → v10 → v11 sont testées, dont une sur une copie réelle du
  localStorage v2 (`src/test-utils/fixtures/localStorage-v2.json`) et sur des sauvegardes v3 et
  v4 construites à partir du format du code (`localStorage-v3.json`, `localStorage-v4.json`),
  et sur des sauvegardes v5 à v9 (`localStorage-v5.json` … `localStorage-v9.json`,
  obtenues en migrant celle de la version précédente).
- Une copie réelle d'un navigateur en v4 peut être ajoutée sous
  `src/test-utils/fixtures/localStorage-v4-reel.json` (même forme que les autres fixtures) :
  le test correspondant de `migrations.v5.test.js` est sauté tant qu'elle n'existe pas.
- Des données illisibles ou d'une version inconnue sont aussi copiées (sous
  `…:backup-unreadable`) avant d'être remplacées, avec un avertissement dans la console.

**Exporter et importer**

- v8 : le fichier porte `"formatVersion": 2` et la liste de ce qu'il contient (`contents`) :
  progression, éléments à revoir, notes, carnet de révision, journal d'activité, préférences
  (v9 : et l'historique des réponses par mot, sans changer de format de fichier).
  Les enregistrements audio n'y sont pas. Les fichiers plus anciens (sans `formatVersion`)
  sont toujours acceptés. Une progression abîmée est refusée avec le nom de la partie en cause.

- L'écran « Sauvegarde » (`#/sauvegarde`, dans Réglages → Ma progression) télécharge
  `progression-AAAA-MM-JJ.json` : un en-tête (`format`, `exportedAt`) et la progression.
- À l'import, le fichier est vérifié puis migré s'il vient d'une ancienne version. Une
  progression seule, copiée du localStorage, est aussi acceptée. L'écran montre ce que
  contient le fichier et demande confirmation avant de remplacer quoi que ce soit.
- Avant de remplacer la progression, une copie est gardée sous
  `apprendre-arabe:progress:backup-avant-import` (remplacée à chaque import). Un fichier refusé
  (illisible, d'une autre application, d'une version plus récente, abîmé) ne change rien.

**Tester la migration dans le navigateur**

1. Lancer `npm run dev` et ouvrir l'application.
2. Dans la console du navigateur, remettre une ancienne sauvegarde, par exemple la v3 de test :

   ```js
   const fx = await fetch('/src/test-utils/fixtures/localStorage-v3.json').then((r) => r.json());
   localStorage.setItem('apprendre-arabe:progress', fx.localStorage['apprendre-arabe:progress']);
   location.reload();
   ```

3. Vérifier que `localStorage.getItem('apprendre-arabe:progress')` est en `"version":8`, que la
   copie `apprendre-arabe:progress:backup-v3` existe, et que l'accueil affiche « Les lettres »
   acquise et « Les harakāt » en cours.

## Crédits

- Texte coranique : [Tanzil Project](https://tanzil.net), textes « Uthmani » et « Simple »
  version 1.1, sous licence Creative Commons Attribution 3.0, reproduits sans modification. Les
  notices de droits complètes figurent dans `src/data/fatiha.json` (champs `source.notice` et
  `sourceUthmani.notice`). Consultez
  [tanzil.net/updates](https://tanzil.net/updates/) pour suivre les corrections du texte.
- Police [Amiri](https://github.com/aliftype/amiri) (licence SIL Open Font License),
  embarquée via `@fontsource/amiri`.
