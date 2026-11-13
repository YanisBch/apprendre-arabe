// Note personnelle sur une lettre ou un mot (v5) : par exemple un son que l'on confond.
// Enregistrée avec la progression (voir core/notes.js). Repliée tant qu'elle est vide.

import { MAX_NOTE_LENGTH, getNote, setNote } from '../core/notes.js';
import { getProgress, updateProgress } from '../store.js';
import { h } from './dom.js';

let counter = 0;

/**
 * @param {'letters' | 'words'} collection
 * @param {string} id
 * @returns {HTMLElement}
 */
export function noteEditor(collection, id) {
  const fieldId = `note-${collection}-${id}-${(counter += 1)}`;
  const saved = getNote(getProgress(), collection, id);
  const status = h('p', { class: 'muted small', role: 'status', 'aria-live': 'polite' });
  const textarea = h('textarea', {
    id: fieldId,
    class: 'note-input',
    rows: 2,
    maxlength: MAX_NOTE_LENGTH,
    placeholder: 'Par exemple : je confonds ce son avec…',
  });
  textarea.value = saved;
  textarea.addEventListener('input', () => (status.textContent = ''));

  const save = () => {
    const before = getNote(getProgress(), collection, id);
    updateProgress((p) => setNote(p, collection, id, textarea.value, Date.now()));
    const after = getNote(getProgress(), collection, id);
    textarea.value = after;
    if (after === before) status.textContent = 'Aucun changement.';
    else status.textContent = after ? '✓ Note enregistrée.' : '✓ Note effacée.';
  };

  return h(
    'details',
    { class: 'note-editor', open: saved !== '' },
    h('summary', null, saved ? '📝 Ma note' : '📝 Ajouter une note'),
    h(
      'label',
      { for: fieldId, class: 'muted small' },
      'Ma note personnelle (sauvegardée avec ma progression)',
    ),
    textarea,
    // v8 : une note (son confondu…) fait revenir ce mot, ou les mots qui contiennent cette
    // lettre, en priorité dans les exercices de lecture.
    h(
      'p',
      { class: 'muted small' },
      'Notez un son que vous confondez : les mots concernés reviendront en priorité dans les exercices de lecture.',
    ),
    h('button', { class: 'btn', type: 'button', onclick: save }, 'Enregistrer la note'),
    status,
  );
}
