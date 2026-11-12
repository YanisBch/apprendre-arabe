// Les éléments mal réussis reviennent plus souvent (v6) : répétition espacée existante,
// appliquée aux nouvelles collections, et « revoir les erreurs ».
import { describe, expect, it } from 'vitest';
import alphabet from '../../data/alphabet.json';
import harakatData from '../../data/harakat.json';
import nounsData from '../../data/grammar/nouns.json';
import soundPairsData from '../../data/soundPairs.json';
import sunMoonData from '../../data/sunMoon.json';
import wordsData from '../../data/words.json';
import { seededRandom } from '../../test-utils/seededRandom.js';
import { MISTAKE_COLLECTIONS, MISTAKE_EXIT_STREAK } from '../mistakes.js';
import { createEmptyProgress, getStates, recordItemAnswer } from '../progress.js';
import { buildReviewQuestion, planReview } from '../review.js';
import { isDue, letterWeight, pickLetters, planSession } from '../spacedRepetition.js';
import { buildSunMoonPool } from './sunMoon.js';

const NOW = 1_800_000_000_000;
const HOUR = 3_600_000;
const content = {
  letters: alphabet.letters,
  harakat: harakatData.harakat,
  words: wordsData.words,
  sunMoonPool: buildSunMoonPool(sunMoonData.letters, nounsData.nouns, alphabet.letters),
  soundPairs: soundPairsData.pairs,
};

/** Répond `times` fois à un élément, avec le même résultat. */
function answer(progress, collection, id, isCorrect, times = 1, at = NOW) {
  let p = progress;
  for (let i = 0; i < times; i += 1) p = recordItemAnswer(p, collection, id, isCorrect, at);
  return p;
}

describe('répétition espacée des nouvelles collections', () => {
  it.each(['sunMoon', 'soundPairs'])(
    '%s : une erreur rend l’élément à revoir tout de suite',
    (c) => {
      const id = c === 'sunMoon' ? 'shin' : 'qaf-kaf';
      let p = answer(createEmptyProgress(), c, id, true, 3);
      expect(isDue(getStates(p, c)[id], NOW + HOUR)).toBe(false);
      p = answer(p, c, id, false, 1, NOW + HOUR);
      expect(getStates(p, c)[id]).toMatchObject({ level: 1, wrong: 1, dueAt: NOW + HOUR });
      expect(isDue(getStates(p, c)[id], NOW + HOUR)).toBe(true);
    },
  );

  it('un élément raté pèse plus lourd qu’un élément réussi', () => {
    let p = answer(createEmptyProgress(), 'sunMoon', 'shin', true, 3);
    p = answer(p, 'sunMoon', 'qaf', true, 3);
    p = answer(p, 'sunMoon', 'qaf', false, 1, NOW + HOUR);
    const states = getStates(p, 'sunMoon');
    expect(letterWeight(states.qaf, NOW + HOUR)).toBeGreaterThan(
      letterWeight(states.shin, NOW + HOUR),
    );
  });

  it('sur 1 000 tirages, l’élément raté sort bien plus souvent que les autres', () => {
    let p = createEmptyProgress();
    for (const id of ['shin', 'nun', 'qaf', 'kaf']) p = answer(p, 'sunMoon', id, true, 3);
    p = answer(p, 'sunMoon', 'nun', false, 1, NOW + HOUR);
    const states = getStates(p, 'sunMoon');
    const random = seededRandom(42);
    const counts = { shin: 0, nun: 0, qaf: 0, kaf: 0 };
    for (let i = 0; i < 1000; i += 1) {
      const [id] = pickLetters(states, 1, NOW + HOUR, { random });
      counts[id] += 1;
    }
    for (const id of ['shin', 'qaf', 'kaf']) expect(counts.nun).toBeGreaterThan(3 * counts[id]);
  });

  it('une série mêle les éléments ratés et les nouveaux', () => {
    let p = answer(createEmptyProgress(), 'soundPairs', 'sad-sin', false);
    p = answer(p, 'soundPairs', 'qaf-kaf', true, 4);
    const ids = soundPairsData.pairs.map((x) => x.id);
    const plan = planSession(getStates(p, 'soundPairs'), ids, 4, NOW, {
      random: seededRandom(1),
    });
    expect(plan.filter((x) => x.isNew)).toHaveLength(2);
    expect(plan.map((x) => x.id)).toContain('sad-sin');
  });
});

describe('« revoir les erreurs » avec les nouvelles collections', () => {
  it('les nouvelles collections sont suivies', () => {
    expect(MISTAKE_COLLECTIONS).toEqual(
      expect.arrayContaining(['letters', 'harakat', 'words', 'sunMoon', 'soundPairs']),
    );
  });

  it('un élément raté entre dans la liste et en sort après deux bonnes réponses d’affilée', () => {
    let p = answer(createEmptyProgress(), 'sunMoon', 'dad', false);
    expect(planReview(p, content).map((x) => `${x.collection}:${x.id}`)).toEqual(['sunMoon:dad']);
    p = answer(p, 'sunMoon', 'dad', true, MISTAKE_EXIT_STREAK - 1);
    expect(planReview(p, content)).toHaveLength(1);
    p = answer(p, 'sunMoon', 'dad', false);
    p = answer(p, 'sunMoon', 'dad', true, MISTAKE_EXIT_STREAK);
    expect(planReview(p, content)).toEqual([]);
  });

  it('les éléments jamais réussis depuis l’erreur passent en premier', () => {
    let p = answer(createEmptyProgress(), 'soundPairs', 'hha-ha', false, 1, NOW);
    p = answer(p, 'letters', 'ba', false, 1, NOW + 1);
    p = answer(p, 'soundPairs', 'hha-ha', true, 1, NOW + 2);
    p = answer(p, 'sunMoon', 'ra', false, 1, NOW + 3);
    expect(planReview(p, content).map((x) => x.id)).toEqual(['ba', 'ra', 'hha-ha']);
  });

  it('sans le contenu v6, les erreurs des nouvelles collections sont ignorées', () => {
    const p = answer(createEmptyProgress(), 'sunMoon', 'dad', false);
    const { letters, harakat, words } = content;
    expect(planReview(p, { letters, harakat, words })).toEqual([]);
  });

  it('pose une question de classement pour une lettre, de lecture pour une paire', () => {
    const sm = buildReviewQuestion(
      { collection: 'sunMoon', id: 'shin' },
      createEmptyProgress(),
      content,
      seededRandom(1),
    );
    expect(sm.correctId).toBe('sun');
    expect(sm.choices.map((c) => c.id)).toEqual(['sun', 'moon']);

    const sp = buildReviewQuestion(
      { collection: 'soundPairs', id: 'qaf-kaf' },
      createEmptyProgress(),
      content,
      seededRandom(1),
    );
    expect(['qalbun', 'kalbun']).toContain(sp.correctId);
    expect(sp.choices.map((c) => c.id).sort()).toEqual(['kalbun', 'qalbun']);
  });
});
