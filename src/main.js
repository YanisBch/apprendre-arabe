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
 * Routes de l'application. `nav` indique l'onglet de la barre du bas à mettre en évidence.
 * Les routes de la v1 (alphabet) sont inchangées.
 * v10 : `immersive` masque la barre du bas (leçon courte : un seul fil, sans écran de choix).
 * @type {import('./router.js').Route[]}
 */
const routes = [
  { pattern: '/', view: dashboardView, title: 'Accueil', nav: 'home' },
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
  // Pratiquer (v10) : les modes secondaires et l'accès à tous les exercices
  { pattern: '/pratiquer', view: practiceHubView, title: 'Pratiquer', nav: 'home' },
  // Revoir les erreurs (v5)
  { pattern: '/revoir', view: reviewView, title: 'Revoir les erreurs', nav: 'home' },
  // Sauvegarde (v5)
  { pattern: '/sauvegarde', view: backupView, title: 'Sauvegarde', nav: 'home' },
  // Réglages (v8)
  { pattern: '/reglages', view: settingsView, title: 'Réglages', nav: 'home' },
  // Module Alphabet (v1)
  { pattern: '/alphabet', view: alphabetHubView, title: 'Alphabet', nav: 'alphabet' },
  { pattern: '/decouverte', view: discoveryStartView, title: 'Découverte', nav: 'alphabet' },
  { pattern: '/decouverte/:id', view: discoveryView, title: 'Découverte', nav: 'alphabet' },
  { pattern: '/reconnaissance', view: recognitionView, title: 'Reconnaissance', nav: 'alphabet' },
  { pattern: '/association', view: matchingView, title: 'Association', nav: 'alphabet' },
  // Bases sur les lettres (v6)
  { pattern: '/alphabet/hamza', view: hamzaView, title: 'La hamza', nav: 'alphabet' },
  {
    pattern: '/alphabet/solaires',
    view: sunMoonLessonView,
    title: 'Lettres solaires et lunaires',
    nav: 'alphabet',
  },
  {
    pattern: '/alphabet/solaires/classement',
    view: classificationView,
    title: 'Solaire ou lunaire ?',
    nav: 'alphabet',
  },
  {
    pattern: '/alphabet/solaires/transformation',
    view: transformationView,
    title: 'Ajouter ال et prononcer',
    nav: 'alphabet',
  },
  { pattern: '/alphabet/sons', view: soundPairsLessonView, title: 'Sons proches', nav: 'alphabet' },
  {
    pattern: '/alphabet/sons/exercice',
    view: soundPairsExerciseView,
    title: 'Sons proches',
    nav: 'alphabet',
  },
  // Module Harakāt (v2)
  { pattern: '/harakat', view: harakatHubView, title: 'Harakāt', nav: 'harakat' },
  {
    pattern: '/harakat/decouverte',
    view: harakaDiscoveryStartView,
    title: 'Découverte des harakāt',
    nav: 'harakat',
  },
  {
    pattern: '/harakat/decouverte/:id',
    view: harakaDiscoveryView,
    title: 'Découverte des harakāt',
    nav: 'harakat',
  },
  {
    pattern: '/harakat/reconnaissance',
    view: harakaRecognitionView,
    title: 'Reconnaissance des harakāt',
    nav: 'harakat',
  },
  // Bases sur les voyelles (v6)
  {
    pattern: '/harakat/voyelles',
    view: vowelsLessonView,
    title: 'Voyelles et signes d’appui',
    nav: 'harakat',
  },
  { pattern: '/harakat/lire', view: vowelReadingView, title: 'Identifier et lire', nav: 'harakat' },
  {
    pattern: '/harakat/dictee',
    view: vocalizationDictationView,
    title: 'Dictée des voyelles',
    nav: 'harakat',
  },
  {
    pattern: '/harakat/erreurs',
    view: correctionView,
    title: 'Erreurs fréquentes',
    nav: 'harakat',
  },
  // Module Lecture (v2)
  { pattern: '/lecture', view: readingHubView, title: 'Lecture', nav: 'reading' },
  { pattern: '/lecture/guidee', view: guidedReadingView, title: 'Lecture guidée', nav: 'reading' },
  { pattern: '/lecture/dictee', view: dictationView, title: 'Dictée visuelle', nav: 'reading' },
  { pattern: '/lecture/fatiha', view: fatihaView, title: 'Al-Fātiḥa', nav: 'reading' },
  // Lecture libre (v5)
  { pattern: '/lecture/libre', view: freeReadingView, title: 'Lecture libre', nav: 'reading' },
  {
    pattern: '/lecture/libre/:id',
    view: freeReadingView,
    title: 'Lecture libre',
    nav: 'reading',
  },
  // Écouter et répéter (v7)
  { pattern: '/lecture/ecouter', view: listenView, title: 'Écouter et répéter', nav: 'reading' },
  {
    pattern: '/lecture/ecouter/:id',
    view: listenView,
    title: 'Écouter et répéter',
    nav: 'reading',
  },
  // Révision et suivi (v8)
  { pattern: '/carnet', view: notebookView, title: 'Carnet de révision', nav: 'home' },
  { pattern: '/statistiques', view: statsView, title: 'Mes statistiques', nav: 'home' },
  {
    pattern: '/lecture/memoriser/:id',
    view: memorizeView,
    title: 'Mémoriser',
    nav: 'reading',
  },
  // Module Grammaire (v3)
  { pattern: '/grammaire', view: grammarHubView, title: 'Grammaire', nav: 'grammar' },
  { pattern: '/grammaire/regle', view: ruleStartView, title: 'Explication', nav: 'grammar' },
  { pattern: '/grammaire/regle/:id', view: ruleView, title: 'Explication', nav: 'grammar' },
  {
    pattern: '/grammaire/application',
    view: practiceView('application'),
    title: 'Application',
    nav: 'grammar',
  },
  {
    pattern: '/grammaire/identification',
    view: practiceView('identification'),
    title: 'Identification',
    nav: 'grammar',
  },
  { pattern: '/grammaire/pause', view: pauseView, title: 'Lecture en pause', nav: 'grammar' },
  // Iʿrāb (v7)
  { pattern: '/grammaire/accord', view: accordView, title: 'Accord', nav: 'grammar' },
  { pattern: '/grammaire/modes', view: verbMoodsView, title: 'Modes du verbe', nav: 'grammar' },
];

const NAV_ITEMS = [
  { id: 'home', href: '#/', icon: '⌂', label: 'Accueil' },
  { id: 'alphabet', href: '#/alphabet', icon: 'ب', label: 'Alphabet', arabicIcon: true },
  { id: 'harakat', href: '#/harakat', icon: 'بَ', label: 'Harakāt', arabicIcon: true },
  { id: 'reading', href: '#/lecture', icon: 'كَتَبَ', label: 'Lecture', arabicIcon: true },
  { id: 'grammar', href: '#/grammaire', icon: 'ال', label: 'Grammaire', arabicIcon: true },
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

document.querySelector('#app').replaceChildren(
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
      // v8 : réglages (thème, taille du texte arabe, raccourcis)
      h(
        'a',
        { class: 'settings-link', href: '#/reglages', 'aria-label': 'Réglages', title: 'Réglages' },
        h('span', { 'aria-hidden': 'true' }, '⚙'),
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
