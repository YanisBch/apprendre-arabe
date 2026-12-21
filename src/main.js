// Point d'entrée de l'application : mise en page générale et routes.

// Police Amiri, sous-ensemble arabe uniquement, embarquée dans l'application
// (aucune requête externe, fonctionne hors ligne).
import '@fontsource/amiri/arabic-400.css';
import '@fontsource/amiri/arabic-700.css';
import './styles/main.css';

import { stopAudio } from './components/audioButton.js';
import { arabic, h } from './components/dom.js';
import { mountStorageAlert } from './components/storageAlert.js';
import { applyPreferences } from './core/preferences.js';
import { getProgress } from './store.js';
import { startRouter } from './router.js';
import { alphabetHubView } from './views/alphabetHub.js';
import { backupView } from './views/backup.js';
import { settingsView } from './views/settings.js';
import {
  classificationView,
  hamzaView,
  soundPairsExerciseView,
  soundPairsLessonView,
  sunMoonLessonView,
  transformationView,
} from './views/basics/letters.js';
import {
  correctionView,
  vocalizationDictationView,
  vowelReadingView,
  vowelsLessonView,
} from './views/basics/vowels.js';
import { comprehensionHubView } from './views/comprehension/hub.js';
import { affixSessionView, surahQuizView, wordSessionView } from './views/comprehension/session.js';
import { surahView } from './views/comprehension/surah.js';
import { dashboardView } from './views/dashboard.js';
import { discoveryStartView, discoveryView } from './views/discovery.js';
import { grammarHubView } from './views/grammar/hub.js';
import { accordView, verbMoodsView } from './views/grammar/irab.js';
import { pauseView } from './views/grammar/pause.js';
import { practiceView } from './views/grammar/practice.js';
import { ruleStartView, ruleView } from './views/grammar/rule.js';
import { harakaDiscoveryStartView, harakaDiscoveryView } from './views/harakat/discovery.js';
import { harakatHubView } from './views/harakat/hub.js';
import { harakaRecognitionView } from './views/harakat/recognition.js';
import { lessonView } from './views/lesson.js';
import { matchingView } from './views/matching.js';
import { placementView } from './views/placement.js';
import { practiceView as practiceHubView } from './views/practice.js';
import { dictationView } from './views/reading/dictation.js';
import { fatihaView } from './views/reading/fatiha.js';
import { guidedReadingView } from './views/reading/guided.js';
import { freeReadingView } from './views/reading/free.js';
import { listenView } from './views/reading/listen.js';
import { memorizeView } from './views/tracking/memorize.js';
import { notebookView } from './views/tracking/notebook.js';
import { statsView } from './views/tracking/stats.js';
import { readingHubView } from './views/reading/hub.js';
import { recognitionView } from './views/recognition.js';
import { reviewView } from './views/review.js';

/**
 * Routes de l'application. `nav` indique l'onglet de la barre du bas à mettre en évidence
 * (v10 : `home` Parcours, `understand` Comprendre (v12), `practice` Pratiquer, `settings` Réglages).
 * Les routes de la v1 (alphabet) sont inchangées.
 * v10 : `immersive` masque la barre du bas (leçon courte : un seul fil, sans écran de choix).
 * @type {import('./router.js').Route[]}
 */
