// Écouter et répéter (v7) : un verset en graphie ʿUthmānī, lu pas à pas avec le mot en cours
// en surbrillance ; un mot touché est lu seul ; un mot ou un passage court peut être répété
// en boucle, avec un compteur ; la vitesse choisie s'applique ; l'apprenant peut
// s'enregistrer et se réécouter à côté du récitateur.
// Tant qu'aucun audio de récitateur (avec le minutage des mots) n'est fourni, la surbrillance
// avance seule, au rythme choisi : c'est un guide pour lire, pas une récitation.
// v9 : chaque mot porte un trait à la couleur de son état de maîtrise ; un mot touché s'affiche
// dans l'encart « Ce mot », avec « Je le connais » / « Je ne le connais pas encore ». Un mot
// relié au vocabulaire (`wordId`) partage l'état de la lecture guidée ; les autres sont suivis
// à part, par leur position dans le verset (voir core/wordMastery.js, décision 76).

import { audioUrl } from '../../content/alphabet.js';
import { source, surah, verses } from '../../content/fatiha.js';
import { audioButton, hasAudio, rateSelector, stopAudio } from '../../components/audioButton.js';
import { arabic, h, replace } from '../../components/dom.js';
import { masteryControl } from '../../components/masteryControl.js';
import { recorderPanel } from '../../components/recorder.js';
import { verificationBadge } from '../../components/verificationBadge.js';
import { getPlaybackRate } from '../../core/playback.js';
import { addListening } from '../../core/activity.js';
import { recordVerseReading } from '../../core/notebook.js';
import { createReadAlong, isTimingComplete } from '../../core/readAlong.js';
import { recordingKey } from '../../core/recordings.js';
import { splitQuranWords } from '../../core/quranText.js';
import { navigate } from '../../router.js';
import {
  formatScale,
  getArabicScale,
  applyPreferences,
  stepArabicScale,
} from '../../core/preferences.js';
import { bindShortcuts } from '../../core/shortcuts.js';
import {
  MASTERY_LABELS,
  quranWordKey,
  vocabularyKey,
  wordMasteryStatus,
} from '../../core/wordMastery.js';
import { getProgress, updateProgress } from '../../store.js';

