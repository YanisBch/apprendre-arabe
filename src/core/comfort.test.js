// Confort (v8) : thème, taille du texte arabe, raccourcis clavier.
import { describe, expect, it } from 'vitest';
import { isValidProgress } from './migrations.js';
import { setPlaybackRate } from './playback.js';
import {
  ARABIC_SCALES,
  DEFAULT_ARABIC_SCALE,
  applyPreferences,
  formatScale,
  getArabicScale,
  getTheme,
  setArabicScale,
  setTheme,
  stepArabicScale,
} from './preferences.js';
import { createEmptyProgress } from './progress.js';
import { bindShortcuts, shortcutAction } from './shortcuts.js';
import { parseImport, serializeExport } from './backup.js';

describe('préférences de confort', () => {
  it('par défaut : thème de l’appareil, taille normale', () => {
    const p = createEmptyProgress();
    expect(getTheme(p)).toBe('system');
    expect(getArabicScale(p)).toBe(1);
    expect(p.preferences).toEqual({ playbackRate: 1 }); // rien n'est ajouté tant qu'on ne choisit pas
  });

  it('enregistre le thème et la taille sans toucher à la vitesse de lecture', () => {
    let p = setPlaybackRate(createEmptyProgress(), 0.75);
    p = setTheme(p, 'dark');
    p = setArabicScale(p, 1.3);
    expect(p.preferences).toEqual({ playbackRate: 0.75, theme: 'dark', arabicScale: 1.3 });
    expect(isValidProgress(p)).toBe(true);
  });

  it('ignore une valeur inconnue, et ne change rien si la valeur est déjà là', () => {
    const p = createEmptyProgress();
    expect(setTheme(p, 'rose')).toBe(p);
    expect(setArabicScale(p, 9)).toBe(p);
    expect(setArabicScale(p, DEFAULT_ARABIC_SCALE)).toBe(p);
    expect(getTheme({ preferences: { theme: 'rose' } })).toBe('system');
    expect(getArabicScale({ preferences: { arabicScale: 'grand' } })).toBe(1);
  });

  it('A+ / A− : taille suivante ou précédente, sans dépasser les bornes', () => {
    let p = stepArabicScale(createEmptyProgress(), 1);
    expect(getArabicScale(p)).toBe(1.15);
    for (let i = 0; i < 10; i += 1) p = stepArabicScale(p, 1);
    expect(getArabicScale(p)).toBe(ARABIC_SCALES.at(-1));
    for (let i = 0; i < 10; i += 1) p = stepArabicScale(p, -1);
    expect(getArabicScale(p)).toBe(ARABIC_SCALES[0]);
    expect(formatScale(1.15)).toBe('115 %');
  });

  it('sont exportées et réimportées avec la progression', () => {
    const p = setArabicScale(setTheme(createEmptyProgress(), 'light'), 1.5);
    const result = parseImport(serializeExport(p, 0));
    expect(result.progress.preferences).toEqual({
      playbackRate: 1,
      theme: 'light',
      arabicScale: 1.5,
    });
  });

  it('appliquées au document : data-theme et --arabic-scale', () => {
    const root = {
      dataset: {},
      style: {
        props: {},
        setProperty(k, v) {
          this.props[k] = v;
        },
      },
    };
    const doc = { documentElement: root };
    applyPreferences(setArabicScale(setTheme(createEmptyProgress(), 'dark'), 1.3), doc);
    expect(root.dataset.theme).toBe('dark');
    expect(root.style.props['--arabic-scale']).toBe('1.3');
    applyPreferences(createEmptyProgress(), doc);
    expect(root.dataset.theme).toBeUndefined();
    expect(root.style.props['--arabic-scale']).toBe('1');
  });
});

describe('raccourcis clavier', () => {
  const key = (k, extra = {}) => ({ key: k, target: { tagName: 'BODY' }, ...extra });

  it.each([
    [' ', 'toggle'],
    ['ArrowRight', 'next'],
    ['n', 'next'],
    ['ArrowLeft', 'previous'],
    ['P', 'previous'],
    ['r', 'repeat'],
    ['x', null],
    ['Enter', null],
  ])('%j → %s', (k, action) => {
    expect(shortcutAction(key(k))).toBe(action);
  });

  it('ignorés pendant une saisie, avec Ctrl/Alt/⌘, ou touche maintenue', () => {
    expect(shortcutAction(key('n', { target: { tagName: 'TEXTAREA' } }))).toBeNull();
    expect(shortcutAction(key(' ', { target: { tagName: 'INPUT' } }))).toBeNull();
    expect(
      shortcutAction(key('r', { target: { tagName: 'DIV', isContentEditable: true } })),
    ).toBeNull();
    expect(shortcutAction(key('ArrowRight', { ctrlKey: true }))).toBeNull();
    expect(shortcutAction(key('r', { metaKey: true }))).toBeNull();
    expect(shortcutAction(key('n', { repeat: true }))).toBeNull();
  });

  it('sur un bouton, Espace garde son rôle ; flèches et lettres restent des raccourcis', () => {
    expect(shortcutAction(key(' ', { target: { tagName: 'BUTTON' } }))).toBeNull();
    expect(shortcutAction(key('ArrowRight', { target: { tagName: 'BUTTON' } }))).toBe('next');
    expect(shortcutAction(key('r', { target: { tagName: 'A' } }))).toBe('repeat');
  });

  it('branchés puis retirés ; Espace ne fait pas défiler la page', () => {
    const listeners = new Set();
    const doc = {
      addEventListener: (_t, fn) => listeners.add(fn),
      removeEventListener: (_t, fn) => listeners.delete(fn),
    };
    const calls = [];
    const unbind = bindShortcuts(
      { toggle: () => calls.push('toggle'), next: () => calls.push('next') },
      doc,
    );
    let prevented = false;
    for (const fn of listeners) fn({ ...key(' '), preventDefault: () => (prevented = true) });
    for (const fn of listeners) fn({ ...key('r'), preventDefault: () => {} }); // pas de gestionnaire
    expect(calls).toEqual(['toggle']);
    expect(prevented).toBe(true);
    unbind();
    expect(listeners.size).toBe(0);
  });
});
