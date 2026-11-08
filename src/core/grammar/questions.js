// Génération des questions des exercices de grammaire (Application,
// Identification, Lecture en pause). Chaque question est rattachée à une règle,
// sur laquelle la réponse est enregistrée (répétition espacée).

import { shuffle } from '../random.js';
import { joinClusters, splitClusters } from './arabic.js';
import { HAMZA_FORMS, findHamza } from './hamza.js';
import { addArticle } from './article.js';
import { articleDistractors, readingDistractors, tanwinDistractors } from './distractors.js';
import { PAUSE_RULES, pauseReading, pauseRule } from './pause.js';
import { toIndefinite } from './tanwin.js';

/**
 * @typedef {object} Choice
 * @property {string} id
 * @property {string} label
 * @property {boolean} [arabic] - le libellé est du texte arabe
 *
 * @typedef {object} Question
 * @property {string} ruleId - règle sur laquelle la réponse est enregistrée
 * @property {string} instruction - consigne en français
 * @property {{ text: string, transliteration?: string, translation?: string } | null} subject
 * @property {Choice[]} choices
 * @property {string} correctId
 * @property {string} explanation - correction affichée après la réponse
 */

const pick = (items, random) => shuffle(items, random)[0];
const arabicChoices = (texts) => texts.map((t) => ({ id: t, label: t, arabic: true }));

export const GENDER_LABELS = { m: 'Masculin', f: 'Féminin' };
export const NUMBER_LABELS = { singular: 'Singulier', dual: 'Duel', plural: 'Pluriel' };
export const ARTICLE_LABELS = { sun: 'Lettre solaire', moon: 'Lettre lunaire' };

/**
 * Remplace la hamza d'un mot par une hamza seule (ء), pour demander son support.
 * @param {string} text
 */
export function maskHamza(text) {
  const found = findHamza(text);
  if (!found) return text;
  const clusters = splitClusters(text);
  clusters[found.index].base = 'ء';
  return joinClusters(clusters);
}

/**
 * Question d'application : ajouter l'article, ou passer à l'indéfini.
 * @param {'article_sun' | 'article_moon' | 'tanwin'} ruleId
 * @param {any[]} nouns
 * @param {() => number} [random]
 * @returns {Question}
 */
export function buildApplicationQuestion(ruleId, nouns, random = Math.random) {
  if (ruleId === 'tanwin') {
    const noun = pick(
      nouns.filter((n) => n.takesTanwin),
      random,
    );
    const correct = toIndefinite(noun.definite);
    return {
      ruleId,
      instruction: 'Mettez ce nom à l’indéfini (« un… ») :',
      subject: { ...noun.definite, translation: noun.translation },
      choices: shuffle(arabicChoices([correct.text, ...tanwinDistractors(noun.definite)]), random),
      correctId: correct.text,
      explanation: `${correct.text} (${correct.transliteration}) : sans article, le nom prend le tanwīn.`,
    };
  }
  const type = ruleId === 'article_sun' ? 'sun' : 'moon';
  const noun = pick(
    nouns.filter((n) => n.articleType === type),
    random,
  );
  const correct = addArticle(noun.indefinite);
  return {
    ruleId,
    instruction: 'Ajoutez l’article « al- » à ce nom :',
    subject: { ...noun.indefinite, translation: noun.translation },
    choices: shuffle(arabicChoices([correct.text, ...articleDistractors(noun.indefinite)]), random),
    correctId: correct.text,
    explanation:
      type === 'sun'
        ? `${correct.text} (${correct.transliteration}) : lettre solaire, le lām s’efface et la lettre est doublée (shadda).`
        : `${correct.text} (${correct.transliteration}) : lettre lunaire, le lām se prononce (sukūn).`,
  };
}

/**
 * Question d'identification.
 * @param {'article_sun' | 'article_moon' | 'gender' | 'number' | 'hamza' | 'pronouns'} ruleId
 * @param {{ nouns: any[], pronouns: any[] }} data
 * @param {() => number} [random]
 * @returns {Question}
 */
