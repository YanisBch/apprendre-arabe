// Écran d'accueil (v4) : le parcours d'apprentissage.
// Pourcentage global, carte des étapes avec leur état (lisible sans couleur :
// icône et libellé), et bouton « Continuer » fixé en bas, à portée du pouce.
// Le test de positionnement est proposé aux nouveaux utilisateurs.
// La grille des 28 lettres de la v1 est désormais sur la page Alphabet.

import { rules } from '../content/grammar.js';
import { steps } from '../content/parcours.js';
import { append, h } from '../components/dom.js';
import { nextActivity } from '../core/nextActivity.js';
import {
  STEP_STATUS,
  computeGlobalPercent,
  computeStepViews,
  shouldOfferPlacement,
  skipPlacement,
} from '../core/pathway.js';
import { getProgress, isPersistent, resetProgress, updateProgress } from '../store.js';
import { countToReview } from './review.js';
import { navigate } from '../router.js';

/** Icône et libellé de chaque état : l'état se lit sans la couleur. */
export const STATUS_DISPLAY = {
  [STEP_STATUS.TODO]: { icon: '○', label: 'À faire' },
  [STEP_STATUS.IN_PROGRESS]: { icon: '◐', label: 'En cours' },
  [STEP_STATUS.ACQUIRED]: { icon: '✓', label: 'Acquise' },
  [STEP_STATUS.LOCKED]: { icon: '🔒', label: 'Verrouillée' },
  [STEP_STATUS.SOON]: { icon: '…', label: 'Bientôt disponible' },
};

/** Page du module de chaque type de contenu. */
const MODULE_LINKS = {
  letters: '#/alphabet',
  harakat: '#/harakat',
  words: '#/lecture',
  grammar: '#/grammaire',
};

const RULE_MODES = { ruleModes: Object.fromEntries(rules.map((r) => [r.id, r.modes])) };

/** @param {string[]} titles */
function listTitles(titles) {
  const quoted = titles.map((t) => `« ${t} »`);
  return quoted.length <= 1
    ? quoted.join('')
    : `${quoted.slice(0, -1).join(', ')} et ${quoted.at(-1)}`;
}

/**
 * Une étape du parcours.
 * @param {import('../core/pathway.js').StepView} view
 * @param {number} position - numéro de l'étape (1, 2…)
 * @param {Map<string, string>} titles - titre de chaque étape, par identifiant
 */
function stepItem(view, position, titles) {
  const { step, status } = view;
  const display = STATUS_DISPLAY[status];
  const open = step.available && status !== STEP_STATUS.LOCKED;
  const headingId = `step-${step.id}`;

  let detail = null;
  if (status === STEP_STATUS.LOCKED) {
    detail = `Pour la débloquer : acquérez d’abord ${listTitles(
      view.missingPrerequisites.map((id) => titles.get(id)),
    )}.`;
  } else if (view.acquiredBy === 'positionnement') {
    detail = 'Validée par le test de positionnement.';
  }

  return h(
    'li',
    { class: 'step', dataset: { status }, 'aria-labelledby': headingId },
    h(
      'div',
      { class: 'step-head' },
      h('span', { class: 'step-number', 'aria-hidden': 'true' }, String(position)),
      h(
        'h2',
        { id: headingId, class: 'step-title' },
        open
          ? h('a', { href: MODULE_LINKS[step.collection] }, step.title)
          : h('span', null, step.title),
      ),
      h(
        'span',
        { class: 'step-status' },
        h('span', { class: 'step-icon', 'aria-hidden': 'true' }, display.icon),
        display.label,
      ),
    ),
    h('p', { class: 'step-objective' }, step.objective),
    step.available &&
      h(
        'div',
        { class: 'step-meter' },
        h(
          'div',
          {
            class: 'progress-bar',
            role: 'progressbar',
            'aria-label': `${step.title} : pourcentage maîtrisé`,
            'aria-valuemin': 0,
            'aria-valuemax': 100,
            'aria-valuenow': view.percent,
          },
          h('span', { style: `width: ${view.percent}%` }),
        ),
        h(
          'p',
          { class: 'muted step-figures' },
          `${view.percent} % maîtrisé · seuil ${step.threshold} % · environ ${step.estimatedMinutes} min`,
        ),
      ),
    !step.available &&
      h('p', { class: 'muted step-figures' }, `Environ ${step.estimatedMinutes} min`),
    detail && h('p', { class: 'step-detail' }, detail),
  );
}

