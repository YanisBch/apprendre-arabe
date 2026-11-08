# Apprendre l'arabe

Application web progressive (PWA) pour apprendre l'arabe à partir de zéro, dans le but de lire
le Coran. L'interface est en français. Tout fonctionne dans le navigateur, sans serveur ni
compte, y compris hors ligne.

**Étape actuelle : l'alphabet.**

- Les 28 lettres, avec leurs 4 formes, leur translittération et leur prononciation approchée.
- Trois modes d'exercice : Découverte, Reconnaissance et Association.
- Une progression par répétition espacée, enregistrée dans le navigateur.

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
├── data/alphabet.json     contenu pédagogique (aucun code)
├── core/                  logique pure, sans DOM, entièrement testée
│   ├── spacedRepetition.js  niveaux, échéances, tirage pondéré des lettres
│   ├── progress.js          progression, % de maîtrise, déblocage des exercices
│   ├── quiz.js              questions et distracteurs
│   ├── storage.js           lecture/écriture dans localStorage (format versionné)
│   └── random.js            mélange et tirage pondéré (générateur injectable)
├── views/                 un fichier par écran (tableau de bord, découverte, exercices)
├── components/            éléments réutilisables (création du DOM, bouton audio)
├── styles/main.css        styles « mobile first », variables de couleurs, thème sombre
├── alphabet.js            accès au contenu pour les vues
├── store.js               progression courante + sauvegarde automatique
├── router.js              routeur par hash (#/decouverte/ba)
├── sw.js                  service worker (mise en cache hors ligne)
└── main.js                point d'entrée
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

- **Lettres** : modifier `src/data/alphabet.json`, puis lancer `npm test`. Le test
  `alphabet.test.js` vérifie la structure : 28 lettres, champs obligatoires, formes cohérentes.
- **Audio** : voir [docs/audio.md](docs/audio.md).
- **Nouveau module** (voyelles, mots, sourates…) :
  1. ajouter un fichier JSON dans `src/data/` ;
  2. ajouter un écran dans `src/views/` ;
  3. déclarer sa route dans `src/main.js`.
     La logique de `core/` est générique : elle travaille sur des identifiants et peut servir à
     d'autres éléments que les lettres.

## Données enregistrées

La progression est stockée dans le `localStorage` du navigateur, sous la clé
`apprendre-arabe:progress`. Rien n'est envoyé sur Internet. Le format porte un numéro de
version (`version: 1`) : en cas de changement de format, ajouter une migration dans
`src/core/storage.js`.

## Crédits

- Police [Amiri](https://github.com/aliftype/amiri) (licence SIL Open Font License),
  embarquée via `@fontsource/amiri`.
