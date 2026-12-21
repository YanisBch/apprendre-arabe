# Décisions pédagogiques à faire valider

Ce document recense les choix pédagogiques faits pendant le développement. **Ils doivent être
relus et validés par un enseignant d'arabe ou d'après une source fiable avant toute
publication.** Chaque point indique où se trouve le contenu ou le paramètre concerné, pour
pouvoir le corriger facilement.

Statut : ☐ à valider · ☑ validé (indiquer par qui et quand)

## Contenu de l'alphabet (`src/data/alphabet.json`)

### 1. Ordre des lettres ☐

L'ordre alphabétique moderne (dit _hijā'ī_) : ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي,
et non l'ordre traditionnel _abjad_.
→ Champ `order`.

### 2. Liste des 28 lettres ☐

L'alif est la première lettre. La hamza (ء), le tā' marbūṭa (ة) et l'alif maqṣūra (ى) ne font
pas partie des 28 : ils seront présentés dans un module ultérieur. La hamza est seulement
évoquée dans la fiche de l'alif.

### 3. Système de translittération ☐

La norme **DIN 31635**, courante dans l'édition universitaire francophone : ā, ṯ, ǧ, ḥ, ḫ, ḏ,
š, ṣ, ḍ, ṭ, ẓ, ʿ, ġ, q. L'alif est translittéré **ā** (voyelle longue), et non ʾ (la hamza).
Les noms français des lettres utilisent la même norme, avec une apostrophe pour la hamza finale
(« bā' »), comme dans l'exemple du cahier des charges.
→ Champs `transliteration` et `name.fr`. Un changement de norme doit être appliqué partout
d'un coup.

### 4. Prononciations approchées en français ☐

Chaque lettre a une phrase de prononciation (champ `pronunciation`). Points à vérifier en
priorité :

- **ج ǧīm** : « dj » comme dans « djembé » (prononciation de la récitation coranique, et non
  le « j » ou le « g » de certains dialectes).
- **ح ḥā', ع ʿayn** : aucun équivalent en français ; la description renvoie à l'écoute.
- **ص ض ط ظ** (emphatiques) : description simplifiée (« langue abaissée, son plus grave »).
- **ض ḍād** : la fiche indique que sa prononciation exacte dans la récitation demande un
  enseignant. La description courte d'un « d emphatique » reste une simplification.
- **ظ ẓā'** : décrit comme un ḏāl emphatique (prononciation de la récitation), et non comme
  un « z » emphatique (prononciation de plusieurs dialectes).
- **ق qāf** : « k très au fond de la gorge, contre la luette ».
- **غ ġayn** : comparé au « r » grasseyé parisien.
- **ر rā'** : « r roulé ». Le fait qu'il soit tantôt épais, tantôt fin (_tafḫīm_ et _tarqīq_)
  n'est pas abordé à ce stade.
- **و wāw, ي yā'** : la fiche mentionne qu'elles servent aussi de voyelles longues ū et ī.

### 5. Lettres qui ne se lient pas à la suivante ☐

ا د ذ ر ز و. Leurs 4 formes sont quand même affichées : la forme initiale est identique à
l'isolée, la forme médiane identique à la finale. Un encadré l'explique.
→ Champ `connectsToNext`.

### 6. Affichage des formes ☐

Les formes sont écrites avec les caractères arabes normaux reliés par le trait d'allongement
_tatwīl_ (ـ), par exemple `بـ` `ـبـ` `ـب`, et non avec les caractères Unicode spéciaux propres
à chaque forme. Le rendu est meilleur avec la police Amiri, et les lecteurs d'écran restent
compatibles.

### 7. Lettres de forme semblable ☐

Le champ `similarTo` regroupe les lettres que l'on confond facilement : ب ت ث ن ي · ج ح خ ·
د ذ · ر ز و · س ش · ص ض · ط ظ · ع غ · ف ق · ا ل ك. Le mīm (م) et le hā' (ه) n'ont pas de groupe.

## Exercices et progression (`src/core/`)

### 8. Répétition espacée ☐ (`src/core/spacedRepetition.js`)

Un système inspiré de Leitner, avec 6 niveaux de maîtrise (de 0 à 5) :

| Niveau | Prochaine révision |
| ------ | ------------------ |
| 0      | immédiatement      |
| 1      | 10 minutes         |
| 2      | 1 jour             |
| 3      | 3 jours            |
| 4      | 7 jours            |
| 5      | 14 jours           |

- Une bonne réponse fait monter la lettre d'un niveau.
- Une mauvaise réponse la renvoie au niveau 1 (ou la laisse au niveau 0) et la rend à
  réviser immédiatement.
- **Une lettre est « maîtrisée » à partir du niveau 4**, c'est-à-dire après 4 bonnes réponses
  de suite. Le pourcentage du tableau de bord est le nombre de lettres maîtrisées divisé par 28.
- Le tirage des lettres est pondéré :
  - les lettres de faible niveau sortent plus souvent ;
  - celles dont la révision est due ont un poids multiplié par 4.
    Une lettre mal répondue revient donc beaucoup plus souvent.

### 9. Entrée dans les révisions ☐ (`src/core/progress.js`)

Une lettre n'entre dans les exercices qu'après avoir été vue en mode Découverte. Les exercices
se débloquent à partir de **4 lettres découvertes**.

### 10. Reconnaissance ☐ (`src/core/quiz.js`, `src/views/recognition.js`)

- Une série compte 10 questions.
- La lettre est d'abord montrée sous sa forme isolée, puis, à partir du niveau 2, sous l'une
  de ses 4 formes au hasard.
- Il y a 4 propositions (le nom de la lettre et sa translittération).
- Jusqu'à 2 des 3 mauvaises propositions sont des lettres de forme semblable, pour entraîner
  l'œil à repérer les points. Elles peuvent aussi être des lettres pas encore découvertes.

### 11. Association ☐ (`src/views/matching.js`)

- Une série compte 3 manches de 4 paires (la lettre en forme isolée et sa translittération).
- Une paire trouvée du premier coup compte comme une bonne réponse.
- Une erreur compte comme une mauvaise réponse pour la lettre sélectionnée, une seule fois
  par manche.

## v2 : harakāt (`src/data/harakat.json`)

### 12. Liste et ordre des signes ☐

Les 11 signes sont présentés dans cet ordre :

1. les voyelles brèves (fatḥa, ḍamma, kasra) ;
2. le sukūn ;
3. la shadda ;
4. le tanwīn (fatḥatān, ḍammatān, kasratān) ;
5. les voyelles longues (ā, ū, ī).

La madda (ـٓ), l'alif suscrit (ـٰ) et l'alif waṣla (ٱ) sont repoussés à un module ultérieur.

### 13. Sons approchés et translittération ☐

Champs `sound` et `soundLabel` :

- fatḥa = a, ḍamma = u, kasra = i ;
- tanwīn = an, un, in ;
- voyelles longues = ā, ū, ī.

Le « an » du fatḥatān est décrit comme « a + n prononcé », pour le distinguer du son nasal
français.

### 14. Shadda toujours avec une voyelle ☐

Dans les exemples et les exercices, la shadda porte toujours une fatḥa (بَّ « bba »). Dans
les mots, elle porte la voyelle du mot (رَبِّ « rabbi »).

### 15. Fatḥatān suivi d'un alif muet ☐

Le fatḥatān est montré avec son alif (بًا « ban »). Les exceptions (tā' marbūṭa, hamza)
seront vues plus tard.

### 16. Voyelles longues sans sukūn ☐

La lettre de prolongation (ا و ي) est écrite sans signe, comme dans la plupart des manuels.
Certaines éditions du Coran lui ajoutent un sukūn ou d'autres marques.

### 17. Affichage d'un signe seul ☐

Le signe est affiché sur un cercle pointillé (◌َ). Le plan prévoyait le trait d'allongement
(ـَ), mais le test d'affichage a montré qu'avec Amiri les signes flottent trop haut
au-dessus du trait, alors qu'ils sont bien positionnés sur le cercle.

### 18. Lettres support dans la reconnaissance ☐

- La lettre qui porte le signe est choisie parmi les lettres déjà découvertes (au moins 4,
  sinon tout l'alphabet).
- L'alif n'est jamais support.
- Les propositions ne contiennent que des signes déjà découverts, dont jusqu'à 2 signes
  faciles à confondre (champ `similarTo`, par exemple fatḥa / fatḥatān / ā).

## v2 : mots vocalisés (`src/data/words.json`)

### 19. Choix des 35 mots ☐

- Niveau 1 : 18 mots de 2 à 3 lettres.
- Niveau 2 : 17 mots de 4 à 5 lettres.
- **v11** : 57 mots ajoutés et un niveau 3 (voir la décision 81). Le niveau 2 ne contient plus
  que des mots de 4 lettres (c'était déjà le cas des 17 mots) ; le niveau 3, ceux de 5 lettres
  et plus.
- Les mots sont choisis pour leur fréquence ou leur présence dans le Coran.
- **Exclus volontairement**, car pas encore enseignés : la hamza (ء أ إ ؤ ئ), le tā' marbūṭa
  (ة), l'alif maqṣūra (ى), le lām-alif (لا), l'article « al- », l'alif waṣla, l'alif suscrit
  et les diphtongues (aw, ay). Un test bloque automatiquement ces caractères.

### 20. Mots isolés avec leur terminaison complète ☐

Les noms sont donnés au nominatif avec leur tanwīn (« kitābun », et non « kitāb »). C'est
leur forme écrite complète, et non celle de la lecture en pause.

### 21. Traductions ☐

Les traductions sont courtes et données à titre indicatif (champ `translation`). Points à
vérifier :

- « rabbi » = « mon Seigneur » ;
- les attributs (raḥīmun, samīʿun, baṣīrun, ʿalīmun) sont traduits par des adjectifs ;
- muḥammadun est noté comme prénom.

### 22. Découpage et sons des segments ☐

Chaque lettre a son son (champ `sound`). Une lettre de prolongation **remplace** la voyelle
brève précédente par la voyelle longue : ta + ā → tā. Un alif muet n'ajoute rien. Les tests
vérifient que les sons mis bout à bout redonnent la translittération.

## v2 : exercices de lecture

### 23. Déblocages ☐ (`src/core/unlocks.js`)

- Reconnaissance des harakāt : 4 signes découverts.
- Lecture : fatḥa, ḍamma, kasra et sukūn découverts.
- Dictée : 4 mots déjà lus.

### 24. Lecture guidée ☐ (`src/views/reading/guided.js`, `src/core/spacedRepetition.js`)

- Une série compte 5 mots.
- Au début, la série est surtout faite de mots nouveaux. Ensuite, elle contient au plus 2
  mots nouveaux, pris dans l'ordre de la liste, et des révisions choisies par répétition
  espacée.
- **Mot nouveau** : il est lu lettre par lettre, avec la lecture qui s'allonge à chaque
  lettre (ki → kita → kitā → kitābun), puis en entier. Il entre alors dans les révisions,
  sans être noté.
- **Mot à réviser** : « Comment se lit ce mot ? » avec 4 propositions. Les mauvaises
  propositions sont fabriquées en changeant une voyelle (kitābun / kitābin / kitību…), puis
  deux pour les mots très courts.

### 25. Dictée visuelle ☐ (`src/views/reading/dictation.js`)

- L'apprenant voit la translittération et la traduction.
- Il touche, dans l'ordre, des tuiles « lettre + signe ».
- Il y a 2 tuiles pièges : même lettre, autre voyelle.
- Chaque tuile est vérifiée immédiatement. Un mot reconstitué sans aucune erreur compte comme
  une bonne réponse.

### 26. Erreurs sur les mots ☐

Une erreur de lecture ou de dictée ne compte que pour le mot. Elle ne fait pas baisser le
niveau des lettres ni des harakāt qu'il contient.

## v3 : grammaire (`src/data/grammar/`, `src/core/grammar/`)

### 27. Découpage en 9 règles ☐

Les 9 règles sont : article et lettres lunaires, article et lettres solaires, tanwīn, pause,
hamza, tā' marbūṭa, genre, nombre, pronoms. La maîtrise est mesurée **par règle**.

### 28. Sukūn et lettres muettes regroupés avec la pause ☐

Ce rappel fait partie de la règle `pause`. Il cite l'alif après un fatḥatān, l'alif de
l'article après une voyelle et l'alif qui suit le wāw du pluriel des verbes (قَالُوا).

### 29. Lettres solaires et lunaires ☐ (`core/grammar/article.js`)

- **Solaires** : les 14 lettres ت ث د ذ ر ز س ش ص ض ط ظ ل ن.
- **Lunaires** : les 14 autres, avec l'alif et la hamza.
- **Repère donné à l'apprenant** : les lettres solaires se prononcent avec la pointe de la
  langue.
- **Orthographe de l'article** : un alif sans signe, comme dans le texte « Simple » de Tanzil.
- **Translittération** : al-qamaru / aš-šamsu en début de lecture, wa-l-qamari après une
  voyelle.

### 30. Tanwīn et indéfini ☐ (`core/grammar/tanwin.js`)

- Le passage à l'indéfini garde le cas : al-kitābu → kitābun.
- L'alif après un fatḥatān est omis sur ة et ء (raḥmatan, samāʾan).
- Le duel et le pluriel externe masculin ne prennent pas de tanwīn.
- **Non traité** : les noms diptotes (noms propres, certains pluriels).

### 31. Règles de pause ☐ (`core/grammar/pause.js`)

| Fin de mot            | En pause           |
| --------------------- | ------------------ |
| ة                     | se lit « h »       |
| fatḥatān              | devient « ā »      |
| ḍammatān, kasratān    | tombent            |
| voyelle brève finale  | tombe (huwa → huw) |
| voyelle longue, sukūn | restent            |

**Simplifications** : les nuances rawm et išmām, ainsi que les signes de pause du mushaf,
ne sont pas traités.

### 32. Hamza ☐ (`core/grammar/hamza.js`)

- **Début de mot** : أ, ou إ avec une kasra.
- **Milieu de mot** : la voyelle la plus forte choisit le support : i (ئ) > u (ؤ) > a (أ).
- **Fin de mot** : ء après un sukūn ou une voyelle longue ; sinon, le support de la voyelle
  précédente.
- **Translittération** : la hamza initiale n'est pas notée (arḍun).
- **Simplifications** : l'orthographe coranique particulière et certains cas après ā ne sont
  pas traités.

### 33. Genre et nombre ☐

- **Féminins sans ة retenus** : šams, arḍ, nār, nafs, biʾr, samāʾ.
- **Questions de genre** : posées uniquement sur des noms au singulier, car l'accord des
  pluriels de non-humains est vu plus tard.
- **Duel** : donné au cas sujet seulement (-āni).
- **Pluriels** : externes (-ūna, -āt) ou brisés (kutub, rusul, riǧāl).

### 34. Pronoms ☐

- **Les 8 pronoms retenus** : أَنَا, نَحْنُ, أَنْتَ, أَنْتُمْ, هُوَ, هِيَ, هُمْ, هُنَّ.
- **أَنْتِ est écarté** : il est rare sous forme détachée dans le Coran.
- **Lecture de أَنَا** : l'alif se lit bref en liaison (ana), long en pause (anā). C'est une
  exception explicitement testée.
- **Ḍamma de liaison** : هُمْ et أَنْتُمْ prennent un ḍamma de liaison devant un article
  (humu l-…).
- **Orthographe** : les pronoms sont écrits dans l'orthographe courante (أَنْتُمْ, avec sukūn).
  Tanzil, lui, écrit أَنتُمْ, sans sukūn devant le tā'.

### 35. Noms du lexique ☐ (`nouns.json`, 38 noms)

- **Choix** : les noms sont choisis pour couvrir chaque règle. Leur forme est le dictionnaire
  au nominatif, hors contexte.
- **Formes calculées** : les formes définies, de pause et de hamza ont été **calculées par le
  moteur de règles** puis enregistrées. Un enseignant doit les relire, car le moteur et les
  données se vérifient l'un l'autre, mais ne remplacent pas une relecture.
- **Références coraniques** (`quran.references`) : elles sont indicatives et **à vérifier**.

### 36. Modes d'exercice ☐

- **Application**
  - 4 formes arabes à choisir.
  - Les erreurs proposées sont typiques : assimilation inversée, tanwīn conservé avec
    l'article, shadda oubliée, pause écrite à la place du tanwīn.
- **Identification**
  - Questions : solaire ou lunaire, genre, nombre, support de la hamza, sens d'un pronom.
  - Pour la hamza, le mot est affiché avec une hamza seule (ء) à la place de son support :
    l'apprenant applique la règle.
- **Lecture en pause** : liaison puis pause. Le mot n'est réussi que si les deux réponses
  sont justes.
- **Le titre de la règle n'est pas affiché au-dessus des questions**, car il donnait parfois
  la réponse.
- **Déblocage**
  - Le module s'ouvre avec la lecture (fatḥa, ḍamma, kasra, sukūn).
  - Chaque exercice s'ouvre dès qu'une de ses règles a été expliquée.

### 37. Translittérations et sens des exemples tirés de versets ☐

Ils sont rédigés par le projet et doivent être validés, comme pour al-Fātiḥa.

### 38. Champs `source` et `licence` ☐

- **Contenu rédigé par le projet** (v1, v2 et v3 : lettres, harakāt, mots, règles, noms,
  pronoms) : source « Rédaction du projet » et licence « à définir », car le projet n'a pas
  encore de licence. Chaque entrée porte aussi `validation` (« à valider », relecteur, date).
- **Versets** (exemples de la v3 et al-Fātiḥa) : source « Tanzil, texte Simple 1.1 », licence
  CC BY 3.0, statut « à valider ». Dans `fatiha.json`, chaque verset porte désormais sa propre
  licence et son empreinte SHA-256 (`quran.sha256`) ; la licence du fichier
  (`source.license`) et sa notice sont conservées.
- **Mots d'origine coranique** (`words.json`, champ `quran`, `verbatim: false`) : 11 mots,
  ceux d'al-Fātiḥa et ceux qui figurent aussi dans le lexique de grammaire, avec la même
  référence que dans `nouns.json`.
  - rabbi 1:2, raḥīmun 1:1, dīnun 1:4, naʿbudu 1:5, ṣirāṭun 1:6 ;
  - kitābun 2:2, nūrun 24:35, šamsun 91:1, rasūlun 2:151, masǧidun 9:108, ʿilmun 2:120.
  - Références **indicatives, à vérifier**. Pour rabbi, 1:2 porte la même forme écrite,
    mais au sens de « Seigneur de » et non de « mon Seigneur ».
  - **À trancher** : d'autres mots de la liste figurent dans le Coran (samīʿun, baṣīrun,
    ʿalīmun, malikun, muḥammadun…) mais n'ont pas été marqués, car ce sont des mots courants.
    L'enseignant peut étendre la liste (le test `src/data/provenance.test.js` la fixe).
  - **v11** : les 57 mots ajoutés portent tous une référence (décision 81).
- **Vérification** : `npm run check:content` ne signale plus aucun élément « sans licence ».
  Il reste les licences « non validées » et les textes coraniques « à valider ».

## v4 : parcours d'apprentissage (`src/data/parcours.json`, `src/core/pathway.js`)

### 39. Découpage en 6 étapes ☐ (7 depuis la v11, voir la décision 81)

1. **Les lettres** (28 lettres)
2. **Les harakāt** (11 signes), après les lettres
3. **Lire des mots** (35 mots), après les harakāt
4. **Règles de lecture** (article lunaire et solaire, tanwīn, pause, hamza, tā' marbūṭa),
   après les mots
5. **Grammaire** (genre, nombre, pronoms), après les règles de lecture
6. **Lire des versets** (al-Fātiḥa), « bientôt disponible » : l'écran existe, mais il ne note
   pas l'apprenant, donc aucun pourcentage ne peut être calculé. Il reste accessible depuis
   Lecture.

Depuis la v11, une étape **Mots du Coran** (57 mots) est placée entre la grammaire et les
versets. Elle ne demande que « Lire des mots » (décision 81).

Les 9 règles de la v3 sont réparties entre les étapes 4 et 5. Les objectifs (« Vous saurez… »)
et les durées estimées (60, 30, 45, 45, 30 et 30 min) sont des propositions à relire.

### 40. Pourcentage d'une étape et seuil ☐

- Le pourcentage est la part des éléments de l'étape **maîtrisés** (niveau 4 ou plus, voir
  décision 8). Il est arrondi à l'inférieur, pour ne jamais afficher « 80 % » sur une étape
  qui ne l'a pas atteint.
- Une étape est **acquise** quand ce pourcentage atteint son seuil, **80 %** par défaut :
  23 lettres sur 28, 9 harakāt sur 11, 28 mots sur 35, 5 règles sur 6, 3 règles sur 3.
- Pour la grammaire (3 règles), 80 % revient à exiger les 3.

### 41. Une étape acquise le reste ☐

La date de la première acquisition est enregistrée (`pathway.acquired`). Si le score
redescend ensuite (mauvaises réponses), l'étape reste acquise et la suite reste ouverte. Le
pourcentage affiché, lui, est toujours le score actuel.

### 42. États d'une étape ☐

Un seul état par étape, calculé dans cet ordre de priorité : bientôt disponible, verrouillée
(un prérequis n'est pas acquis), acquise, en cours (au moins un élément découvert), à faire.
Chaque état a une couleur, une icône et un libellé : ○ À faire · ◐ En cours · ✓ Acquise ·
🔒 Verrouillée · … Bientôt disponible.

**Le verrouillage guide sans bloquer** : une étape verrouillée n'a pas de lien sur l'accueil
et « Continuer » ne l'ouvre pas, mais les modules restent accessibles par la barre du bas,
selon les règles de déblocage de la v2 et de la v3 (décisions 23 et 36). Un utilisateur qui
avait déjà accès à la grammaire le garde.

**v10** : les modules ne sont plus dans la barre du bas mais dans « Pratiquer → Tous les
exercices » (décision 80). Les règles de déblocage ne changent pas.

### 43. Test de positionnement ☐ (`src/core/placement.js`)

- Proposé sur l'accueil quand la progression est entièrement vide et que le test n'a jamais
  été passé ni écarté. Un utilisateur migré qui a déjà travaillé ne le voit donc pas d'office.
  Il peut être relancé depuis l'accueil.
- **2 questions par étape disponible, soit 10 au plus**, tirées au hasard dans le contenu de
  l'étape, avec les générateurs des exercices : reconnaissance d'une lettre (forme isolée),
  d'un signe, lecture d'un mot (sans translittération), question de grammaire dans un des
  modes de la règle.
- Une étape est validée si **ses 2 réponses sont justes**. Le test suit l'ordre du parcours
  et **s'arrête à la première erreur**.
- Une étape validée est marquée acquise **sans créer de données de répétition espacée**.
  Son pourcentage affiché reste donc à 0 %, mais elle compte pour 100 % dans le pourcentage
  global. Un second test ne retire aucune étape déjà validée.

### 44. Bouton « Continuer » ☐ (`src/core/nextActivity.js`)

1. Une étape acquise qui a **10 éléments ou plus à réviser** est révisée en premier.
2. Sinon, on avance dans la première étape « en cours », à défaut la première « à faire ».
   Les révisions dues ne passent pas systématiquement en premier : avec la répétition espacée
   actuelle, un élément de niveau 0 ou 1 est presque toujours à réviser, et les séries
   mêlent déjà nouveautés et révisions (décision 24).
3. Si tout est acquis, on révise l'étape qui a le plus d'éléments à réviser.
4. Sinon, « Tout est à jour ».

Exercice ouvert pour chaque étape :

- **Lettres, harakāt** : découverte de l'élément suivant tant que moins de 4 sont découverts
  ou que les révisions dues restent sous 5, reconnaissance ensuite.
- **Mots** : lecture guidée.
- **Règles, grammaire** : explication de la prochaine règle jamais vue, puis le premier mode
  de la règle la plus fragile.

**v10** : le choix de l'étape (points 1 à 4) ne change pas, mais « Continuer » lance désormais
une leçon courte sur cette étape (décision 77) au lieu d'ouvrir l'exercice ci-dessus. Les
exercices eux-mêmes restent accessibles depuis « Pratiquer ».

### 45. Positionnement et ouverture de la lecture ☐ (`src/core/unlocks.js`)

La lecture (et donc la grammaire) s'ouvre aussi quand l'étape des harakāt a été validée par
le test de positionnement, sans que les signes aient été « découverts » dans l'application.
Les autres règles de déblocage sont inchangées.

### 46. Pourcentage global ☐

C'est la moyenne des étapes disponibles, **chacune comptant pareil**, et non le nombre
d'éléments (sinon les 35 mots pèseraient près de quatre fois plus que les 9 règles).

## Version 5 : progression et pratique

### 47. « Revoir les erreurs » : entrée et sortie de la liste ☐ (`src/core/mistakes.js`)

- Une **mauvaise réponse** met l'élément dans la liste (ou remet sa série à zéro s'il y est
  déjà).
- Il en **sort après 2 bonnes réponses d'affilée** (`MISTAKE_EXIT_STREAK`).
- Collections concernées : **lettres, harakāt et mots** (`MISTAKE_COLLECTIONS`). Les règles de
  grammaire n'y sont pas : une règle ratée se retravaille par ses exercices.
- La liste est enregistrée dans la progression (`mistakes`), indépendamment du niveau de
  répétition espacée, qui continue de fonctionner comme avant.

### 48. Liste de départ après la migration v4 → v5 ☐ (`initialMistakes`)

La v4 ne gardait pas l'historique des réponses, seulement les compteurs et le niveau. La liste
de départ contient donc les éléments **ratés au moins une fois et encore au niveau 1 ou
moins**. C'est une approximation : une erreur ramène le niveau à 1 au plus, et chaque bonne
réponse le fait monter de 1. Un élément raté puis réussi une seule fois peut donc ne pas y
figurer.

### 51. Lecture libre et « revoir les erreurs » : accès et présentation ☐

- **Lecture libre** (`#/lecture/libre`, page Lecture) : al-Fātiḥa 1 à 6 seulement (le verset 7
  n'est pas encore dans le contenu), en graphie ʿUthmānī, sans exercice ni note. Elle est
  ouverte à tous, sans condition de déblocage, comme l'écran al-Fātiḥa. L'étape « Lire des
  versets » du parcours reste « bientôt disponible » : faut-il l'ouvrir maintenant ?
- **Revoir les erreurs** : bouton sur l'accueil quand au moins un élément est à revoir.
  Séries de 10 questions au plus, dans l'ordre de priorité de la décision 47 (d'abord les
  éléments sans bonne réponse depuis l'erreur, puis les plus anciennes erreurs). Chaque
  question reprend l'exercice habituel : reconnaître la lettre, reconnaître le signe, choisir
  la bonne lecture du mot. Une note personnelle éventuelle s'affiche sous la question.
- **Notes personnelles** : sur les fiches des lettres, sur les mots (lecture guidée, dictée,
  révision des erreurs), 300 caractères au plus. Pas de note sur les signes ni sur les règles.

### 49. Graphie affichée : ʿUthmānī à l'écran, simplifiée pour l'étude ☐

- Les versets s'affichent en **graphie ʿUthmānī** (`textUthmani`) : liste et verset entier
  d'al-Fātiḥa, verset de la lecture mot par mot, exemples de grammaire tirés de versets.
- La **graphie simplifiée** (`text`) reste accessible sous chaque verset (« Graphie
  simplifiée », repliée). Elle reste aussi celle de la carte du mot dans la lecture mot par
  mot (avec la mention « Graphie simplifiée »), des notes et des exercices, rédigés pour elle.
- **À valider** : un débutant voit donc deux écritures du même mot (par exemple ٱلْحَمْدُ
  dans le verset et الْحَمْدُ sur la carte). Différences les plus visibles : l'alif de liaison
  (ٱ), le petit alif (ٰ) à la place d'un alif écrit (ٱلْعَـٰلَمِينَ), le petit wāw et le
  petit yā' (ۥ ۦ), le petit cercle sur l'alif muet (ا۟), le petit mīm (ۢ) avant un bā'.
- **Exemple de la règle du tanwīn** (112:4) : en ʿUthmānī, أَحَدٌۢ porte un petit mīm,
  lié à la lecture du verset suivant. Faut-il l'expliquer dans la note, ou garder la graphie
  simplifiée comme texte principal pour cet exemple ?
- Les **signes de pause** (ۚ ۖ ۗ ۛ ۜ…) sont séparés du mot par une espace dans le texte de
  Tanzil : ils s'affichent entre deux mots, et non au-dessus de la fin du mot comme dans
  certaines éditions imprimées. Aucun verset actuel n'en contient.
- **Police** : Amiri (déjà embarquée) contient tous les signes du texte ʿUthmānī de Tanzil.
  Vérifié à l'écran le 2026-11-10 : ۥ ۦ ۢ ۟ ۛ ۚ ۞ ۩, alif suscrit, alif de liaison.

### 50. Iʿrāb : champs, désinences et analyses de démonstration ☐ (`src/core/irab.js`)

- Chaque mot de la lecture mot par mot peut porter `irab` : `fonction` (texte libre),
  `desinence` (ḍamma, fatḥa, kasra, sukūn, tanwīn ḍamm, tanwīn fatḥ, tanwīn kasr ou mabnī),
  `statut` (« a_valider » / « valide ») et une `note` facultative. Affiché dans un encart replié
  sous le mot, avec la mention « à valider ».
- **Limite de la liste des désinences** : elle ne couvre que les voyelles. Les cas marqués par
  une lettre ne s'y décrivent pas : duel et pluriel externe masculin (ٱلْعَـٰلَمِينَ, majrūr
  par le yā'), « cinq noms », verbes aux cinq formes (nūn). Faut-il ajouter ces valeurs (yā',
  wāw, alif, ḥaḏf an-nūn…) ou un champ `cas` (marfūʿ, manṣūb, majrūr, majzūm) ?
- **3 analyses de démonstration**, toutes « a_valider », rédigées sans source :
  - 1:2 الْحَمْدُ : sujet de la phrase nominale (mubtadaʾ), marfūʿ, ḍamma ;
  - 1:4 الدِّينِ : complément du nom (muḍāf ilayhi) de « yawmi », majrūr, kasra, avec la
    remarque que la kasra ne se prononce pas en pause ;
  - 1:6 الصِّرَاطَ : second complément d'objet du verbe « ihdi », manṣūb, fatḥa.
- Les termes français (« cas sujet », « cas direct », « cas indirect ») sont à confirmer.
- `npm run check:content` liste les analyses encore « a_valider » (`--strict` échoue).

## Version 6 : bases des lettres et des voyelles

Tout le contenu de la v6 est marqué « à valider » (`validation.status`), y compris les règles
nouvelles. La mention « non vérifié » s'affiche sur chaque fiche, leçon et exemple.

### 52. Lettres solaires et lunaires ☐ (`src/data/sunMoon.json`, `src/core/basics/sunMoon.js`)

- **La règle existait déjà en v3** (règles de grammaire `article_sun` et `article_moon`,
  `core/grammar/article.js`). La v6 la présente une seconde fois dans le module Alphabet,
  lettre par lettre, et réutilise la même liste (`SUN_LETTERS`) : un test vérifie que les deux
  concordent. Faut-il garder les deux présentations, ou renvoyer de l'une à l'autre ?
- **Solaires** : ت ث د ذ ر ز س ش ص ض ط ظ ل ن. **Lunaires** : ا ب ج ح خ ع غ ف ق ك م ه و ي.
- **L'alif compte parmi les lunaires**, avec la note qu'en début de mot il porte toujours une
  hamza (أ, إ). Toutes les formes de la hamza (ء أ إ ؤ ئ آ) sont classées lunaires.
- **Repère donné** : les solaires se prononcent avec la pointe de la langue, comme le lām
  (repris de la décision 29).
- Le lām reste écrit devant une solaire ; seule la prononciation change.

### 53. Exemples des lettres solaires et lunaires ☐ (`sunMoon.json → letters[].example`)

- Un nom par lettre, **relevé dans le vocabulaire coranique** et cité sous sa forme de
  dictionnaire (indéfini, tanwīn), **et non tel qu'il figure dans le verset** :
  `quran.verbatim: false`, avec une référence indicative (ex. شَمْسٌ → 91:1).
- **Références à vérifier une à une** : elles ont été choisies sans téléchargement du texte de
  Tanzil. Exemples retenus : 103:2, 90:1, 95:1, 2:22, 78:7, 1:2, 114:4, 1:4, 15:9, 13:13, 95:1,
  86:1, 91:1, 2:3, 1:7, 86:1, 2:257, 103:1, 2:3, 89:1, 91:2, 2:2, 92:1, 59:23, 2:257, 27:20,
  114:4, 93:9.
- **Pour citer les versets eux-mêmes**, il faudra les importer depuis Tanzil, comme le texte
  ʿUthmānī (`npm run import:uthmani`), et non les saisir.
- Cas particuliers : ḍād a pour exemple ضَالِّينَ (pluriel sans tanwīn) ; lām a اللَّيْلُ,
  où le lām de l'article s'assimile au lām du mot.
- La forme définie et sa translittération ne sont pas saisies : elles sont calculées par
  `addArticle` (v3), puis vérifiées par les tests.

### 54. Exercices solaires / lunaires ☐ (`#/alphabet/solaires/…`)

- **Classement** : un nom sans article, deux boutons « Lettre solaire » / « Lettre lunaire »,
  toujours dans le même ordre. Mots tirés des exemples de `sunMoon.json` et des 38 noms de la
  grammaire (v3).
- **Transformation**, en deux étapes : choisir la forme écrite avec ال (4 propositions,
  erreurs typiques de la v3), puis la prononciation. La question n'est réussie que si les deux
  réponses sont justes.
- **Prononciations erronées proposées** : lām prononcé devant une solaire (al-šamsu), tanwīn
  conservé (aš-šamsun), lām effacé sans doublement (a-šamsu), lām prononcé et lettre doublée ;
  pour une lunaire : assimilation (aq-qamaru), tanwīn conservé, lām oublié, article oublié.
- Réponses enregistrées dans la collection `sunMoon`, sur la première lettre du mot.
- Déblocage : le classement dès 4 lettres découvertes ; la transformation avec la lecture
  (fatḥa, ḍamma, kasra, sukūn découverts).

### 55. La hamza ☐ (`src/data/hamza.json`, `#/alphabet/hamza`)

- Présentée à part, **hors des 28 lettres** (la décision 2 l'annonçait pour plus tard). Elle
  n'entre pas dans le pourcentage de l'étape « Les lettres ».
- 5 formes : ء (seule), أ, إ, ؤ, ئ. **Formes qui n'existent pas**, affichées « — » :
  ء, ؤ, ئ en début de mot (la hamza initiale est toujours sur alif) ; إ ailleurs qu'en début
  de mot. Seule ئ se lie à la lettre suivante.
- Translittération ʾ ; **non notée en début de mot** (arḍun, īmānun), comme dans `nouns.json`.
- Le choix du support renvoie à la règle de grammaire « hamza » (v3), sans la répéter.
- Exemples : سَمَاءٌ, أَبٌ, إِيمَانٌ, مُؤْمِنٌ, بِئْرٌ.

### 56. Exemple de chaque lettre ☐ (`alphabet.json → letters[].example`)

- Champ ajouté aux 28 lettres, **sans modifier aucun autre champ**. Un nom courant, au
  nominatif indéfini (tanwīn), qui commence par la lettre, sauf l'alif (بَابٌ, alif au
  milieu) : `position` vaut « initial » ou « medial ».
- **Avant la v6, aucune lettre n'avait d'exemple.** `npm run check:content` liste désormais
  toute lettre à laquelle il manque une forme, un nom, la prononciation ou l'exemple
  (`core/basics/letterAudit.js`) ; le test de `alphabet.json` échoue dans ce cas.
- Sens à relire, notamment : غُرَابٌ (corbeau), هِلَالٌ (croissant de lune), ظِلٌّ (ombre).

### 57. Sons proches ☐ (`src/data/soundPairs.json`, `src/core/basics/soundPairs.js`)

- 8 paires : ص/س, ض/د, ط/ت, ظ/ذ, ح/ه, ع/ء, ق/ك, ث/س.
- **Repères d'articulation** rédigés par le projet, approximatifs : à faire confirmer (lieu
  d'articulation, emphase, comparaisons avec le français et l'anglais).
- **Paires minimales** (deux mots qui ne diffèrent que par la lettre) : صَيْفٌ / سَيْفٌ,
  ضَرْبٌ / دَرْبٌ, طِينٌ / تِينٌ, ظَلَّ / ذَلَّ, نَحْرٌ / نَهْرٌ, عَمَلٌ / أَمَلٌ,
  قَلْبٌ / كَلْبٌ, ثَمَرٌ / سَمَرٌ. Sens à relire (en particulier ظَلَّ « il est resté »,
  ذَلَّ « il s'est humilié », سَمَرٌ « une veillée »).
- **Exercice** : 2 propositions, ou 3 quand une lettre de la paire est aussi confondue avec
  une autre (ص / س reçoit ث, et ث / س reçoit ص).
- **Sans audio** (aucun fichier fourni, décision prise au moment du plan) : l'exercice
  se fait par la lecture. On lit la translittération (ṣayfun) et on retrouve le mot arabe
  dans la paire minimale. Le repère d'articulation est donné après chaque réponse. Le
  mode « à l'oreille » s'active seul, paire par paire, quand les fichiers audio des deux
  lettres existent. En développement, les fichiers provisoires de l'alphabet suffisent pour 7
  paires ; ع/ء reste en lecture (pas d'audio de la hamza).
- Dans « Revoir les erreurs », une paire ratée revient sous forme de lecture : quel est le
  bon mot de la paire minimale ?

### 58. Voyelles longues : lettres et signes ☐ (`src/data/vowelLessons.json`)

- **Alif** : jamais consonne ; allonge le « a » après une fatḥa, ou porte la hamza.
- **Wāw et yā'** : consonnes quand ils portent une voyelle (وَلَدٌ, يَدٌ) ou un sukūn après
  une fatḥa (diphtongues : قَوْلٌ, بَيْتٌ) ; voyelles longues sans signe après ḍamma ou kasra
  (نُورٌ, دِينٌ).
- **« Quand elles sont signes »** : interprété comme l'alif suscrit (هٰذَا, ذٰلِكَ), le petit
  wāw (لَهُۥ) et le petit yā' (بِهِۦ) du texte ʿUthmānī. À confirmer : est-ce bien ce qui
  est attendu, et faut-il les montrer dès ce stade ?
- Paires brève / longue : ka / kā, ku / kū, ki / kī (calculées à partir de `harakat.json`),
  et deux paires de mots : كَتَبَ / كَاتِبٌ, مَلِكٌ / مَالِكٌ.

### 59. Signes d'appui ☐ (`vowelLessons.json → supportSigns`)

- **Sukūn** : exemples en fin de mot, مِنْ et قُلْ.
- **Shadda** : رَبِّ (rab-bi) et الشَّمْسُ, avec un renvoi aux lettres solaires.
- **Tanwīn** : les trois sur le même nom (كِتَابٌ, كِتَابًا, كِتَابٍ). Le sens donné à
  كِتَابًا (« complément ») et كِتَابٍ (« d'un livre ») simplifie les cas : à relire.
- Les signes d'appui sont déjà suivis dans la collection `harakat` depuis la v2 : la v6 n'a
  pas créé de collection pour eux.

### 60. Exercices des voyelles ☐ (`src/core/basics/vowels.js`, `vocalization.js`)

- **Identifier et lire** : une lettre avec fatḥa, ḍamma ou kasra. On choisit d'abord la
  voyelle, puis sa lecture ; la question n'est réussie que si les deux réponses sont justes.
  Pour une syllabe longue (kā…), une seule étape, et la syllabe de même timbre et d'autre
  longueur est toujours proposée. Lettres supports : celles déjà découvertes (au moins 4),
  l'alif exclu.
- **Dictée des voyelles** : on lit (ou on écoute, quand l'audio existera) un mot, on voit ses
  lettres, et on choisit le signe de chacune parmi 4 propositions de la même famille
  (voyelles et sukūn ; shadda ; tanwīn). Les lettres de prolongation sont données.
  La dictée visuelle de la v2 reste inchangée.
- **Erreurs fréquentes** : un mot avec une seule erreur. On désigne la lettre fautive, puis
  on choisit le bon signe. **Erreurs proposées** : voyelle brève remplacée par une autre,
  sukūn remplacé par une voyelle, shadda oubliée, tanwīn oublié ou remplacé par un autre.
  L'erreur la plus typique (shadda ou tanwīn oubliés) sort une fois sur deux.
- **Effet sur le parcours** : ces exercices enregistrent leurs réponses dans les collections
  `harakat` (identifier et lire) et `words` (dictée, erreurs fréquentes). Ils font donc
  évoluer le pourcentage des étapes « Les harakāt » et « Lire des mots », comme les
  exercices de la v2.
- La **lecture guidée** (décomposer un mot lettre par lettre, puis le lire d'un trait)
  existait déjà en v2 : elle n'a pas été refaite.

### 61. Progression v6 ☐ (`src/core/progress.js`, `src/core/migrations.js`)

- Deux collections : `sunMoon` (une entrée par lettre, 28) et `soundPairs` (une par paire,
  8). Elles entrent dans « Revoir les erreurs » (même règle qu'en décision 47).
- **Pas de nouvelle étape dans le parcours**, pour ne pas faire baisser le pourcentage global
  des progressions existantes. Ces deux collections ne comptent pas dans le pourcentage.
- La migration v5 → v6 conserve tout et ajoute les deux collections vides. La liste de départ
  de la migration v4 → v5 reste calculée sur les lettres, signes et mots seulement.

## Version 7 : lecture, écoute et révision

### 62. Lecture pas à pas sans audio ☐ (`src/core/readAlong.js`)

- Aucun audio de récitateur ni minutage n'est fourni : la surbrillance avance seule. Durée
  d'un mot à 1× : 280 ms par lettre, 700 ms au moins (`STEP_MS_PER_LETTER`, `STEP_MIN_MS`),
  divisée par la vitesse (0,5× double la durée). Ce rythme est arbitraire : ce n'est **pas**
  une récitation, et il ne tient compte ni des voyelles longues ni des règles de tajwīd. Un
  avertissement le dit à l'écran.
- **Compteur de répétitions** : il compte chaque passage lu en entier (avec ou sans boucle).
  Il n'est remis à zéro que par le bouton « Remettre à zéro », pas en changeant de passage.
- Un passage se choisit en touchant son premier puis son dernier mot.

### 63. Minutage des mots ☐ (`fatiha.json → words[].timing`, `wordTimings`)

- Quand l'audio d'un verset existera, la surbrillance suivra le temps de lecture : il faudra
  le minutage de chaque mot pour **ce récitateur et cet enregistrement**. Source, récitateur et
  licence sont à choisir (`wordTimings`), comme pour l'audio lui-même.
- Un mot touché est alors lu dans l'audio du verset, du début à la fin de son minutage. Les
  chemins `words[].audio` (placeholders) sont réservés à des fichiers mot par mot, non utilisés
  pour l'instant.

### 64. Enregistrements personnels ☐ (`src/core/recordings.js`, `components/recorder.js`)

- Rangés dans IndexedDB, sur l'appareil seulement ; jamais envoyés, jamais exportés dans le
  fichier JSON (trop volumineux). Un par verset : un nouvel essai remplace l'ancien.
- Durée maximale : 3 minutes. Suppression avec confirmation.
- **Aucune évaluation** de la prononciation : l'écran le dit.

### 65. Champ « vérifié » ☐

Le cahier des charges demande un champ `verifie` (nom, date) sur les entrées coraniques et les
règles. Le champ `validation` (`status`, `reviewedBy`, `date`) existe déjà sur toutes ces
entrées et déclenche déjà la mention « non vérifié » : il est réutilisé tel quel (choix validé
avant la phase 1).

### 66. Accord : désinence selon la fonction ☐ (`src/data/grammar/irabAccord.json`, `core/grammar/accord.js`)

- Cinq fonctions : sujet d'une phrase nominale (mubtadaʾ) et sujet d'un verbe (fāʿil) →
  marfūʿ, ḍamma ; complément d'objet direct (mafʿūl bihi) → manṣūb, fatḥa ; nom après une
  préposition (majrūr bi-ḥarf) et complément du nom (muḍāf ilayhi) → majrūr, kasra.
- **Simplification** : seulement les 29 noms singuliers à déclinaison complète de
  `nouns.json`, à la forme définie. Ni duel, ni pluriel régulier, ni diptote, ni tanwīn.
  Les formes ne sont pas saisies : elles sont calculées à partir de la forme définie.
- Le mot est montré sans sa voyelle finale ; on choisit parmi ses trois formes.
- La traduction affichée vient de `nouns.json` (« une âme ») alors que le mot est défini
  (« l'âme ») : à reformuler ?
- Termes français : « cas sujet », « cas direct », « cas indirect » (déjà signalés en
  décision 50).

### 67. Modes du verbe ☐ (`src/data/grammar/verbMoods.json`, `core/grammar/verbMoods.js`)

- Règle présentée : indicatif (ḍamma, nūn conservé), subjonctif après an, lan, kay, ḥattā
  (fatḥa, nūn supprimé), jussif après lam, lā de l'interdiction, li de l'ordre, in
  conditionnel (sukūn, nūn supprimé, voyelle longue raccourcie). Le lā de simple négation ne
  change pas le mode (18:60, lā abraḥu).
- **17 verbes** choisis par le projet, dans 10 versets : 1:5 (×2), 2:3, 2:24 (×2), 3:92
  (×3), 18:60 (×2), 20:91 (×2), 90:5 (×2), 96:14, 112:3 (×2). À relire un par un : mode,
  particule, signe.
- **Contrôle automatique** : pour chaque verbe, le projet donne sa position, ses lettres et le
  signe de fin attendu ; ils sont comparés au texte importé de Tanzil. Un verbe qui ne
  correspond pas reste fermé, et l'import le signale. Ce contrôle a déjà écarté 112:4
  (يَكُن : Tanzil n'écrit pas de sukūn, le nūn s'assimile au lām suivant), et 90:8 pour
  la même raison (نَجْعَل لَّهُ).
- **L'exercice reste fermé** tant que les trois modes ne sont pas représentés, c'est-à-dire
  jusqu'à l'import des versets (`npm run import:verses`, voir README). Seuls les deux verbes de
  1:5 (indicatif) sont déjà disponibles.

### 68. Iʿrāb des mots des exemples ☐ (`rules.json → examples[].wordsIrab`)

- 8 analyses ajoutées, toutes « a_valider », rédigées sans source :
  - 112:4 : كُفُوًا, attribut de kāna placé avant son sujet, manṣūb (tanwīn fatḥ) ;
    أَحَدٌ, sujet de kāna placé après, marfūʿ (tanwīn ḍamm) ;
  - 2:43 : الصَّلَاةَ et الزَّكَاةَ, compléments d'objet, manṣūb (fatḥa) ;
  - 15:9 : الذِّكْرَ, complément d'objet, manṣūb ;
  - 91:2 : الْقَمَرِ, coordonné à aš-šamsi du verset 1, majrūr (kasra) ;
  - 3:2 : اللَّهُ, sujet de la phrase nominale, marfūʿ ;
  - 55:46 : مَقَامَ, complément d'objet de ḫāfa, manṣūb.
- Un test vérifie que la désinence annoncée se lit bien à la fin du mot dans le texte Tanzil.
- Affichage : sous l'exemple, chaque mot annoté avec son encart replié (comme pour al-Fātiḥa).

### 69. Versets importés pour les exercices ☐ (`src/data/verses.json`)

- 8 versets à importer : 2:3, 2:24, 3:92, 18:60, 20:91, 90:5, 96:14, 112:3. Aucun premier
  verset de sourate (Tanzil y ajoute la basmala).
- Même source et mêmes options que pour al-Fātiḥa (textes « Simple » et « Uthmani » 1.1). Le
  texte n'est jamais saisi : `npm run import:verses` le copie tel quel, avec son empreinte, la
  source et la date. Un test vérifie ensuite qu'il n'a pas été retouché.

### 70. Journal d'activité et statistiques ☐ (`src/core/activity.js`, `#/statistiques`)

- Calculés sur l'appareil, sans aucun envoi. Pour chaque jour : mots lus, versets travaillés,
  temps d'écoute.
- **Mot lu** : chaque réponse à un exercice sur un mot (lecture guidée, dictées, erreurs
  fréquentes…). Un même mot lu deux fois compte deux fois.
- **Verset travaillé** : verset relu (« Bien lu » / « À revoir »), mémorisé ou marqué comme lu
  en lecture libre. Compté une fois par jour et une fois par semaine.
- **Temps d'écoute** : lecture d'un audio, ou lecture pas à pas d'un verset (même sans son,
  tant qu'aucun récitateur n'est fourni). Moins d'une seconde : ignoré.
- **Avant la v8**, seule la dernière lecture de chaque mot était gardée : le journal est
  reconstitué à partir de ces dates. Les semaines anciennes sont une estimation basse. 400
  jours sont gardés.

### 71. Carnet de révision ☐ (`src/core/notebook.js`, `#/carnet`)

- Mots (collection `words`, déjà en répétition espacée) et versets (nouvelle collection
  `verses`), avec la date de dernière lecture et la prochaine échéance.
- Après une lecture (écran « Écouter et répéter »), l'apprenant indique « Bien lu » ou « À
  revoir » : même règle de répétition espacée que pour les lettres et les mots.
- Un verset marqué comme lu en lecture libre, mais jamais évalué, est à relire tout de suite.
  À la migration, un verset déjà lu entre au carnet comme lu une fois, à sa date.
- Ordre des éléments dus : d'abord ceux qui ont une note, puis les plus faibles, puis les
  plus anciens.

### 72. Notes de prononciation prioritaires ☐ (`notedWordIds`)

- Les notes existantes (sur une lettre ou un mot, depuis la v5) servent de notes de
  prononciation ; aucun nouveau champ.
- Un mot noté, ou un mot qui contient une lettre notée, **ouvre la série** dans la lecture
  guidée, la dictée visuelle, la dictée des voyelles et les erreurs fréquentes, s'il a déjà été
  vu. Une note n'introduit pas de mot nouveau.

### 73. Mode mémorisation ☐ (`src/core/memorize.js`, `#/lecture/memoriser/…`)

- Un mot de plus masqué à chaque tour, **de la fin vers le début** (le début du verset sert
  d'appui). L'autre ordre existe dans le code mais n'est pas proposé à l'écran.
- Un mot masqué se dévoile si on le touche. Au dernier tour (tout masqué), l'apprenant dit
  s'il a récité sans aide ; un mot dévoilé compte comme une aide (« À revoir »).

### 74. Sécurité des données ☐ (`src/core/backup.js`, `src/core/storageQuota.js`)

- **Format de fichier 2** : `formatVersion: 2`, la liste de ce que contient le fichier
  (`contents`) et ce qu'il ne contient pas (`notIncluded` : les enregistrements audio). Les
  fichiers sans numéro (format 1, exportés de la v5 à la v7) restent acceptés et sont migrés.
  Un format plus récent est refusé avec un message qui demande de mettre l'application à jour.
- **Messages d'erreur** : une progression abîmée est refusée en nommant la partie en cause
  (« notes personnelles », « carnet de révision », « journal d'activité »…).
- **Sauvegarde automatique** : la progression est enregistrée dans le navigateur à chaque
  changement (réponse, note, verset relu, préférence…), comme avant. Elle ne l'est plus quand
  rien n'a changé. L'écran Sauvegarde affiche l'heure du dernier enregistrement.
- **Alerte de stockage** : bandeau en haut de chaque écran à partir de 80 % (avertissement),
  95 % ou après un enregistrement raté (critique), avec un bouton « Exporter maintenant ».
  Limite comptée : 5 millions de caractères, valeur prudente (la vraie limite n'est pas
  lisible : le navigateur intégré à l'application Claude en a accepté plus de 12 millions le
  2026-11-13 ; Safari et Firefox sont autour de 5 Mo). L'estimation globale du navigateur
  (enregistrements audio compris) est aussi prise en compte. Le bandeau peut être masqué
  pour la session ; il revient si la situation s'aggrave.
- **Copies de sécurité** : l'écran Sauvegarde liste les copies gardées avant chaque mise à jour
  et avant le dernier import, avec leur taille, et permet de les supprimer (après
  confirmation) pour libérer de la place.

### 75. Confort de lecture ☐ (`src/core/preferences.js`, `src/core/shortcuts.js`, `#/reglages`)

- **Thème** : « Comme l'appareil » (par défaut), « Clair » ou « Sombre », choisi dans
  Réglages (⚙ en haut à droite). Le thème sombre reprend les couleurs déjà prévues (contraste
  AA visé).
- **Taille du texte arabe** : de 85 % à 175 %, dans Réglages ou par A− / A+ sur l'écran
  « Écouter et répéter ». Elle s'applique à tout le texte arabe des écrans (pas à l'en-tête ni
  à la barre du bas). Les 4 formes d'une lettre passent sur 3 puis 2 colonnes quand le texte
  est agrandi. Vérifié sans débordement à 175 % sur un écran de téléphone (375 px).
- Thème et taille sont rangés dans les préférences de la progression (exportées avec elle),
  sans changement de format : une progression qui ne les a pas utilise les valeurs par défaut.
- **Raccourcis clavier** (ordinateur), dans « Écouter et répéter » : Espace (lecture ou
  pause), → ou N (verset suivant), ← ou P (verset précédent), R (répétition en boucle) ; dans
  « Lecture libre » : verset suivant et précédent. **À valider** : → mène au verset suivant,
  comme les boutons de l'écran, bien que le texte arabe se lise de droite à gauche.
  Ignorés pendant une saisie ; l'aide n'apparaît que sur un appareil avec souris.

## Version 9 : maîtrise des mots

### 76. Maîtrise d'un mot ☐ (`src/core/wordMastery.js`)

- **Trois états**, distincts de « vu » et de « réussi une fois » : « Pas encore vu », « En
  cours », « Maîtrisé ». Ils sont calculés à partir de l'**historique réel** des réponses
  (juste / faux, avec leur date), pas d'un compteur.
- **Maîtrisé** : au moins **3 bonnes réponses depuis la dernière erreur**
  (`MASTERY_CORRECT_ANSWERS`), réparties sur **au moins 2 jours différents**
  (`MASTERY_MIN_DAYS`, date locale). Trois bonnes réponses le même jour ne suffisent pas, quel
  que soit leur nombre.
- **Une erreur** (dans n'importe quel exercice sur le mot : lecture guidée, dictée, dictée des
  voyelles) remet le compte à zéro : le mot redescend « en cours ».
- **Auto-évaluation** : « Je le connais » rend le mot maîtrisé tout de suite, jusqu'à la
  prochaine erreur ; « Je ne le connais pas encore » remet le compte à zéro, comme une erreur.
  Elle est enregistrée dans l'historique, mais **ne change pas la répétition espacée** (niveau,
  échéance), ni « Revoir les erreurs », ni le journal d'activité. Un mot jamais vu déclaré
  connu est maîtrisé sans entrer dans les révisions.
- **Indépendant du niveau** de répétition espacée (décision 8). Le pourcentage du parcours et
  l'indicateur des pages de module restent calculés sur le niveau ≥ 4 (décision 40) : un mot
  peut donc compter comme « maîtrisé » dans l'indicateur et apparaître « en cours » dans la
  liste. **À valider** : garder deux mesures, ou faire suivre l'indicateur au nouvel état
  (ce qui changerait le parcours).
- **Migration v8 → v9** : l'historique part vide, rien n'est inventé (même principe que la
  décision 48). Les mots déjà découverts apparaissent « en cours » jusqu'à ce que de nouvelles
  réponses (ou une auto-évaluation) les fassent avancer.
- **Affichage** : dans la lecture guidée (après la découverte d'un mot et après chaque réponse,
  puis sur l'écran de résultat avec un récapitulatif sur les 35 mots), dans « Écouter et
  répéter » (un trait de couleur sous chaque mot ; le mot touché s'affiche avec
  l'auto-évaluation) et sur la page Lecture (couleur des mots).
- **Mots d'al-Fātiḥa** : 5 mots sont reliés à un mot du vocabulaire (`fatiha.json →
words[].wordId`) et partagent son état : الرَّحِيمِ (1:1 et 1:3) → raḥīmun, رَبِّ → rabbi,
  نَعْبُدُ → naʿbudu, الصِّرَاطَ → ṣirāṭun. الدِّينِ n'est **pas** relié à dīnun : le
  vocabulaire le traduit par « une religion », le sens n'est pas celui du verset. Les autres
  mots sont suivis à part, par leur position dans le verset ; comme il n'y a pas encore
  d'exercice sur eux, seule l'auto-évaluation les fait avancer. **À valider** : les liens
  (même mot, même sens ?).
- 50 événements gardés par mot (les plus récents).

## Version 10 : parcours et leçons courtes

Refonte de la présentation et de la navigation. La répétition espacée, les états des étapes,
les déblocages et le contenu ne changent pas.

### 77. Leçon courte ☐ (`src/core/lesson.js`, `src/core/lessonQuestions.js`, `#/lecon`)

- « Continuer » lance une leçon sur l'étape choisie par la décision 44. Toucher une étape
  ouverte de la carte lance une leçon sur cette étape (`#/lecon/<étape>`).
- **Taille : de 5 à 8 éléments** (`LESSON_MIN_ITEMS`, `LESSON_MAX_ITEMS`) : les nouveautés
  prévues plus les révisions dues, ramenées entre 5 et 8. Les éléments sont tirés par
  `planSession` (décision 24) : 2 nouveautés au plus, sauf au début où la leçon est surtout
  faite de nouveautés.
- **Une nouveauté est présentée (fiche), puis interrogée une fois en fin de leçon**, et cette
  réponse est notée normalement. C'est un **changement par rapport à la décision 24**, où un
  mot nouveau entrait dans les révisions sans être noté : sans cela, les premières leçons
  n'auraient aucune question. La lecture guidée (`#/lecture/guidee`) garde l'ancienne règle.
- **Questions** : celles des exercices existants, à choix multiple : reconnaître une lettre,
  reconnaître un signe, lire un mot, question de grammaire dans un des modes de la règle
  (tiré au hasard, comme au test de positionnement). La lecture en pause est posée en une
  seule étape (lecture en pause seulement), et non en deux comme dans son exercice.
- **Fiches** : une version courte, sur un seul écran, des fiches de découverte (pour un mot :
  sa lecture qui s'allonge lettre par lettre, puis le mot entier).
- **Retour immédiat** : juste ou faux, la bonne réponse et le texte arabe vocalisé ; pour un
  mot, sa lecture, son sens et son état de maîtrise.
- **Étape de moins de 5 éléments** (« Grammaire », 3 règles) : les mêmes éléments reviennent,
  avec d'autres questions, pour atteindre 5.
- **Lecture pas encore ouverte** (décisions 23 et 45) : une leçon sur les mots ou la grammaire
  porte d'abord sur les signes qui manquent (fatḥa, ḍamma, kasra, sukūn).
- **Fin de leçon** : trois groupes, chaque élément dans un seul. « Ratés » : au moins une
  erreur dans la leçon. « Acquis » : pour un mot, « maîtrisé » d'après son historique
  (décision 76) ; pour une lettre, un signe ou une règle, niveau 4 ou plus (décision 8).
  « En cours » : le reste.
- **« Réviser les … ratés »** : une mini-session sur ces seuls éléments, sans fiche. Ses
  réponses sont enregistrées comme les autres et remplacent celles de la leçon dans le bilan.
- Pendant la leçon, la barre du bas est masquée ; un bouton permet de quitter (après
  confirmation). Les réponses déjà données restent enregistrées.

### 78. Série de jours d'affilée ☐ (`src/core/streak.js`)

- Nombre de jours consécutifs avec **au moins une leçon terminée**. Une leçon quittée en
  route et la mini-session des ratés ne comptent pas ; plusieurs leçons le même jour comptent
  pour un seul jour.
- Tant que la leçon du jour n'est pas faite, la série d'hier reste affichée : elle n'est
  perdue qu'après une journée entière sans leçon.
- Jours de calendrier, à l'heure locale : le changement d'heure ne casse pas la série.
- **Donnée** : le journal d'activité compte les leçons terminées de chaque jour
  (`activity[jour].lessons`, migration v9 → v10). Les jours passés en comptent 0 : la série
  repart de zéro, rien n'est inventé. La série elle-même n'est pas enregistrée, elle est
  recalculée. Le journal garde 400 jours (décision 70) : la série ne peut pas dépasser 400.
- **Pas de points, pas de classement, pas d'objectif chiffré.** La série n'ouvre rien et ne
  change aucun calcul : la mesure principale reste la maîtrise.

### 79. Carte du parcours ☐ (`src/core/pathwayMap.js`, `src/views/dashboard.js`)

- L'accueil est une carte verticale des 6 étapes (7 depuis la v11, décision 39), avec les états de la
  décision 42 et le pourcentage global de la décision 46, inchangés.
- **Étape verrouillée** : la carte dit ce qu'il faut faire pour l'ouvrir, avec le seuil de
  l'étape à acquérir et le pourcentage actuel (« atteignez 80 % de maîtrise dans « Les
  harakāt » (vous en êtes à 45 %) »).
- **« Lire des versets »** reste non notée (décision 39). Sur la carte, elle est verrouillée
  tant que « Règles de lecture » n'est pas acquise, puis « Ouverte, non notée », avec un lien
  vers la lecture d'al-Fātiḥa. Elle ne compte toujours pas dans le pourcentage global. Ce
  verrou n'est qu'un guide : al-Fātiḥa reste accessible à tout moment depuis « Pratiquer ».
  **À valider** : la noter un jour avec le carnet de révision (« Bien lu ») ferait baisser le
  pourcentage global des progressions existantes.
- **Deux mesures pour les mots** : la barre de l'étape suit le niveau (décision 40) ; en
  dessous, le compte maîtrisés / en cours / pas encore vus suit l'historique (décision 76).
- L'accueil ne propose plus « Revoir les erreurs », le carnet, les statistiques, la
  sauvegarde ni la réinitialisation : voir la décision 80.

### 80. Pratiquer et navigation ☐ (`src/core/practice.js`, `src/main.js`)

- **Barre du bas : Parcours, Pratiquer, Réglages.**
- **Pratiquer** : Réviser (revoir les erreurs, carnet de révision), Lire et écouter
  (al-Fātiḥa, lecture libre, écouter et répéter), S'entraîner (dictée visuelle, lecture
  guidée), Tous les exercices (les pages Alphabet, Harakāt, Lecture, Grammaire, inchangées).
  Chaque entrée a une phrase qui dit à quoi elle sert ; ces phrases sont à relire.
- **Réglages** : thème, taille du texte, raccourcis, et « Ma progression » (statistiques,
  sauvegarde, test de positionnement, réinitialisation).
- Aucun écran n'est retiré et aucune adresse ne change : les anciens liens fonctionnent.

## Version 11 : nouveaux mots

### 81. 57 mots ajoutés et niveau 3 ☐ (`src/data/words.json`, `src/data/parcours.json`)

- **Choix** : des mots d'al-Fātiḥa, d'al-Ikhlāṣ, d'al-Falaq, d'an-Nās, d'al-ʿAṣr et
  d'al-Masad, puis des mots fréquents du Coran (particules, verbes, attributs). Les exclusions
  de la décision 19 s'appliquent toujours : Allāh, raḥmān, aḥad, ilāh, an-nās, ʿālamīn, yawm,
  ġayr, kawṯar, hāḏā… ne sont pas proposés.
- **Niveaux** (nombre de lettres, lettres de prolongation et alif muet compris) :
  - niveau 1, 2 à 3 lettres (34 mots ajoutés, 52 au total) : maʿa, lahu, qad, hum, mā, fī,
    ṯumma, šarrun, ḥaqqun ; waqaba, kasaba, ḥasada, falaqun, lahabun, ʿuqadun, ṣamadun ; bismi,
    naḥnu, yalid, yakun, ḥamdun, ʿabdun, ʿaṣrun, ḫusrun, ṣabrun, ḥablun, nafsun, qalbun,
    ḏikrun ; qāla, kāna, ḫāfa, mālun, nārun ;
  - niveau 2, 4 lettres (14 ajoutés, 31 au total) : mālikun, ġāsiqun, ḥāsidun, maqāmun,
    ḥakīmun, qadīrun, sabīlun, ġafūrun, ʿaḏābun, yaqūlu, ṣudūrun, yūlad, kufuwan, ḫannāsun ;
  - niveau 3, 5 lettres et plus (9) : qālū, kafarū, ʿamilū, maġḍūbun, waswāsun, yuwaswisu,
    ṣāliḥātun, nastaʿīnu, mustaqīmun.
- **Ordre** : les mots ajoutés suivent les anciens mots de leur niveau, du plus simple au plus
  difficile (deux lettres, voyelles brèves, sukūn, prolongation, shadda). La lecture guidée
  prend les mots nouveaux dans cet ordre : après les 18 mots du niveau 1 viennent les mots
  ajoutés du niveau 1, puis le niveau 2, puis le niveau 3. Aucune règle de déblocage nouvelle.
- **Points à relire** :
  - formes après lam, données seules : yalid, yūlad, yakun (traduites « engendrer (après lam) »,
    « être engendré (après lam) », « être (après lam) ») ;
  - mots isolés tirés d'une expression : bismi (bi + ismi, l'alif ne s'écrit pas), ʿuqadun
    (pluriel), ṣāliḥātun (« de bonnes œuvres ») ;
  - kufuwan est donné à l'accusatif, comme en 112:4 ;
  - toutes les traductions (formulations courtes, provisoires).
- **Références coraniques** (`quran`, `verbatim: false`) : chaque mot ajouté porte la
  référence qui a motivé son choix. `words.test.js` compare le squelette du mot (lettres sans
  signes) aux mots du verset quand ce verset est présent dans le projet (al-Fātiḥa 1 à 6,
  exemples de grammaire, versets importés). C'est le cas de 13 mots ajoutés : bismi 1:1,
  ḥamdun 1:2, mālikun 1:4, nastaʿīnu 1:5, mustaqīmun 1:6, yakun, lahu et kufuwan 112:4, naḥnu
  et ḏikrun 15:9, maʿa 2:43, ḫāfa et maqāmun 55:46. Les 44 autres références ont été données
  sans vérification possible dans le projet : **à valider** contre le texte de Tanzil.
- **Même identifiant que dans le lexique de grammaire** : nar (2:24), nafs (2:48), qalb
  (26:89), dhikr (15:9), avec la référence de `nouns.json`. maʿa a l'identifiant `maaa`, car
  `maa` est déjà pris par māʾun dans `nouns.json`.
- **Parcours** : l'étape « Lire des mots » garde la liste explicite des 35 mots d'origine
  (elle portait sur « tous les mots ») : son pourcentage et son seuil ne changent pas. Les
  57 mots forment l'étape **Mots du Coran** (`mots_coran`, seuil 80 %, 60 min estimées), qui
  ne demande que « Lire des mots » et n'est le prérequis d'aucune étape. Le test de
  positionnement compte 2 questions de plus. **Conséquence** : le pourcentage global
  (décision 46) baisse, car une étape disponible de plus compte pour 0 % tant qu'elle n'est pas
  commencée.
- **Exercices** : la dictée des voyelles connaît désormais shadda + ḍammatān (šarrun,
  ḥaqqun). Pour mā et fī, la lecture guidée propose aussi la lecture où la prolongation est
  oubliée (ma, fi). Les propositions des 35 anciens mots ne changent pas.
- **Aucune migration** : le format de `words.json` (version 1) ne change pas et les
  progressions n'enregistrent que des identifiants. Les 35 mots gardent les leurs.
- **Audio** : aucun fichier. Chaque mot a son chemin (`audio/mots/<id>.mp3`) et `audioMeta`
  « à renseigner » (docs/audio.md).
- **Statut** : source, licence et validation « à valider », comme les autres mots.

## Version 12 : comprendre le sens

### 82. Module « Comprendre » ☐ (`src/core/comprehension.js`, `src/data/comprehension/`, `#/comprendre`)

- **But** : comprendre le Coran, et non seulement le lire. Le module est séparé du parcours de
  lecture : il est ouvert dès le début (la translittération est toujours donnée), et ne change
  ni les étapes, ni leur pourcentage, ni le bouton « Continuer » de l'accueil.
- **Mots fréquents** (`lexicon.json`, 145 mots) : presque tous les mots les plus fréquents du
  Coran, présentés dans l'ordre de leur fréquence. Les verbes sont donnés au passé, « il a… » ;
  les noms sans tanwīn, comme dans un dictionnaire (différent de `words.json`, qui travaille la
  lecture des terminaisons).
- **Pourcentage de mots compris** : occurrences des mots compris ÷ 77 429 mots du Coran.
  Chaque mot du Coran est rattaché à une seule entrée, d'après son mot principal, toutes formes
  confondues. Reconnaître une forme conjuguée reste plus difficile que la forme apprise : ce
  pourcentage est un **ordre de grandeur**, pas une mesure de la compréhension des versets.
- **Compris** : niveau 2, soit deux bonnes réponses sans erreur ; une erreur fait redescendre.
  C'est moins exigeant que la maîtrise d'un mot (décision 76). **À valider.**
- **Questions** : quatre propositions ; les sens trop proches (champ `near`) ne sont jamais
  opposés. Un mot déjà répondu juste est aussi demandé du français vers l'arabe.
- **Sourates** : pour chaque verset, le sens d'un mot (non noté) puis celui du verset (noté).
- **Série de jours** : une série menée au bout compte comme une leçon (précise la décision 78).
- **Sources** : texte Tanzil « Uthmani » 1.1, repris du paquet npm quran-validator 1.3.0 ; les
  12 versets déjà importés depuis tanzil.net y ont la même empreinte SHA-256. Fréquences et
  racines : Quranic Arabic Corpus (version mustafa0x/quran-morphology).
- **À relire par un enseignant** : tous les sens (mots, morceaux, versets), les translittérations
  et les remarques, rédigés pour le projet. Ils ne remplacent ni une traduction de référence ni
  un tafsīr.

## Textes coraniques

**Tout texte coranique de l'application doit être vérifié avant publication.**

- **Al-Fātiḥa, versets 1 à 6** (`src/data/fatiha.json`, écran `#/lecture/fatiha`) ☐
  - **Texte arabe** : copié à l'identique depuis Tanzil.net, texte « Simple » version 1.1,
    licence CC BY 3.0. Il a été téléchargé le 2026-11-08 avec ces options :
    - sans signes de pause ;
    - avec tatwīl sous l'alif suscrit (الرَّحْمَـٰنِ).
  - Le texte n'est ni retouché ni normalisé : l'ordre Unicode des signes est celui de Tanzil.
    Un test compare l'empreinte SHA-256 de chaque verset à celle du fichier d'origine.
  - **À valider** : tout ce qui est rédigé par le projet.
    - Les translittérations, mot par mot, en lecture continue avec arrêt en fin de verset
      (« bismi llāhi r-raḥmāni r-raḥīm »). C'est un choix : on aurait pu donner chaque mot
      isolé (« allāhi »).
    - Le **sens** de chaque verset : une formulation provisoire, et non une traduction de
      référence. À remplacer par une traduction validée, en respectant ses droits d'auteur.
    - Les **notes** par mot, qui annoncent des notions pas encore enseignées : article
      assimilé ou non (lettres « solaires » et « lunaires »), alif de liaison, alif suscrit,
      hamza, diphtongue, arrêt en fin de verset.
  - Le statut de chaque verset est dans `validation.status` (« à valider » / « validé »).
    Un bandeau s'affiche tant qu'un verset n'est pas validé.
  - **Obligations de la licence Tanzil** : citer la source avec un lien vers tanzil.net
    (fait sur l'écran et dans le README) et conserver la notice de droits (champ
    `source.notice` du JSON).
  - Le verset 7, plus long, n'est pas inclus.
- **Texte ʿUthmānī (v5)** : Tanzil, texte « Uthmani » version 1.1, licence CC BY 3.0,
  téléchargé le 2026-11-10 (empreinte du fichier dans `fatiha.json → sourceUthmani`), avec
  signes de pause, sajda, rubʿ et tatwīl. Importé par `scripts/import-uthmani.mjs`, sans
  saisie ni retouche, pour al-Fātiḥa 1 à 6 et les 8 versets des exemples de grammaire. Un test
  compare chaque verset à l'empreinte calculée sur le fichier source. Statut : « à valider »,
  comme le reste (relire au moins une fois chaque verset contre un Muṣḥaf imprimé).
- **Exemples de la v3 tirés de versets** (`rules.json`, 8 versets) : 91:2, 1:1, 112:4, 1:2,
  2:43, 55:46, 3:2, 15:9.
  - Ils sont copiés à l'identique depuis le fichier Tanzil déjà téléchargé et protégés par
    une empreinte SHA-256.
  - Aucun premier verset de sourate n'a été retenu, sauf al-Fātiḥa. Le fichier de Tanzil
    ajoute la basmala au début de ces versets, et il aurait fallu la retirer, donc modifier
    le texte.
  - Statut : « à valider ».
- **Noms et pronoms de la v3** (`nouns.json`, `pronouns.json`) : ce sont des formes de
  dictionnaire, citées hors contexte, et non des citations. Ils sont marqués « à valider »,
  avec une référence coranique indicative.
- **Vérification automatique** : `npm run check:content` liste tous les textes coraniques
  encore « à valider » et tous les éléments sans licence validée. Avec `--strict`, la
  commande s'arrête en erreur, ce qui permet de bloquer une publication.
- **Mots d'origine coranique** dans `words.json` : par exemple naʿbudu, ṣirāṭun, raḥīmun.
  Ils sont présentés hors de leur contexte, sous une forme grammaticale simple : ce ne sont
  pas des citations.
- **Exemples de la v6** (`sunMoon.json`, 28 noms ; `vowelLessons.json`, الشَّمْسُ) : formes de
  dictionnaire, citées hors contexte, `verbatim: false`, avec une référence indicative à
  vérifier (décision 53). Statut : « à valider ».
- **Versets de la v7** (`verses.json`) : 8 versets pour les modes du verbe, à importer depuis
  Tanzil, puis « à valider » comme les autres (décision 69).
