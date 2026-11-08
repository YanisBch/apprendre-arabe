# Apprendre l'arabe

Application web progressive (PWA) pour apprendre l'arabe à partir de zéro, dans le but de lire
le Coran. L'interface est en français. Tout fonctionne dans le navigateur, sans serveur ni
compte, y compris hors ligne.

**Contenu actuel**

- **Alphabet (v1)** : les 28 lettres, avec leurs 4 formes, leur translittération et leur
  prononciation approchée. Trois modes : Découverte, Reconnaissance et Association.
- **Harakāt (v2)** : 11 signes (voyelles brèves, sukūn, shadda, tanwīn, voyelles longues).
  Deux modes : Découverte et Reconnaissance.
- **Lecture (v2)** : 35 mots vocalisés en deux niveaux. Deux modes : Lecture guidée lettre par
  lettre et Dictée visuelle. Lecture mot par mot des versets 1 à 6 d'al-Fātiḥa (texte en
  cours de validation).
- Une progression par répétition espacée, séparée pour chaque module et enregistrée dans le
  navigateur.

> ⚠️ Le contenu pédagogique doit être validé par un enseignant avant publication :
> voir [docs/decisions-pedagogiques.md](docs/decisions-pedagogiques.md).

## Démarrer

Prérequis : Node.js 20 ou plus récent.

```bash
npm install
npm run dev        # serveur de développement : http://localhost:5173
```

| Commande             | Rôle                                                   |
| -------------------- | ------------------------------------------------------ |
| `npm run dev`        | serveur de développement avec rechargement automatique |
| `npm test`           | tests unitaires (Vitest)                               |
| `npm run test:watch` | tests relancés à chaque modification                   |
| `npm run lint`       | vérification du code (ESLint)                          |
| `npm run format`     | mise en forme du code (Prettier)                       |
| `npm run build`      | compilation dans `dist/`                               |
| `npm run preview`    | aperçu de la version compilée, avec le service worker  |
| `npm run icons`      | régénère les icônes à partir de `public/icon.svg`      |

Le service worker n'est actif qu'avec la version compilée (`npm run build` puis
`npm run preview`). C'est avec elle qu'il faut tester le mode hors ligne.

## Architecture

```
src/
├── data/                  contenu pédagogique (aucun code), chacun avec son test de validation
│   ├── alphabet.json        les 28 lettres
│   ├── harakat.json         les 11 signes, avec leur modèle d'application à une lettre
│   ├── words.json           les mots, découpés lettre par lettre (segments)
│   └── fatiha.json          al-Fātiḥa 1 à 6 (texte Tanzil inchangé + aides à la lecture)
├── core/                  logique pure, sans DOM, entièrement testée
│   ├── spacedRepetition.js  niveaux, échéances, tirage pondéré, séries révisions + nouveautés
│   ├── progress.js          progression par collection (lettres, harakāt, mots), % de maîtrise
│   ├── migrations.js        migrations explicites du format enregistré (v1 → v2…)
│   ├── storage.js           lecture/écriture dans localStorage, migration, sauvegardes
│   ├── unlocks.js           règles de déblocage des exercices de la v2
│   ├── quiz.js              questions et distracteurs (alphabet)
│   ├── harakat.js           application d'un signe à une lettre, questions sur les signes
│   ├── reading.js           lecture guidée, variantes de lecture, dictée
│   └── random.js            mélange et tirage pondéré (générateur injectable)
├── content/               accès au contenu pour les vues (alphabet, harakat, words, fatiha)
├── views/                 un fichier par écran ; harakat/ et reading/ pour la v2
├── components/            éléments réutilisables (DOM, audio, question à choix, indicateur…)
├── styles/main.css        styles « mobile first », variables de couleurs, thème sombre
├── store.js               progression courante + sauvegarde automatique
├── router.js              routeur par hash (#/decouverte/ba, #/lecture/guidee…)
├── sw.js                  service worker (mise en cache hors ligne)
└── main.js                point d'entrée, routes et navigation
tools/                     plugin Vite servant l'audio provisoire en développement seulement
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

- **Lettres, signes, mots** : modifier le fichier JSON de `src/data/`, puis lancer `npm test`.
  Chaque fichier a son test de validation. Pour les mots, le test vérifie par exemple que les
  segments reconstituent exactement le mot, et leurs sons la translittération.
- **Texte arabe** : il est enregistré en Unicode normalisé (NFC), ce qui fixe l'ordre des
  signes (par exemple la voyelle avant la shadda). Les tests le vérifient.
- **Audio** : voir [docs/audio.md](docs/audio.md).
- **Nouveau module** :
  1. ajouter un fichier JSON dans `src/data/` et son accès dans `src/content/` ;
  2. ajouter ses écrans dans `src/views/` ;
  3. déclarer ses routes dans `src/main.js`.
     Pour suivre sa progression, ajouter une collection dans `COLLECTIONS` (`core/progress.js`)
     et une migration (voir ci-dessous).

## Données enregistrées

La progression est stockée dans le `localStorage` du navigateur, sous la clé
`apprendre-arabe:progress`. Rien n'est envoyé sur Internet.

```json
{
  "version": 2,
  "letters": { "ba": { "level": 3, "dueAt": 0, "correct": 5, "wrong": 1, "lastReviewedAt": 0 } },
  "harakat": {},
  "words": {}
}
```

**Changer de format**

1. Incrémenter `PROGRESS_VERSION` (`core/progress.js`).
2. Ajouter la migration dans `core/migrations.js`.
3. La tester avec un exemple réel de l'ancien format (`migrations.test.js`).

**Au chargement**

- Les anciennes données sont migrées automatiquement.
- Une copie brute est d'abord conservée sous `apprendre-arabe:progress:backup-v1`.
- Des données illisibles ou d'une version inconnue sont aussi copiées (sous
  `…:backup-unreadable`) avant d'être remplacées.

## Crédits

- Texte coranique : [Tanzil Project](https://tanzil.net), texte « Simple » version 1.1, sous
  licence Creative Commons Attribution 3.0, reproduit sans modification. La notice de droits
  complète figure dans `src/data/fatiha.json` (champ `source.notice`). Consultez
  [tanzil.net/updates](https://tanzil.net/updates/) pour suivre les corrections du texte.
- Police [Amiri](https://github.com/aliftype/amiri) (licence SIL Open Font License),
  embarquée via `@fontsource/amiri`.
