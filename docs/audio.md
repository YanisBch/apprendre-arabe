# Fichiers audio

Aucun fichier audio n'est fourni pour l'instant. L'application fonctionne sans eux :
le bouton « Écouter » de la fiche d'une lettre reste désactivé (« Audio bientôt disponible »)
tant que le fichier correspondant n'existe pas, puis s'active tout seul dès qu'il est ajouté.

## Où placer les fichiers

Dans le dossier `public/audio/alphabet/`, avec exactement les noms ci-dessous. Ces chemins
sont déclarés dans le champ `audio` de chaque lettre, dans `src/data/alphabet.json`.

| N°  | Lettre | Nom  | Fichier attendu                      |
| --- | ------ | ---- | ------------------------------------ |
| 1   | ا      | alif | `public/audio/alphabet/01-alif.mp3`  |
| 2   | ب      | bā'  | `public/audio/alphabet/02-ba.mp3`    |
| 3   | ت      | tā'  | `public/audio/alphabet/03-ta.mp3`    |
| 4   | ث      | ṯā'  | `public/audio/alphabet/04-tha.mp3`   |
| 5   | ج      | ǧīm  | `public/audio/alphabet/05-jim.mp3`   |
| 6   | ح      | ḥā'  | `public/audio/alphabet/06-hha.mp3`   |
| 7   | خ      | ḫā'  | `public/audio/alphabet/07-kha.mp3`   |
| 8   | د      | dāl  | `public/audio/alphabet/08-dal.mp3`   |
| 9   | ذ      | ḏāl  | `public/audio/alphabet/09-dhal.mp3`  |
| 10  | ر      | rā'  | `public/audio/alphabet/10-ra.mp3`    |
| 11  | ز      | zāy  | `public/audio/alphabet/11-zay.mp3`   |
| 12  | س      | sīn  | `public/audio/alphabet/12-sin.mp3`   |
| 13  | ش      | šīn  | `public/audio/alphabet/13-shin.mp3`  |
| 14  | ص      | ṣād  | `public/audio/alphabet/14-sad.mp3`   |
| 15  | ض      | ḍād  | `public/audio/alphabet/15-dad.mp3`   |
| 16  | ط      | ṭā'  | `public/audio/alphabet/16-tta.mp3`   |
| 17  | ظ      | ẓā'  | `public/audio/alphabet/17-zza.mp3`   |
| 18  | ع      | ʿayn | `public/audio/alphabet/18-ayn.mp3`   |
| 19  | غ      | ġayn | `public/audio/alphabet/19-ghayn.mp3` |
| 20  | ف      | fā'  | `public/audio/alphabet/20-fa.mp3`    |
| 21  | ق      | qāf  | `public/audio/alphabet/21-qaf.mp3`   |
| 22  | ك      | kāf  | `public/audio/alphabet/22-kaf.mp3`   |
| 23  | ل      | lām  | `public/audio/alphabet/23-lam.mp3`   |
| 24  | م      | mīm  | `public/audio/alphabet/24-mim.mp3`   |
| 25  | ن      | nūn  | `public/audio/alphabet/25-nun.mp3`   |
| 26  | ه      | hā'  | `public/audio/alphabet/26-ha.mp3`    |
| 27  | و      | wāw  | `public/audio/alphabet/27-waw.mp3`   |
| 28  | ي      | yā'  | `public/audio/alphabet/28-ya.mp3`    |

## Recommandations

- **Format** : MP3, mono, 64 à 96 kbit/s ; quelques secondes au plus. Les fichiers sont mis
  en cache par le service worker pour le mode hors ligne : plus ils sont légers, mieux c'est.
- **Contenu** (à valider avec l'enseignant) : par exemple le nom de la lettre (« bā' »), puis
  le son de la lettre suivi de la voyelle a (« ba »). Le même choix doit s'appliquer aux 28 fichiers.
- **Voix** : un récitant ou un enseignant qualifié. La prononciation des lettres de gorge et
  des emphatiques (ح ع ق ص ض ط ظ) est justement ce que l'audio doit apporter, puisque le texte
  français ne peut que l'approcher.
- **Droits** : vérifiez que la licence des enregistrements permet une diffusion gratuite et
  publique, et indiquez la source dans le README.

## Audio provisoire (usage local)

Pour les tests, des enregistrements provenant de nospetitsmusulmans.com (« Imagier audio de
l'alphabet arabe ») ont été convertis en MP3 dans `public/audio/alphabet/`, sur la machine du
développeur uniquement. Le site indique « Copyright © 2007-2025 » sans licence de
réutilisation : ces fichiers **ne doivent pas être publiés**. La règle
`public/audio/alphabet/*.mp3` du `.gitignore` les tient hors du dépôt. Retirez-la quand des
enregistrements sous licence compatible (ou avec un accord écrit) les remplaceront.

## Changer de format

Pour utiliser un autre format (par exemple `.ogg`), modifiez les chemins dans
`src/data/alphabet.json`, le test correspondant dans `src/data/alphabet.test.js`, et ajoutez
l'extension à `globPatterns` dans `vite.config.js`.
