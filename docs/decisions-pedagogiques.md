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

## Textes coraniques

Ce module ne contient **aucun texte coranique**. Quand des versets seront ajoutés dans les
modules suivants, ils devront provenir d'une source textuelle de référence (par exemple le
texte de Tanzil.net, avec sa licence), sans saisie manuelle, et être relus.