/** @type {import('../../router.js').View} */
export function listenView(container, { id } = {}) {
  const index = id ? verses.findIndex((v) => v.id === id) : 0;
  if (index === -1) {
    navigate('/lecture/ecouter');
    return undefined;
  }
  const verse = verses[index];
  const previous = verses[index - 1];
  const next = verses[index + 1];
  const words = splitQuranWords(verse.textUthmani ?? verse.text);
  let reader = null;
  let recorder = null;
  let unsubscribe = null;
  let destroyed = false;
  let stopTracking = null;
  let unbindKeys = null;
  let playingSince = null;

  function flushListening() {
    if (playingSince === null) return;
    const now = Date.now();
    const elapsed = now - playingSince;
    playingSince = null;
    updateProgress((p) => addListening(p, elapsed, now));
  }

  const loading = h('p', { class: 'muted' }, 'Préparation du verset…');
  replace(container, loading);

  // Mode audio seulement si le fichier du verset existe ET si chaque mot a son minutage.
  const withTimings = isTimingComplete(verse.words);
  (withTimings ? hasAudio(verse) : Promise.resolve(false)).then((available) => {
    if (destroyed || !loading.isConnected) return;
    reader = createReadAlong({
      words,
      timings: available ? verse.words.map((w) => w.timing) : null,
      audio: available ? new Audio(audioUrl(verse)) : null,
      rate: getPlaybackRate(getProgress()),
    });
    render();
  });

  /**
   * v9 : clé d'historique du mot à la position i (mot du vocabulaire, ou mot du verset).
   * @param {number} i
   */
  const masteryKey = (i) => {
    const wordId = verse.words[i]?.wordId;
    return wordId ? vocabularyKey(wordId) : quranWordKey(verse.id, i);
  };

  function render() {
    const selection = { active: false, from: null };

    // Le verset : un bouton par mot (touché = lu seul, ou borne du passage).
    const wordButtons = words.map((text, i) =>
      h(
        'button',
        { class: 'word-button', type: 'button', lang: 'ar', onclick: () => onWordTap(i) },
        text,
      ),
    );
    // v9 : état de maîtrise de chaque mot (trait de couleur et nom accessible).
    function showMastery() {
      wordButtons.forEach((button, i) => {
        const status = wordMasteryStatus(getProgress(), masteryKey(i));
        button.dataset.mastery = status;
        button.setAttribute(
          'aria-label',
          `Mot ${i + 1} : ${verse.words[i]?.transliteration ?? ''}, ${MASTERY_LABELS[status].toLowerCase()}`,
        );
      });
    }
    showMastery();

    // v9 : le dernier mot touché, avec son état et l'auto-évaluation.
    const wordPanel = h(
      'div',
      { class: 'stack' },
      h('p', { class: 'muted' }, 'Touchez un mot pour le lire seul et dire si vous le connaissez.'),
    );
    function showWordPanel(i) {
      const word = verse.words[i];
      const label = word?.transliteration ?? `mot ${i + 1}`;
      wordPanel.replaceChildren(
        h(
          'p',
          { class: 'center' },
          arabic('span', words[i], { class: 'vocalized-inline' }),
          ' — ',
          h('span', { class: 'translit reading' }, label),
        ),
        word?.wordId
          ? h('p', { class: 'muted small center' }, 'Même état que dans la lecture guidée.')
          : null,
        masteryControl(masteryKey(i), { label, onChange: showMastery }),
      );
    }
    const verseLine = arabic('p', '', { class: 'verse-text vocalized read-along' });
    wordButtons.forEach((button, i) => {
      if (i > 0) verseLine.append(' ');
      verseLine.append(button);
    });

    const currentWord = h('p', { class: 'reading current-word', 'aria-live': 'polite' });
    const playButton = h(
      'button',
      { class: 'btn btn-primary', type: 'button' },
      '▶ Lire le verset',
    );
    const loopButton = h(
      'button',
      { class: 'rate-option loop-toggle', type: 'button', 'aria-pressed': 'false' },
      '🔁 En boucle',
    );
    const selectButton = h(
      'button',
      { class: 'btn', type: 'button', 'aria-pressed': 'false' },
      'Choisir un passage',
    );
    const rangeLabel = h('p', { class: 'muted' });
    const repeats = h('p', { class: 'repeat-count', 'aria-live': 'polite' });
    const resetButton = h('button', { class: 'btn', type: 'button' }, 'Remettre à zéro');

    function onWordTap(i) {
      if (selection.active) {
        if (selection.from === null) {
          selection.from = i;
          rangeLabel.textContent = `Début : mot ${i + 1}. Touchez le dernier mot du passage.`;
          wordButtons[i].classList.add('is-selected');
          return;
        }
        const from = Math.min(selection.from, i);
        const to = Math.max(selection.from, i);
        setSelecting(false);
        reader.play({ from, to });
        return;
      }
      stopAudio();
      reader.playWord(i);
      showWordPanel(i);
    }

    function setSelecting(active) {
      selection.active = active;
      selection.from = null;
      selectButton.setAttribute('aria-pressed', String(active));
      wordButtons.forEach((b) => b.classList.remove('is-selected'));
      if (active) {
        reader.stop();
        rangeLabel.textContent = 'Touchez le premier mot du passage.';
      } else {
        update(reader.getState());
      }
    }

    function update(state) {
      wordButtons.forEach((b, i) => {
        b.classList.toggle('is-current', i === state.index);
        b.classList.toggle(
          'in-range',
          state.range.from !== 0 || state.range.to !== words.length - 1
            ? i >= state.range.from && i <= state.range.to
            : false,
        );
      });
      const word = verse.words[state.index];
      currentWord.textContent = word ? word.transliteration : ' ';
      playButton.textContent = state.playing ? '■ Arrêter' : '▶ Lire';
      loopButton.setAttribute('aria-pressed', String(state.loop));
      repeats.textContent = `Répétitions : ${state.repeats}`;
      if (!selection.active) {
        const whole = state.range.from === 0 && state.range.to === words.length - 1;
        rangeLabel.textContent = whole
          ? 'Passage : tout le verset.'
          : state.range.from === state.range.to
            ? `Passage : mot ${state.range.from + 1}.`
            : `Passage : mots ${state.range.from + 1} à ${state.range.to + 1}.`;
      }
    }

    playButton.addEventListener('click', () => {
      stopAudio();
      reader.toggle();
    });
    loopButton.addEventListener('click', () => reader.setLoop(!reader.getState().loop));
    selectButton.addEventListener('click', () => setSelecting(!selection.active));
    resetButton.addEventListener('click', () => reader.resetRepeats());
    const wholeVerseButton = h(
      'button',
      {
        class: 'btn',
        type: 'button',
        onclick: () => {
          setSelecting(false);
          reader.play({ from: 0, to: words.length - 1 });
        },
      },
      'Tout le verset',
    );

    unsubscribe = reader.subscribe(update);
    // v8 : raccourcis clavier (ordinateur).
    unbindKeys = bindShortcuts({
      toggle: () => {
        stopAudio();
        reader.toggle();
      },
      next: () => next && navigate(`/lecture/ecouter/${next.id}`),
      previous: () => previous && navigate(`/lecture/ecouter/${previous.id}`),
      repeat: () => reader.setLoop(!reader.getState().loop),
    });
    // v8 : taille du texte arabe, sans quitter l'écran.
    const scaleLabel = h('span', { class: 'muted', 'aria-live': 'polite' });
    const showScale = () => (scaleLabel.textContent = formatScale(getArabicScale(getProgress())));
    const scaleStep = (direction) => {
      updateProgress((p) => stepArabicScale(p, direction));
      applyPreferences(getProgress());
      showScale();
    };
    showScale();
    const sizeControls = h(
      'div',
      { class: 'row wrap', role: 'group', 'aria-label': 'Taille du texte arabe' },
      h('span', { class: 'muted' }, 'Taille du texte :'),
      h(
        'button',
        {
          class: 'rate-option',
          type: 'button',
          'aria-label': 'Texte arabe plus petit',
          onclick: () => scaleStep(-1),
        },
        'A−',
      ),
      scaleLabel,
      h(
        'button',
        {
          class: 'rate-option',
          type: 'button',
          'aria-label': 'Texte arabe plus grand',
          onclick: () => scaleStep(1),
        },
        'A+',
      ),
    );
    // v8 : temps de lecture pas à pas (ou d'écoute), ajouté au journal d'activité.
    stopTracking = reader.subscribe((state) => {
      if (state.playing && playingSince === null) playingSince = Date.now();
      if (!state.playing) flushListening();
    });

    // v8 : relecture notée pour le carnet de révision.
    const readingStatus = h('p', { class: 'muted', role: 'status', 'aria-live': 'polite' });
    const rate = (ok) => {
      updateProgress((p) => recordVerseReading(p, verse.id, ok, Date.now()));
      readingStatus.textContent = ok
        ? 'Noté : ce verset reviendra dans le carnet plus tard.'
        : 'Noté : ce verset reste à revoir dans le carnet.';
    };
    const selfCheck = h(
      'section',
      { class: 'card stack', 'aria-labelledby': 'selfcheck-title' },
      h('h2', { id: 'selfcheck-title' }, 'Comment s’est passée votre lecture ?'),
      h(
        'div',
        { class: 'row wrap' },
        h(
          'button',
          { class: 'btn btn-primary', type: 'button', onclick: () => rate(true) },
          'Bien lu',
        ),
        h('button', { class: 'btn', type: 'button', onclick: () => rate(false) }, 'À revoir'),
        h('a', { class: 'btn', href: `#/lecture/memoriser/${verse.id}` }, 'Mémoriser ce verset'),
      ),
      readingStatus,
      h('a', { href: '#/carnet' }, 'Ouvrir le carnet de révision'),
    );
    recorder = recorderPanel(recordingKey('verse', verse.id));

    const stepsMode = reader.getState().mode === 'steps';

    replace(
      container,
      h(
        'div',
        { class: 'exercise-head' },
        h('h1', null, 'Écouter et répéter'),
        h('p', { class: 'muted' }, `${surah.name.fr} · verset ${verse.ayah}`),
      ),
      stepsMode &&
        h(
          'p',
          { class: 'notice', role: 'note' },
          'Aucun audio de récitateur n’est encore disponible : la surbrillance avance seule, au rythme choisi, pour lire en même temps. Ce n’est pas une récitation.',
        ),
      h(
        'section',
        { class: 'card stack center', 'aria-label': 'Verset' },
        verseLine,
        currentWord,
        h(
          'ul',
          { class: 'legend legend-underline', 'aria-label': 'Légende : maîtrise des mots' },
          h('li', { class: 'new' }, MASTERY_LABELS.new),
          h('li', { class: 'learning' }, MASTERY_LABELS.learning),
          h('li', { class: 'mastered' }, MASTERY_LABELS.mastered),
        ),
        verificationBadge(verse),
        h(
          'p',
          { class: 'muted source-credit' },
          `Texte : ${source.name}, graphie ʿUthmānī, reproduit sans modification.`,
        ),
      ),
      h(
        'section',
        { class: 'card stack', 'aria-labelledby': 'word-title' },
        h('h2', { id: 'word-title' }, 'Ce mot'),
        wordPanel,
      ),
      h(
        'section',
        { class: 'card stack', 'aria-label': 'Lecture' },
        h('div', { class: 'row wrap' }, playButton, loopButton),
        h('p', { class: 'muted' }, 'Vitesse :'),
        rateSelector((rate) => reader.setRate(rate)),
        sizeControls,
        h(
          'p',
          { class: 'muted shortcut-hint' },
          'Clavier : ',
          h('kbd', null, 'Espace'),
          ' lecture ou pause · ',
          h('kbd', null, '←'),
          ' ',
          h('kbd', null, '→'),
          ' verset précédent ou suivant · ',
          h('kbd', null, 'R'),
          ' répétition.',
        ),
      ),
      h(
        'section',
        { class: 'card stack', 'aria-labelledby': 'repeat-title' },
        h('h2', { id: 'repeat-title' }, 'Répéter un mot ou un passage'),
        h(
          'p',
          { class: 'muted' },
          'Activez « En boucle », puis touchez un mot, ou choisissez un passage court (premier et dernier mot).',
        ),
        h('div', { class: 'row wrap' }, selectButton, wholeVerseButton),
        rangeLabel,
        h('div', { class: 'row wrap' }, repeats, resetButton),
      ),
      h(
        'section',
        { class: 'card stack', 'aria-labelledby': 'reciter-title' },
        h('h2', { id: 'reciter-title' }, 'Récitateur'),
        audioButton(verse, { loop: true }),
      ),
      recorder.element,
      selfCheck,
      h(
        'nav',
        { class: 'pager', 'aria-label': 'Versets voisins' },
        previous
          ? h(
              'a',
              { class: 'btn', href: `#/lecture/ecouter/${previous.id}` },
              `← Verset ${previous.ayah}`,
            )
          : h('span'),
        next
          ? h(
              'a',
              { class: 'btn btn-primary', href: `#/lecture/ecouter/${next.id}` },
              `Verset ${next.ayah} →`,
            )
          : h('a', { class: 'btn btn-primary', href: '#/lecture' }, 'Terminer'),
      ),
    );
    update(reader.getState());
  }

  // Nettoyage en quittant l'écran : arrêt de la lecture et du micro.
  return () => {
    destroyed = true;
    unsubscribe?.();
    flushListening();
    stopTracking?.();
    unbindKeys?.();
    reader?.destroy();
    recorder?.destroy();
  };
}
