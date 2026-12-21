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

## Mots vocalisés (v2, complétés en v11)

Dans `public/audio/mots/`. Contenu suggéré : le mot lu une fois, à vitesse normale, avec sa
terminaison complète (« kitābun »).

| Niveau | Mot         | Translittération | Fichier attendu                   |
| ------ | ----------- | ---------------- | --------------------------------- |
| 1      | مِنْ        | min              | `public/audio/mots/min.mp3`       |
| 1      | عَنْ        | ʿan              | `public/audio/mots/an.mp3`        |
| 1      | قُلْ        | qul              | `public/audio/mots/qul.mp3`       |
| 1      | لَمْ        | lam              | `public/audio/mots/lam.mp3`       |
| 1      | هُوَ        | huwa             | `public/audio/mots/huwa.mp3`      |
| 1      | هِيَ        | hiya             | `public/audio/mots/hiya.mp3`      |
| 1      | رَبِّ       | rabbi            | `public/audio/mots/rabbi.mp3`     |
| 1      | كَتَبَ      | kataba           | `public/audio/mots/kataba.mp3`    |
| 1      | خَلَقَ      | ḫalaqa           | `public/audio/mots/khalaqa.mp3`   |
| 1      | ذَهَبَ      | ḏahaba           | `public/audio/mots/dhahaba.mp3`   |
| 1      | قَلَمٌ      | qalamun          | `public/audio/mots/qalam.mp3`     |
| 1      | يَدٌ        | yadun            | `public/audio/mots/yad.mp3`       |
| 1      | بَابٌ       | bābun            | `public/audio/mots/bab.mp3`       |
| 1      | نُورٌ       | nūrun            | `public/audio/mots/nur.mp3`       |
| 1      | دِينٌ       | dīnun            | `public/audio/mots/din.mp3`       |
| 1      | عِلْمٌ      | ʿilmun           | `public/audio/mots/ilm.mp3`       |
| 1      | شَمْسٌ      | šamsun           | `public/audio/mots/shams.mp3`     |
| 1      | مَلِكٌ      | malikun          | `public/audio/mots/malik.mp3`     |
| 1      | مَعَ        | maʿa             | `public/audio/mots/maaa.mp3`      |
| 1      | لَهُ        | lahu             | `public/audio/mots/lahu.mp3`      |
| 1      | قَدْ        | qad              | `public/audio/mots/qad.mp3`       |
| 1      | هُمْ        | hum              | `public/audio/mots/hum.mp3`       |
| 1      | مَا         | mā               | `public/audio/mots/ma.mp3`        |
| 1      | فِي         | fī               | `public/audio/mots/fi.mp3`        |
| 1      | ثُمَّ       | ṯumma            | `public/audio/mots/thumma.mp3`    |
| 1      | شَرٌّ       | šarrun           | `public/audio/mots/sharr.mp3`     |
| 1      | حَقٌّ       | ḥaqqun           | `public/audio/mots/haqq.mp3`      |
| 1      | وَقَبَ      | waqaba           | `public/audio/mots/waqaba.mp3`    |
| 1      | كَسَبَ      | kasaba           | `public/audio/mots/kasaba.mp3`    |
| 1      | حَسَدَ      | ḥasada           | `public/audio/mots/hasada.mp3`    |
| 1      | فَلَقٌ      | falaqun          | `public/audio/mots/falaq.mp3`     |
| 1      | لَهَبٌ      | lahabun          | `public/audio/mots/lahab.mp3`     |
| 1      | عُقَدٌ      | ʿuqadun          | `public/audio/mots/uqad.mp3`      |
| 1      | صَمَدٌ      | ṣamadun          | `public/audio/mots/samad.mp3`     |
| 1      | بِسْمِ      | bismi            | `public/audio/mots/bismi.mp3`     |
| 1      | نَحْنُ      | naḥnu            | `public/audio/mots/nahnu.mp3`     |
| 1      | يَلِدْ      | yalid            | `public/audio/mots/yalid.mp3`     |
| 1      | يَكُنْ      | yakun            | `public/audio/mots/yakun.mp3`     |
| 1      | حَمْدٌ      | ḥamdun           | `public/audio/mots/hamd.mp3`      |
| 1      | عَبْدٌ      | ʿabdun           | `public/audio/mots/abd.mp3`       |
| 1      | عَصْرٌ      | ʿaṣrun           | `public/audio/mots/asr.mp3`       |
| 1      | خُسْرٌ      | ḫusrun           | `public/audio/mots/khusr.mp3`     |
| 1      | صَبْرٌ      | ṣabrun           | `public/audio/mots/sabr.mp3`      |
| 1      | حَبْلٌ      | ḥablun           | `public/audio/mots/habl.mp3`      |
| 1      | نَفْسٌ      | nafsun           | `public/audio/mots/nafs.mp3`      |
| 1      | قَلْبٌ      | qalbun           | `public/audio/mots/qalb.mp3`      |
| 1      | ذِكْرٌ      | ḏikrun           | `public/audio/mots/dhikr.mp3`     |
| 1      | قَالَ       | qāla             | `public/audio/mots/qala.mp3`      |
| 1      | كَانَ       | kāna             | `public/audio/mots/kana.mp3`      |
| 1      | خَافَ       | ḫāfa             | `public/audio/mots/khafa.mp3`     |
| 1      | مَالٌ       | mālun            | `public/audio/mots/mal.mp3`       |
| 1      | نَارٌ       | nārun            | `public/audio/mots/nar.mp3`       |
| 2      | كِتَابٌ     | kitābun          | `public/audio/mots/kitab.mp3`     |
| 2      | مَسْجِدٌ    | masǧidun         | `public/audio/mots/masjid.mp3`    |
| 2      | رَسُولٌ     | rasūlun          | `public/audio/mots/rasul.mp3`     |
| 2      | رَحِيمٌ     | raḥīmun          | `public/audio/mots/rahim.mp3`     |
| 2      | كَرِيمٌ     | karīmun          | `public/audio/mots/karim.mp3`     |
| 2      | مُسْلِمٌ    | muslimun         | `public/audio/mots/muslim.mp3`    |
| 2      | مُحَمَّدٌ   | muḥammadun       | `public/audio/mots/muhammad.mp3`  |
| 2      | شُكْرًا     | šukran           | `public/audio/mots/shukran.mp3`   |
| 2      | سَمِيعٌ     | samīʿun          | `public/audio/mots/sami.mp3`      |
| 2      | بَصِيرٌ     | baṣīrun          | `public/audio/mots/basir.mp3`     |
| 2      | كَبِيرٌ     | kabīrun          | `public/audio/mots/kabir.mp3`     |
| 2      | صَغِيرٌ     | ṣaġīrun          | `public/audio/mots/saghir.mp3`    |
| 2      | جَمِيلٌ     | ǧamīlun          | `public/audio/mots/jamil.mp3`     |
| 2      | عَلِيمٌ     | ʿalīmun          | `public/audio/mots/alim.mp3`      |
| 2      | صِرَاطٌ     | ṣirāṭun          | `public/audio/mots/sirat.mp3`     |
| 2      | يَعْلَمُ    | yaʿlamu          | `public/audio/mots/yalamu.mp3`    |
| 2      | نَعْبُدُ    | naʿbudu          | `public/audio/mots/nabudu.mp3`    |
| 2      | مَالِكٌ     | mālikun          | `public/audio/mots/maalik.mp3`    |
| 2      | غَاسِقٌ     | ġāsiqun          | `public/audio/mots/ghasiq.mp3`    |
| 2      | حَاسِدٌ     | ḥāsidun          | `public/audio/mots/hasid.mp3`     |
| 2      | مَقَامٌ     | maqāmun          | `public/audio/mots/maqam.mp3`     |
| 2      | حَكِيمٌ     | ḥakīmun          | `public/audio/mots/hakim.mp3`     |
| 2      | قَدِيرٌ     | qadīrun          | `public/audio/mots/qadir.mp3`     |
| 2      | سَبِيلٌ     | sabīlun          | `public/audio/mots/sabil.mp3`     |
| 2      | غَفُورٌ     | ġafūrun          | `public/audio/mots/ghafur.mp3`    |
| 2      | عَذَابٌ     | ʿaḏābun          | `public/audio/mots/adhab.mp3`     |
| 2      | يَقُولُ     | yaqūlu           | `public/audio/mots/yaqulu.mp3`    |
| 2      | صُدُورٌ     | ṣudūrun          | `public/audio/mots/sudur.mp3`     |
| 2      | يُولَدْ     | yūlad            | `public/audio/mots/yulad.mp3`     |
| 2      | كُفُوًا     | kufuwan          | `public/audio/mots/kufuwan.mp3`   |
| 2      | خَنَّاسٌ    | ḫannāsun         | `public/audio/mots/khannas.mp3`   |
| 3      | قَالُوا     | qālū             | `public/audio/mots/qalu.mp3`      |
| 3      | كَفَرُوا    | kafarū           | `public/audio/mots/kafaru.mp3`    |
| 3      | عَمِلُوا    | ʿamilū           | `public/audio/mots/amilu.mp3`     |
| 3      | مَغْضُوبٌ   | maġḍūbun         | `public/audio/mots/maghdub.mp3`   |
| 3      | وَسْوَاسٌ   | waswāsun         | `public/audio/mots/waswas.mp3`    |
| 3      | يُوَسْوِسُ  | yuwaswisu        | `public/audio/mots/yuwaswisu.mp3` |
| 3      | صَالِحَاتٌ  | ṣāliḥātun        | `public/audio/mots/salihat.mp3`   |
| 3      | نَسْتَعِينُ | nastaʿīnu        | `public/audio/mots/nastain.mp3`   |
| 3      | مُسْتَقِيمٌ | mustaqīmun       | `public/audio/mots/mustaqim.mp3`  |