/** @type {import('../router.js').View} */
export function dashboardView(container) {
  const progress = getProgress();
  const views = computeStepViews(progress, steps, Date.now());
  const global = computeGlobalPercent(views);
  const available = views.filter((v) => v.step.available);
  const acquiredCount = available.filter((v) => v.acquiredBy).length;
  const next = nextActivity(progress, views, RULE_MODES);
  const titles = new Map(steps.map((s) => [s.id, s.title]));
  const offerPlacement = shouldOfferPlacement(progress);
  const toReview = countToReview(progress);

  const redraw = () => {
    container.replaceChildren();
    dashboardView(container);
  };

  append(
    container,
    !isPersistent() &&
      h(
        'p',
        { class: 'notice', role: 'status' },
        'Votre progression ne peut pas être enregistrée sur cet appareil (stockage indisponible).',
      ),

    offerPlacement &&
      h(
        'section',
        { class: 'card stack', 'aria-labelledby': 'welcome-title' },
        h('h2', { id: 'welcome-title' }, 'Bienvenue !'),
        h(
          'p',
          null,
          'Vous connaissez déjà un peu l’arabe ? Un court test permet de passer directement aux étapes qui vous conviennent.',
        ),
        h('a', { class: 'btn btn-primary', href: '#/positionnement' }, 'Passer le test'),
        h(
          'button',
          {
            class: 'btn',
            type: 'button',
            onclick: () => {
              updateProgress((p) => skipPlacement(p, Date.now()));
              redraw();
            },
          },
          'Commencer depuis le début',
        ),
      ),

    h(
      'section',
      { class: 'card mastery', 'aria-labelledby': 'pathway-title' },
      h('h1', { id: 'pathway-title' }, 'Mon parcours'),
      h('p', { class: 'mastery-percent' }, `${global} %`),
      h(
        'div',
        {
          class: 'progress-bar',
          role: 'progressbar',
          'aria-label': 'Progression globale dans le parcours',
          'aria-valuemin': 0,
          'aria-valuemax': 100,
          'aria-valuenow': global,
        },
        h('span', { style: `width: ${global}%` }),
      ),
      h(
        'p',
        { class: 'muted' },
        `${acquiredCount} étape${acquiredCount > 1 ? 's' : ''} acquise${acquiredCount > 1 ? 's' : ''} sur ${available.length}`,
      ),
    ),

    // v5 : éléments ratés à revoir en priorité.
    toReview > 0 &&
      h(
        'section',
        { class: 'card stack', 'aria-labelledby': 'review-title' },
        h('h2', { id: 'review-title' }, 'Revoir les erreurs'),
        h(
          'p',
          { class: 'muted' },
          `${toReview} élément${toReview > 1 ? 's' : ''} raté${toReview > 1 ? 's' : ''} récemment (lettres, signes, mots).`,
        ),
        h('a', { class: 'btn btn-primary', href: '#/revoir' }, 'Revoir mes erreurs'),
      ),

    h(
      'ol',
      { class: 'pathway', 'aria-label': 'Étapes du parcours' },
      views.map((view, i) => stepItem(view, i + 1, titles)),
    ),

    h(
      'section',
      { class: 'card stack', 'aria-label': 'Autres actions' },
      !offerPlacement &&
        h('a', { class: 'btn', href: '#/positionnement' }, 'Refaire le test de positionnement'),
      // v8
      h('a', { class: 'btn', href: '#/carnet' }, 'Carnet de révision'),
      h('a', { class: 'btn', href: '#/statistiques' }, 'Mes statistiques'),
      h('a', { class: 'btn', href: '#/sauvegarde' }, 'Exporter ou importer ma progression'),
      h(
        'button',
        {
          class: 'btn btn-danger',
          type: 'button',
          onclick: () => {
            if (window.confirm('Effacer toute votre progression ? Cette action est définitive.')) {
              resetProgress();
              navigate('/');
              // Le hash ne change pas si l'on est déjà sur l'accueil : on redessine.
              redraw();
            }
          },
        },
        'Réinitialiser ma progression',
      ),
    ),

    // Bouton « Continuer », fixé au-dessus de la barre de navigation.
    h('div', { class: 'continue-spacer', 'aria-hidden': 'true' }),
    h(
      'div',
      { class: 'continue-bar' },
      next.path
        ? h(
            'a',
            {
              class: 'btn btn-primary btn-continue',
              href: `#${next.path}`,
              'aria-describedby': 'continue-detail',
            },
            'Continuer',
          )
        : h('button', { class: 'btn btn-continue', type: 'button', disabled: true }, 'Continuer'),
      h(
        'p',
        { id: 'continue-detail', class: 'continue-detail' },
        next.stepId
          ? `${titles.get(next.stepId)} · ${next.kind === 'review' ? 'Révision · ' : ''}${next.label}`
          : `${next.label} : revenez plus tard pour vos prochaines révisions.`,
      ),
    ),
  );
}