const routes = [
  { pattern: '/', view: dashboardView, title: 'Parcours', nav: 'home' },
  // Parcours (v4)
  {
    pattern: '/positionnement',
    view: placementView,
    title: 'Test de positionnement',
    nav: 'home',
  },
  // Leçon courte (v10) : « Continuer », ou une étape ouverte de la carte
  { pattern: '/lecon', view: lessonView, title: 'Leçon', nav: 'home', immersive: true },
  { pattern: '/lecon/:stepId', view: lessonView, title: 'Leçon', nav: 'home', immersive: true },
  // Comprendre (v12) : le sens des mots et des versets
  { pattern: '/comprendre', view: comprehensionHubView, title: 'Comprendre', nav: 'understand' },
  {
    pattern: '/comprendre/mots',
    view: wordSessionView,
    title: 'Mots fréquents',
    nav: 'understand',
  },
  {
    pattern: '/comprendre/morceaux',
    view: affixSessionView,
    title: 'Morceaux collés',
    nav: 'understand',
  },
  {
    pattern: '/comprendre/sourate/:number',
    view: surahView,
    title: 'Sourate mot à mot',
    nav: 'understand',
  },
  {
    pattern: '/comprendre/sourate/:number/exercice',
    view: surahQuizView,
    title: 'Comprendre la sourate',
    nav: 'understand',
  },
  // Pratiquer (v10) : les modes secondaires et l'accès à tous les exercices
  { pattern: '/pratiquer', view: practiceHubView, title: 'Pratiquer', nav: 'practice' },
  // Revoir les erreurs (v5)
  { pattern: '/revoir', view: reviewView, title: 'Revoir les erreurs', nav: 'practice' },
  // Sauvegarde (v5)
  { pattern: '/sauvegarde', view: backupView, title: 'Sauvegarde', nav: 'settings' },
  // Réglages (v8)
  { pattern: '/reglages', view: settingsView, title: 'Réglages', nav: 'settings' },
  // Module Alphabet (v1)
  { pattern: '/alphabet', view: alphabetHubView, title: 'Alphabet', nav: 'practice' },
  { pattern: '/decouverte', view: discoveryStartView, title: 'Découverte', nav: 'practice' },
  { pattern: '/decouverte/:id', view: discoveryView, title: 'Découverte', nav: 'practice' },
  { pattern: '/reconnaissance', view: recognitionView, title: 'Reconnaissance', nav: 'practice' },
  { pattern: '/association', view: matchingView, title: 'Association', nav: 'practice' },
  // Bases sur les lettres (v6)
  { pattern: '/alphabet/hamza', view: hamzaView, title: 'La hamza', nav: 'practice' },
  {
    pattern: '/alphabet/solaires',
    view: sunMoonLessonView,
    title: 'Lettres solaires et lunaires',
    nav: 'practice',
  },
  {
    pattern: '/alphabet/solaires/classement',
    view: classificationView,
    title: 'Solaire ou lunaire ?',
    nav: 'practice',
  },
  {
    pattern: '/alphabet/solaires/transformation',
    view: transformationView,
    title: 'Ajouter ال et prononcer',
    nav: 'practice',
  },
  { pattern: '/alphabet/sons', view: soundPairsLessonView, title: 'Sons proches', nav: 'practice' },
  {
    pattern: '/alphabet/sons/exercice',
    view: soundPairsExerciseView,
    title: 'Sons proches',
    nav: 'practice',
  },
  // Module Harakāt (v2)
  { pattern: '/harakat', view: harakatHubView, title: 'Harakāt', nav: 'practice' },
  {
    pattern: '/harakat/decouverte',
    view: harakaDiscoveryStartView,
    title: 'Découverte des harakāt',
    nav: 'practice',
  },
  {
    pattern: '/harakat/decouverte/:id',
    view: harakaDiscoveryView,
    title: 'Découverte des harakāt',
    nav: 'practice',
  },
  {
    pattern: '/harakat/reconnaissance',
    view: harakaRecognitionView,
    title: 'Reconnaissance des harakāt',
    nav: 'practice',
  },
  // Bases sur les voyelles (v6)
  {
    pattern: '/harakat/voyelles',
    view: vowelsLessonView,
    title: 'Voyelles et signes d’appui',
    nav: 'practice',
  },
  {
    pattern: '/harakat/lire',
    view: vowelReadingView,
    title: 'Identifier et lire',
    nav: 'practice',
  },
  {
    pattern: '/harakat/dictee',
    view: vocalizationDictationView,
    title: 'Dictée des voyelles',
    nav: 'practice',
  },
  {
    pattern: '/harakat/erreurs',
    view: correctionView,
    title: 'Erreurs fréquentes',
    nav: 'practice',
  },
  // Module Lecture (v2)
  { pattern: '/lecture', view: readingHubView, title: 'Lecture', nav: 'practice' },
  { pattern: '/lecture/guidee', view: guidedReadingView, title: 'Lecture guidée', nav: 'practice' },
  { pattern: '/lecture/dictee', view: dictationView, title: 'Dictée visuelle', nav: 'practice' },
  { pattern: '/lecture/fatiha', view: fatihaView, title: 'Al-Fātiḥa', nav: 'practice' },
  // Lecture libre (v5)
  { pattern: '/lecture/libre', view: freeReadingView, title: 'Lecture libre', nav: 'practice' },
  {
    pattern: '/lecture/libre/:id',
    view: freeReadingView,
    title: 'Lecture libre',
    nav: 'practice',
  },
  // Écouter et répéter (v7)
  { pattern: '/lecture/ecouter', view: listenView, title: 'Écouter et répéter', nav: 'practice' },
  {
    pattern: '/lecture/ecouter/:id',
    view: listenView,
    title: 'Écouter et répéter',
    nav: 'practice',
  },
  // Révision et suivi (v8)
  { pattern: '/carnet', view: notebookView, title: 'Carnet de révision', nav: 'practice' },
  { pattern: '/statistiques', view: statsView, title: 'Mes statistiques', nav: 'settings' },
  {
    pattern: '/lecture/memoriser/:id',
    view: memorizeView,
    title: 'Mémoriser',
    nav: 'practice',
  },
  // Module Grammaire (v3)
  { pattern: '/grammaire', view: grammarHubView, title: 'Grammaire', nav: 'practice' },
  { pattern: '/grammaire/regle', view: ruleStartView, title: 'Explication', nav: 'practice' },
  { pattern: '/grammaire/regle/:id', view: ruleView, title: 'Explication', nav: 'practice' },
  {
    pattern: '/grammaire/application',
    view: practiceView('application'),
    title: 'Application',
    nav: 'practice',
  },
  {
    pattern: '/grammaire/identification',
    view: practiceView('identification'),
    title: 'Identification',
    nav: 'practice',
  },
  { pattern: '/grammaire/pause', view: pauseView, title: 'Lecture en pause', nav: 'practice' },
  // Iʿrāb (v7)
  { pattern: '/grammaire/accord', view: accordView, title: 'Accord', nav: 'practice' },
  { pattern: '/grammaire/modes', view: verbMoodsView, title: 'Modes du verbe', nav: 'practice' },
];