## Al-Fātiḥa (v2)

Dans `public/audio/fatiha/`, un fichier par verset : `001-001.mp3` à `001-006.mp3`
(sourate-verset, même convention que le projet EveryAyah). Pour la récitation, choisir
un récitant reconnu, avec une **licence qui autorise la redistribution**, et le citer dans
le README.

## Grammaire (v3)

Exemples des règles, dans `public/audio/grammaire/` (2 par règle). Pour les versets, un
récitant reconnu, avec une licence qui autorise la redistribution.

| Règle        | Exemple     | Fichier attendu                             |
| ------------ | ----------- | ------------------------------------------- |
| article_moon | Coran 91:2  | `public/audio/grammaire/article-moon-1.mp3` |
| article_moon | الْكِتَابُ  | `public/audio/grammaire/article-moon-2.mp3` |
| article_sun  | Coran 1:1   | `public/audio/grammaire/article-sun-1.mp3`  |
| article_sun  | النُّورُ    | `public/audio/grammaire/article-sun-2.mp3`  |
| tanwin       | Coran 112:4 | `public/audio/grammaire/tanwin-1.mp3`       |
| tanwin       | كِتَابٌ     | `public/audio/grammaire/tanwin-2.mp3`       |
| pause        | Coran 1:2   | `public/audio/grammaire/pause-1.mp3`        |
| pause        | كِتَابٌ     | `public/audio/grammaire/pause-2.mp3`        |
| hamza        | أَرْضٌ      | `public/audio/grammaire/hamza-1.mp3`        |
| hamza        | مُؤْمِنٌ    | `public/audio/grammaire/hamza-2.mp3`        |
| ta_marbuta   | Coran 2:43  | `public/audio/grammaire/ta-marbuta-1.mp3`   |
| ta_marbuta   | رَحْمَةٌ    | `public/audio/grammaire/ta-marbuta-2.mp3`   |
| gender       | جَنَّةٌ     | `public/audio/grammaire/gender-1.mp3`       |
| gender       | شَمْسٌ      | `public/audio/grammaire/gender-2.mp3`       |
| number       | Coran 55:46 | `public/audio/grammaire/number-1.mp3`       |
| number       | مُؤْمِنُونَ | `public/audio/grammaire/number-2.mp3`       |
| pronouns     | Coran 3:2   | `public/audio/grammaire/pronouns-1.mp3`     |
| pronouns     | Coran 15:9  | `public/audio/grammaire/pronouns-2.mp3`     |

