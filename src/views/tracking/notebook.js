// Carnet de révision (v8) : mots et versets à relire, avec la date de la dernière lecture et
// la prochaine échéance (répétition espacée existante).

import { surah, verses } from '../../content/fatiha.js';
import { getWord, wordIds } from '../../content/words.js';
import { arabic, h } from '../../components/dom.js';
import { buildNotebook } from '../../core/notebook.js';
import { getNote } from '../../core/notes.js';
import { getProgress } from '../../store.js';

const verseIds = verses.map((v) => v.id);

/** @param {number | null} at */
function formatDate(at) {
  if (at === null) return 'jamais';
  return new Date(at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
}

/** @param {number} at @param {number} now */
function formatDue(at, now) {
  if (at <= now) return 'maintenant';
  const days = Math.round((at - now) / (24 * 60 * 60 * 1000));
  if (days < 1) return 'aujourd’hui';
  if (days === 1) return 'demain';
  return `dans ${days} jours`;
}

/**
 * Une ligne du carnet.
 * @param {import('../../core/notebook.js').NotebookEntry} entry
 * @param {number} now
 */
function entryRow(entry, now) {
  const dates = `Lu le ${formatDate(entry.lastReadAt)} · à relire ${formatDue(entry.dueAt, now)}`;
  if (entry.kind === 'verse') {
    const verse = verses.find((v) => v.id === entry.id);
    return h(
      'li',
      { class: 'notebook-row' },
      h(
        'a',
        { href: `#/lecture/ecouter/${verse.id}`, class: 'notebook-link' },
        arabic('span', verse.textUthmani, { class: 'vocalized-inline notebook-text' }),
        h('span', { class: 'notebook-label' }, `${surah.name.fr}, verset ${verse.ayah}`),
      ),
      h('p', { class: 'muted' }, dates),
    );
  }
  const word = getWord(entry.id);
  const note = getNote(getProgress(), 'words', entry.id);
  return h(
    'li',
    { class: 'notebook-row' },
    h(
      'div',
      { class: 'notebook-link' },
      arabic('span', word.text, { class: 'vocalized-inline notebook-text' }),
      h('span', { class: 'notebook-label' }, `${word.transliteration} · « ${word.translation} »`),
    ),
    note && h('p', { class: 'note-reminder' }, `📝 ${note}`),
    h('p', { class: 'muted' }, dates),
  );
}

/** @type {import('../../router.js').View} */
export function notebookView(container) {
  const now = Date.now();
  const { due, upcoming } = buildNotebook(getProgress(), { wordIds, verseIds }, now);
  const dueWords = due.filter((e) => e.kind === 'word').length;
  container.append(
    h(
      'section',
      { class: 'card stack' },
      h('h1', null, 'Carnet de révision'),
      h(
        'p',
        { class: 'muted' },
        'Les mots et les versets déjà lus, avec la prochaine relecture. Ce qui est mal réussi revient plus tôt ; les mots qui portent une note de prononciation passent en premier.',
      ),
      dueWords > 0 &&
        h(
          'a',
          { class: 'btn btn-primary', href: '#/lecture/guidee' },
          `Réviser les mots (${dueWords} à relire)`,
        ),
      h('a', { class: 'btn', href: '#/statistiques' }, 'Mes statistiques'),
    ),
    h(
      'section',
      { class: 'card', 'aria-labelledby': 'due-title' },
      h('h2', { id: 'due-title' }, `À relire maintenant (${due.length})`),
      due.length === 0
        ? h('p', { class: 'muted' }, 'Rien à relire pour l’instant.')
        : h(
            'ul',
            { class: 'notebook-list' },
            due.map((e) => entryRow(e, now)),
          ),
    ),
    h(
      'section',
      { class: 'card', 'aria-labelledby': 'upcoming-title' },
      h('h2', { id: 'upcoming-title' }, `Plus tard (${upcoming.length})`),
      upcoming.length === 0
        ? h('p', { class: 'muted' }, 'Aucune relecture prévue.')
        : h(
            'ul',
            { class: 'notebook-list' },
            upcoming.map((e) => entryRow(e, now)),
          ),
    ),
  );
}
