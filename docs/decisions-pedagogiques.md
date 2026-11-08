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
- **Mots d'origine coranique** dans `words.json` : par exemple naʿbudu, ṣirāṭun, raḥīmun.
  Ils sont présentés hors de leur contexte, sous une forme grammaticale simple : ce ne sont
  pas des citations.