Noms, dans `public/audio/noms/` (forme indéfinie, en liaison) :

| Nom         | Translittération | Fichier attendu                  |
| ----------- | ---------------- | -------------------------------- |
| كِتَابٌ     | kitābun          | `public/audio/noms/kitab.mp3`    |
| كُتُبٌ      | kutubun          | `public/audio/noms/kutub.mp3`    |
| شَمْسٌ      | šamsun           | `public/audio/noms/shams.mp3`    |
| قَمَرٌ      | qamarun          | `public/audio/noms/qamar.mp3`    |
| نُورٌ       | nūrun            | `public/audio/noms/nur.mp3`      |
| دِينٌ       | dīnun            | `public/audio/noms/din.mp3`      |
| صِرَاطٌ     | ṣirāṭun          | `public/audio/noms/sirat.mp3`    |
| نَارٌ       | nārun            | `public/audio/noms/nar.mp3`      |
| صَلَاةٌ     | ṣalātun          | `public/audio/noms/salah.mp3`    |
| زَكَاةٌ     | zakātun          | `public/audio/noms/zakah.mp3`    |
| جَنَّةٌ     | ǧannatun         | `public/audio/noms/jannah.mp3`   |
| جَنَّتَانِ  | ǧannatāni        | `public/audio/noms/jannatan.mp3` |
| جَنَّاتٌ    | ǧannātun         | `public/audio/noms/jannat.mp3`   |
| رَحْمَةٌ    | raḥmatun         | `public/audio/noms/rahmah.mp3`   |
| كَلِمَةٌ    | kalimatun        | `public/audio/noms/kalimah.mp3`  |
| أَرْضٌ      | arḍun            | `public/audio/noms/ard.mp3`      |
| سَمَاءٌ     | samāʾun          | `public/audio/noms/sama.mp3`     |
| إِيمَانٌ    | īmānun           | `public/audio/noms/iman.mp3`     |
| مُؤْمِنٌ    | muʾminun         | `public/audio/noms/mumin.mp3`    |
| مُؤْمِنُونَ | muʾminūna        | `public/audio/noms/muminun.mp3`  |
| مُؤْمِنَاتٌ | muʾminātun       | `public/audio/noms/muminat.mp3`  |
| بِئْرٌ      | biʾrun           | `public/audio/noms/bir.mp3`      |
| شَيْءٌ      | šayʾun           | `public/audio/noms/shay.mp3`     |
| مَاءٌ       | māʾun            | `public/audio/noms/maa.mp3`      |
| رَسُولٌ     | rasūlun          | `public/audio/noms/rasul.mp3`    |
| رُسُلٌ      | rusulun          | `public/audio/noms/rusul.mp3`    |
| رَجُلٌ      | raǧulun          | `public/audio/noms/rajul.mp3`    |
| رَجُلَانِ   | raǧulāni         | `public/audio/noms/rajulan.mp3`  |
| رِجَالٌ     | riǧālun          | `public/audio/noms/rijal.mp3`    |
| بَحْرٌ      | baḥrun           | `public/audio/noms/bahr.mp3`     |
| بَحْرَانِ   | baḥrāni          | `public/audio/noms/bahran.mp3`   |
| لَيْلٌ      | laylun           | `public/audio/noms/layl.mp3`     |
| يَوْمٌ      | yawmun           | `public/audio/noms/yawm.mp3`     |
| قَلْبٌ      | qalbun           | `public/audio/noms/qalb.mp3`     |
| نَفْسٌ      | nafsun           | `public/audio/noms/nafs.mp3`     |
| مَسْجِدٌ    | masǧidun         | `public/audio/noms/masjid.mp3`   |
| ذِكْرٌ      | ḏikrun           | `public/audio/noms/dhikr.mp3`    |
| عِلْمٌ      | ʿilmun           | `public/audio/noms/ilm.mp3`      |