export function buildIdentificationQuestion(ruleId, { nouns, pronouns }, random = Math.random) {
  const labelled = (labels) => Object.entries(labels).map(([id, label]) => ({ id, label }));
  switch (ruleId) {
    case 'article_sun':
    case 'article_moon': {
      const type = ruleId === 'article_sun' ? 'sun' : 'moon';
      const noun = pick(
        nouns.filter((n) => n.articleType === type),
        random,
      );
      return {
        ruleId,
        instruction: 'La lettre qui suit l’article est-elle solaire ou lunaire ?',
        subject: { ...noun.definite, translation: noun.translation },
        choices: labelled(ARTICLE_LABELS),
        correctId: type,
        explanation:
          type === 'sun'
            ? `Solaire : on lit ${noun.definite.transliteration}, le lām ne se prononce pas.`
            : `Lunaire : on lit ${noun.definite.transliteration}, le lām se prononce.`,
      };
    }
    case 'gender': {
      const noun = pick(
        nouns.filter((n) => n.number === 'singular'),
        random,
      );
      return {
        ruleId,
        instruction: 'Ce nom est-il masculin ou féminin ?',
        subject: { ...noun.indefinite, translation: noun.translation },
        choices: labelled(GENDER_LABELS),
        correctId: noun.gender,
        explanation: `${GENDER_LABELS[noun.gender]}. ${noun.note}`,
      };
    }
    case 'number': {
      const noun = pick(nouns, random);
      return {
        ruleId,
        instruction: 'Ce nom est-il au singulier, au duel ou au pluriel ?',
        subject: { ...noun.indefinite, translation: noun.translation },
        choices: labelled(NUMBER_LABELS),
        correctId: noun.number,
        explanation: `${NUMBER_LABELS[noun.number]}. ${noun.note}`,
      };
    }
    case 'hamza': {
      const noun = pick(
        nouns.filter((n) => n.hamza),
        random,
      );
      const others = shuffle(
        Object.keys(HAMZA_FORMS).filter((f) => f !== noun.hamza.form),
        random,
      );
      return {
        ruleId,
        instruction: 'Sur quel support s’écrit la hamza de ce mot ?',
        subject: {
          text: maskHamza(noun.indefinite.text),
          transliteration: noun.indefinite.transliteration,
          translation: noun.translation,
        },
        choices: shuffle(arabicChoices([noun.hamza.form, ...others.slice(0, 3)]), random),
        correctId: noun.hamza.form,
        explanation: `${noun.indefinite.text} : ${HAMZA_FORMS[noun.hamza.form]}.`,
      };
    }
    case 'pronouns': {
      const pronoun = pick(pronouns, random);
      const others = shuffle(
        pronouns.filter((p) => p.id !== pronoun.id),
        random,
      ).slice(0, 3);
      return {
        ruleId,
        instruction: 'Que signifie ce pronom ?',
        subject: { text: pronoun.text, transliteration: pronoun.transliteration },
        choices: shuffle(
          [pronoun, ...others].map((p) => ({ id: p.id, label: p.translation })),
          random,
        ),
        correctId: pronoun.id,
        explanation: `${pronoun.text} (${pronoun.transliteration}) = « ${pronoun.translation} ». ${pronoun.note}`,
      };
    }
    default:
      throw new Error(`Pas de question d’identification pour la règle ${ruleId}`);
  }
}

/**
 * Mot à lire en liaison puis en pause, avec les propositions des deux étapes.
 * @param {'pause' | 'ta_marbuta'} ruleId
 * @param {any[]} nouns
 * @param {() => number} [random]
 */
export function buildPauseQuestion(ruleId, nouns, random = Math.random) {
  const forms = nouns.flatMap((n) => [
    { ...n.indefinite, translation: n.translation },
    { ...n.definite, translation: n.translation },
  ]);
  const candidates = forms.filter((f) => {
    const isTaMarbuta = pauseRule(f.text) === PAUSE_RULES.TA_MARBUTA;
    return ruleId === 'ta_marbuta' ? isTaMarbuta : !isTaMarbuta;
  });
  const word = pick(candidates, random);
  const pause = pauseReading(word);
  const options = (correct, mode) =>
    shuffle([correct, ...readingDistractors(word, mode)], random).map((t) => ({ id: t, label: t }));
  return {
    ruleId,
    word,
    liaison: { choices: options(word.transliteration, 'liaison'), correctId: word.transliteration },
    pause: { choices: options(pause, 'pause'), correctId: pause },
  };
}
