// Point d'entrée de l'application : mise en page générale et routes.

// Police Amiri, sous-ensemble arabe uniquement, embarquée dans l'application
// (aucune requête externe, fonctionne hors ligne).
import '@fontsource/amiri/arabic-400.css';
import '@fontsource/amiri/arabic-700.css';
import './styles/main.css';

import { arabic, h } from './components/dom.js';
import { startRouter } from './router.js';
import { dashboardView } from './views/dashboard.js';
import { discoveryStartView, discoveryView } from './views/discovery.js';
import { matchingView } from './views/matching.js';
import { recognitionView } from './views/recognition.js';

/** @type {import('./router.js').Route[]} */
const routes = [
  { pattern: '/', view: dashboardView, title: 'Accueil', nav: 'home' },
  { pattern: '/decouverte', view: discoveryStartView, title: 'Découverte', nav: 'discovery' },
  { pattern: '/decouverte/:id', view: discoveryView, title: 'Découverte', nav: 'discovery' },
  {
    pattern: '/reconnaissance',
    view: recognitionView,
    title: 'Reconnaissance',
    nav: 'recognition',
  },
  { pattern: '/association', view: matchingView, title: 'Association', nav: 'matching' },
];

const NAV_ITEMS = [
  { id: 'home', href: '#/', icon: '⌂', label: 'Accueil' },
  { id: 'discovery', href: '#/decouverte', icon: 'ب', label: 'Découvrir', arabicIcon: true },
  { id: 'recognition', href: '#/reconnaissance', icon: '◎', label: 'Reconnaître' },
  { id: 'matching', href: '#/association', icon: '⇄', label: 'Associer' },
];

const main = h('main', { id: 'main' });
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
        'a',
        { class: 'brand', href: '#/' },
        arabic('span', 'ا ب ت', { 'aria-hidden': 'true' }),
        h('span', null, 'Apprendre l’arabe'),
      ),
    ),
    main,
    h('nav', { class: 'bottom-nav', 'aria-label': 'Navigation principale' }, navLinks),
  );

startRouter({
  routes,
  container: main,
  onChange: (route) => {
    for (const link of navLinks) {
      if (link.dataset.nav === route.nav) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
  },
});