Pronoms, dans `public/audio/pronoms/` :

| Pronom   | Translittération | Fichier attendu                  |
| -------- | ---------------- | -------------------------------- |
| أَنَا    | anā              | `public/audio/pronoms/ana.mp3`   |
| نَحْنُ   | naḥnu            | `public/audio/pronoms/nahnu.mp3` |
| أَنْتَ   | anta             | `public/audio/pronoms/anta.mp3`  |
| أَنْتُمْ | antum            | `public/audio/pronoms/antum.mp3` |
| هُوَ     | huwa             | `public/audio/pronoms/huwa.mp3`  |
| هِيَ     | hiya             | `public/audio/pronoms/hiya.mp3`  |
| هُمْ     | hum              | `public/audio/pronoms/hum.mp3`   |
| هُنَّ    | hunna            | `public/audio/pronoms/hunna.mp3` |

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

## Écoute (v5)

- **Vitesse** : 0,5×, 0,75× ou 1×, sous chaque bouton « Écouter ». La vitesse choisie est
  retenue (`preferences.playbackRate` dans la progression) et vaut pour tous les sons. La
  hauteur de la voix est conservée (`preservesPitch`).
- **Boucle** : pour un verset (al-Fātiḥa, exemples de grammaire tirés de versets), un bouton
  « 🔁 En boucle ». Le bouton « Écouter » devient « ■ Arrêter » pendant la lecture.
- Un seul son à la fois : en lancer un arrête le précédent, et changer d'écran arrête tout.
- Ces réglages n'apparaissent qu'une fois le fichier audio trouvé ; sinon le bouton reste
  désactivé (« Audio bientôt disponible »).

**Provenance** : chaque entrée qui déclare un fichier audio porte aussi `audioMeta` :

```json
"audio": "audio/alphabet/02-ba.mp3",
"audioMeta": { "source": "à renseigner", "licence": { "name": "à renseigner", "status": "à valider" } }
```

En ajoutant un fichier dans `public/audio/`, renseigner sa source (récitant, site,
enregistrement) et sa licence, puis passer `status` à « validée » une fois les droits
vérifiés. `npm run check:content` liste les fichiers dont la licence n'est pas validée. Les
audios provisoires d'`audio-local/` (ci-dessous) ne sont pas décrits dans `audioMeta`, car
ils ne doivent jamais être publiés.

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