// v10 : trois entrées ; v12 : « Comprendre » s'y ajoute. Les modules (Alphabet, Harakāt, Lecture, Grammaire) et les modes
// secondaires sont dans « Pratiquer » ; tous les anciens chemins fonctionnent toujours.
const NAV_ITEMS = [
  { id: 'home', href: '#/', icon: '⌂', label: 'Parcours' },
  { id: 'understand', href: '#/comprendre', icon: 'فهم', label: 'Comprendre', arabicIcon: true },
  { id: 'practice', href: '#/pratiquer', icon: 'ب', label: 'Pratiquer', arabicIcon: true },
  { id: 'settings', href: '#/reglages', icon: '⚙', label: 'Réglages' },
];

// v8 : thème et taille du texte arabe choisis, appliqués avant le premier affichage.
applyPreferences(getProgress());

const main = h('main', { id: 'main' });
// v8 : emplacement du bandeau d'alerte du stockage, au-dessus de chaque écran.
const storageAlertSlot = h('div', { class: 'storage-alert-slot' });
const navLinks = NAV_ITEMS.map((item) =>
  h(
    'a',
    { href: item.href, dataset: { nav: item.id } },
    item.arabicIcon
      ? arabic('span', item.icon, { class: 'icon', 'aria-hidden': 'true' })
      : h('span', { class: 'icon', 'aria-hidden': 'true' }, item.icon),
    item.label,
  ),
);

document
  .querySelector('#app')
  .replaceChildren(
    h(
      'header',
      { class: 'app-header' },
      h(
        'div',
        { class: 'app-header-inner' },
        h(
          'a',
          { class: 'brand', href: '#/' },
          arabic('span', 'ا ب ت', { 'aria-hidden': 'true' }),
          h('span', null, 'Apprendre l’arabe'),
        ),
      ),
    ),
    storageAlertSlot,
    main,
    h('nav', { class: 'bottom-nav', 'aria-label': 'Navigation principale' }, navLinks),
  );

const refreshStorageAlert = mountStorageAlert(storageAlertSlot);

startRouter({
  routes,
  container: main,
  onChange: (route) => {
    stopAudio(); // v5 : un son (en boucle notamment) ne continue pas sur l'écran suivant
    refreshStorageAlert(); // v8
    document.body.classList.toggle('is-immersive', Boolean(route.immersive)); // v10
    for (const link of navLinks) {
      if (link.dataset.nav === route.nav) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
  },
});
