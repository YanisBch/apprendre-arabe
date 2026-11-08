# Fichiers audio

Aucun fichier audio n'est fourni avec le projet. L'application fonctionne sans eux :
le bouton « Écouter » de la fiche d'une lettre reste désactivé (« Audio bientôt disponible »)
tant que le fichier correspondant n'existe pas, puis s'active tout seul dès qu'il est ajouté.

## Lettres de l'alphabet (v1)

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

## Harakāt (v2)

Dans `public/audio/harakat/`. Contenu suggéré : la syllabe d’exemple (« ba », « bu »…).

| N°  | Exemple | Signe                    | Fichier attendu                        |
| --- | ------- | ------------------------ | -------------------------------------- |
| 1   | بَ      | fatḥa                    | `public/audio/harakat/01-fatha.mp3`    |
| 2   | بُ      | ḍamma                    | `public/audio/harakat/02-damma.mp3`    |
| 3   | بِ      | kasra                    | `public/audio/harakat/03-kasra.mp3`    |
| 4   | بْ      | sukūn                    | `public/audio/harakat/04-sukun.mp3`    |
| 5   | بَّ     | šadda                    | `public/audio/harakat/05-shadda.mp3`   |
| 6   | بًا     | fatḥatān                 | `public/audio/harakat/06-fathatan.mp3` |
| 7   | بٌ      | ḍammatān                 | `public/audio/harakat/07-dammatan.mp3` |
| 8   | بٍ      | kasratān                 | `public/audio/harakat/08-kasratan.mp3` |
| 9   | بَا     | alif de prolongation (ā) | `public/audio/harakat/09-long-a.mp3`   |
| 10  | بُو     | wāw de prolongation (ū)  | `public/audio/harakat/10-long-u.mp3`   |
| 11  | بِي     | yā' de prolongation (ī)  | `public/audio/harakat/11-long-i.mp3`   |

## Mots vocalisés (v2)

Dans `public/audio/mots/`. Contenu suggéré : le mot lu une fois, à vitesse normale, avec sa
terminaison complète (« kitābun »).

| Niveau | Mot       | Translittération | Fichier attendu                  |
| ------ | --------- | ---------------- | -------------------------------- |
| 1      | مِنْ      | min              | `public/audio/mots/min.mp3`      |
| 1      | عَنْ      | ʿan              | `public/audio/mots/an.mp3`       |
| 1      | قُلْ      | qul              | `public/audio/mots/qul.mp3`      |
| 1      | لَمْ      | lam              | `public/audio/mots/lam.mp3`      |
| 1      | هُوَ      | huwa             | `public/audio/mots/huwa.mp3`     |
| 1      | هِيَ      | hiya             | `public/audio/mots/hiya.mp3`     |
| 1      | رَبِّ     | rabbi            | `public/audio/mots/rabbi.mp3`    |
| 1      | كَتَبَ    | kataba           | `public/audio/mots/kataba.mp3`   |
| 1      | خَلَقَ    | ḫalaqa           | `public/audio/mots/khalaqa.mp3`  |
| 1      | ذَهَبَ    | ḏahaba           | `public/audio/mots/dhahaba.mp3`  |
| 1      | قَلَمٌ    | qalamun          | `public/audio/mots/qalam.mp3`    |
| 1      | يَدٌ      | yadun            | `public/audio/mots/yad.mp3`      |
| 1      | بَابٌ     | bābun            | `public/audio/mots/bab.mp3`      |
| 1      | نُورٌ     | nūrun            | `public/audio/mots/nur.mp3`      |
| 1      | دِينٌ     | dīnun            | `public/audio/mots/din.mp3`      |
| 1      | عِلْمٌ    | ʿilmun           | `public/audio/mots/ilm.mp3`      |
| 1      | شَمْسٌ    | šamsun           | `public/audio/mots/shams.mp3`    |
| 1      | مَلِكٌ    | malikun          | `public/audio/mots/malik.mp3`    |
| 2      | كِتَابٌ   | kitābun          | `public/audio/mots/kitab.mp3`    |
| 2      | مَسْجِدٌ  | masǧidun         | `public/audio/mots/masjid.mp3`   |
| 2      | رَسُولٌ   | rasūlun          | `public/audio/mots/rasul.mp3`    |
| 2      | رَحِيمٌ   | raḥīmun          | `public/audio/mots/rahim.mp3`    |
| 2      | كَرِيمٌ   | karīmun          | `public/audio/mots/karim.mp3`    |
| 2      | مُسْلِمٌ  | muslimun         | `public/audio/mots/muslim.mp3`   |
| 2      | مُحَمَّدٌ | muḥammadun       | `public/audio/mots/muhammad.mp3` |
| 2      | شُكْرًا   | šukran           | `public/audio/mots/shukran.mp3`  |
| 2      | سَمِيعٌ   | samīʿun          | `public/audio/mots/sami.mp3`     |
| 2      | بَصِيرٌ   | baṣīrun          | `public/audio/mots/basir.mp3`    |
| 2      | كَبِيرٌ   | kabīrun          | `public/audio/mots/kabir.mp3`    |
| 2      | صَغِيرٌ   | ṣaġīrun          | `public/audio/mots/saghir.mp3`   |
| 2      | جَمِيلٌ   | ǧamīlun          | `public/audio/mots/jamil.mp3`    |
| 2      | عَلِيمٌ   | ʿalīmun          | `public/audio/mots/alim.mp3`     |
| 2      | صِرَاطٌ   | ṣirāṭun          | `public/audio/mots/sirat.mp3`    |
| 2      | يَعْلَمُ  | yaʿlamu          | `public/audio/mots/yalamu.mp3`   |
| 2      | نَعْبُدُ  | naʿbudu          | `public/audio/mots/nabudu.mp3`   |

## Al-Fātiḥa (v2)

Dans `public/audio/fatiha/`, un fichier par verset : `001-001.mp3` à `001-006.mp3`
(sourate-verset, même convention que le projet EveryAyah). Pour la récitation, choisir
un récitant reconnu, avec une **licence qui autorise la redistribution**, et le citer dans
le README.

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
l'alphabet arabe ») ont été convertis en MP3, sur la machine du développeur uniquement. Le
site indique « Copyright © 2007-2025 » sans licence de réutilisation : ces fichiers **ne
doivent pas être publiés**.

Ils sont protégés de deux façons :

- **hors de git** : ils sont rangés dans `audio-local/alphabet/`, dossier ignoré par git ;
- **hors de la version compilée** : ce dossier est en dehors de `public/`, donc
  `npm run build` ne le copie jamais dans `dist/`, et le service worker ne le met pas en cache.

Seul le serveur de développement (`npm run dev`) les sert, grâce au plugin
`tools/vite-plugin-local-audio.js`. Ce plugin répond aux requêtes `/audio/...` depuis
`audio-local/` quand le fichier n'existe pas dans `public/`. Ces audios ne s'entendent donc pas
avec `npm run preview` ni dans la version publiée : c'est voulu.

**Quand des enregistrements sous licence compatible (ou avec un accord écrit) seront
disponibles**, placez-les dans `public/audio/...` : ils seront alors commités, compilés et
disponibles hors ligne. Ils sont prioritaires sur ceux d'`audio-local/`.

## Changer de format

Pour utiliser un autre format (par exemple `.ogg`), modifiez les chemins dans
`src/data/alphabet.json`, le test correspondant dans `src/data/alphabet.test.js`, et ajoutez
l'extension à `globPatterns` dans `vite.config.js`.
