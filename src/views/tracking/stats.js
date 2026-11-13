// Statistiques simples (v8) : mots lus par semaine, versets travaillés, temps d'écoute.
// Calculées sur l'appareil, à partir du journal d'activité (voir core/activity.js).

import { h } from '../../components/dom.js';
import { formatListening, totalStats, weeklyStats } from '../../core/activity.js';
import { getProgress } from '../../store.js';

/** @param {string} day - « AAAA-MM-JJ » */
const formatWeek = (day) => {
  const [y, m, d] = day.split('-').map(Number);
  return `sem. du ${new Date(y, m - 1, d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}`;
};

/** @type {import('../../router.js').View} */
export function statsView(container) {
  const activity = getProgress().activity ?? {};
  const now = Date.now();
  const weeks = weeklyStats(activity, now, 8);
  const [current] = weeks;
  const totals = totalStats(activity);
  const maxWords = Math.max(1, ...weeks.map((w) => w.words));

  container.append(
    h(
      'section',
      { class: 'card stack' },
      h('h1', null, 'Mes statistiques'),
      h('h2', null, 'Cette semaine'),
      h(
        'dl',
        { class: 'stats' },
        h('div', null, h('dt', null, 'Mots lus'), h('dd', null, String(current.words))),
        h('div', null, h('dt', null, 'Versets travaillés'), h('dd', null, String(current.verses))),
        h(
          'div',
          null,
          h('dt', null, 'Temps d’écoute'),
          h('dd', null, formatListening(current.listeningMs)),
        ),
      ),
    ),
    h(
      'section',
      { class: 'card', 'aria-labelledby': 'weeks-title' },
      h('h2', { id: 'weeks-title' }, 'Les 8 dernières semaines'),
      h(
        'table',
        { class: 'stats-table' },
        h(
          'thead',
          null,
          h(
            'tr',
            null,
            h('th', { scope: 'col' }, 'Semaine'),
            h('th', { scope: 'col' }, 'Mots lus'),
            h('th', { scope: 'col' }, 'Versets'),
            h('th', { scope: 'col' }, 'Écoute'),
          ),
        ),
        h(
          'tbody',
          null,
          weeks.map((w) =>
            h(
              'tr',
              null,
              h('th', { scope: 'row' }, formatWeek(w.weekStart)),
              h(
                'td',
                null,
                h('span', {
                  class: 'stat-bar',
                  style: `--ratio: ${w.words / maxWords}`,
                  'aria-hidden': 'true',
                }),
                String(w.words),
              ),
              h('td', null, String(w.verses)),
              h('td', null, formatListening(w.listeningMs)),
            ),
          ),
        ),
      ),
    ),
    h(
      'section',
      { class: 'card stack' },
      h('h2', null, 'Depuis le début'),
      h(
        'p',
        null,
        `${totals.words} mots lus, ${totals.verses} versets travaillés, ${formatListening(totals.listeningMs)} d’écoute, sur ${totals.activeDays} jour(s).`,
      ),
      h(
        'p',
        { class: 'muted' },
        'Calculé sur cet appareil, sans rien envoyer. Un mot compte chaque fois que vous répondez à un exercice sur ce mot. Avant cette version, seule la dernière lecture de chaque mot était connue : les semaines plus anciennes sont une estimation basse.',
      ),
      h('a', { class: 'btn', href: '#/carnet' }, 'Carnet de révision'),
    ),
  );
}
