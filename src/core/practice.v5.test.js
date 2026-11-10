// Pratique (v5) : lecture libre, « revoir les erreurs », notes personnelles.
import { describe, expect, it } from 'vitest';
import { countVersesRead, markVerseRead, unmarkVerseRead, verseReadAt } from './freeReading.js';
import { MAX_NOTE_LENGTH, getNote, setNote } from './notes.js';
import { listMistakes } from './mistakes.js';
import { REVIEW_SESSION_SIZE, buildReviewQuestion, contentExists, planReview } from './review.js';
import { createEmptyProgress, recordItemAnswer } from './progress.js';
import { parseImport, serializeExport } from './backup.js';
import { letters } from '../content/alphabet.js';
import { harakat } from '../content/harakat.js';
import { words } from '../content/words.js';
import { seededRandom } from '../test-utils/seededRandom.js';

const NOW = 1_794_300_000_000;
const content = { letters, harakat, words };

describe('lecture libre', () => {
  it('marquer, relire la date, retirer', () => {
    let p = markVerseRead(createEmptyProgress(), '1-2', NOW);
    expect(verseReadAt(p, '1-2')).toBe(NOW);
    expect(verseReadAt(p, '1-3')).toBeNull();
    p = markVerseRead(p, '1-3', NOW + 1);
    expect(countVersesRead(p, ['1-1', '1-2', '1-3'])).toBe(2);
    p = unmarkVerseRead(p, '1-2');
    expect(p.versesRead).toEqual({ '1-3': NOW + 1 });
  });

  it('retirer un verset non lu ne change rien (même objet)', () => {
    const p = createEmptyProgress();
    expect(unmarkVerseRead(p, '1-1')).toBe(p);
  });

  it('ne modifie pas la progression reçue', () => {
    const p = createEmptyProgress();
    markVerseRead(p, '1-1', NOW);
    expect(p.versesRead).toEqual({});
  });
});

describe('revoir les erreurs : ordre de priorité', () => {
  const progress = {
    ...createEmptyProgress(),
    mistakes: {
      'letters:ba': { since: 30, streak: 1 },
      'words:min': { since: 20, streak: 0 },
      'harakat:shadda': { since: 10, streak: 0 },
      'letters:inconnue': { since: 1, streak: 0 },
      'grammar:article_moon': { since: 1, streak: 0 },
    },
  };

  it('aucune bonne réponse d’abord, puis les plus anciennes erreurs', () => {
    expect(listMistakes(progress).map((m) => `${m.collection}:${m.id}`)).toEqual([
      'letters:inconnue',
      'harakat:shadda',
      'words:min',
      'letters:ba',
    ]);
  });

  it('ignore les éléments absents du contenu', () => {
    expect(planReview(progress, content).map((m) => m.id)).toEqual(['shadda', 'min', 'ba']);
  });

  it(`au plus ${REVIEW_SESSION_SIZE} questions par série`, () => {
    let p = createEmptyProgress();
    for (const l of letters.slice(0, 15)) p = recordItemAnswer(p, 'letters', l.id, false, NOW);
    expect(planReview(p, content)).toHaveLength(REVIEW_SESSION_SIZE);
  });

  it('liste vide : rien à revoir', () => {
    expect(planReview(createEmptyProgress(), content)).toEqual([]);
  });

  it('contentExists', () => {
    const exists = contentExists(content);
    expect(exists('letters', 'ba')).toBe(true);
    expect(exists('words', 'ba')).toBe(false);
    expect(exists('grammar', 'article_moon')).toBe(false);
  });
});

describe('revoir les erreurs : questions', () => {
  const random = seededRandom(7);

  it.each([
    ['letters', 'ba'],
    ['harakat', 'shadda'],
    ['words', 'min'],
  ])('%s:%s : 4 propositions dont la bonne', (collection, id) => {
    const q = buildReviewQuestion({ collection, id }, createEmptyProgress(), content, random);
    expect(q.collection).toBe(collection);
    expect(q.id).toBe(id);
    expect(q.text).toBeTruthy();
    expect(q.choices).toHaveLength(4);
    expect(new Set(q.choices.map((c) => c.id)).size).toBe(4);
    expect(q.choices.map((c) => c.id)).toContain(q.correctId);
    expect(q.answer).toBeTruthy();
  });

  it('mot : la bonne réponse est sa translittération', () => {
    const q = buildReviewQuestion(
      { collection: 'words', id: 'min' },
      createEmptyProgress(),
      content,
      random,
    );
    expect(q.correctId).toBe('min');
    expect(q.text).toBe(words.find((w) => w.id === 'min').text);
  });

  it('série complète : deux bonnes réponses d’affilée vident la liste', () => {
    let p = recordItemAnswer(createEmptyProgress(), 'letters', 'ba', false, NOW);
    expect(planReview(p, content)).toHaveLength(1);
    p = recordItemAnswer(p, 'letters', 'ba', true, NOW + 1);
    expect(planReview(p, content)).toHaveLength(1);
    p = recordItemAnswer(p, 'letters', 'ba', true, NOW + 2);
    expect(planReview(p, content)).toEqual([]);
  });
});

describe('notes personnelles', () => {
  it('écrire, relire, effacer', () => {
    let p = setNote(createEmptyProgress(), 'letters', 'ha', '  Je confonds avec ḥā’.  ', NOW);
    expect(getNote(p, 'letters', 'ha')).toBe('Je confonds avec ḥā’.');
    expect(p.notes['letters:ha']).toEqual({ text: 'Je confonds avec ḥā’.', updatedAt: NOW });
    p = setNote(p, 'letters', 'ha', '   ', NOW + 1);
    expect(p.notes).toEqual({});
    expect(getNote(p, 'letters', 'ha')).toBe('');
  });

  it('même texte : progression inchangée (même objet)', () => {
    const p = setNote(createEmptyProgress(), 'words', 'min', 'mi-n', NOW);
    expect(setNote(p, 'words', 'min', ' mi-n ', NOW + 5)).toBe(p);
  });

  it(`tronquée à ${MAX_NOTE_LENGTH} caractères`, () => {
    const p = setNote(createEmptyProgress(), 'words', 'min', 'x'.repeat(500), NOW);
    expect(getNote(p, 'words', 'min')).toHaveLength(MAX_NOTE_LENGTH);
  });

  it('refusée hors lettres et mots', () => {
    expect(() => setNote(createEmptyProgress(), 'grammar', 'pause', 'x', NOW)).toThrow();
  });

  it('sauvegardée avec la progression et incluse dans l’export', () => {
    const p = setNote(createEmptyProgress(), 'letters', 'ayn', 'son de gorge', NOW);
    const back = parseImport(serializeExport(p, NOW));
    expect(back.ok && getNote(back.progress, 'letters', 'ayn')).toBe('son de gorge');
  });
});
