import { describe, expect, it } from 'vitest';
import { splitArabicRuns } from './richText.js';

describe('splitArabicRuns', () => {
  it('sépare les passages arabes du texte français', () => {
    expect(splitArabicRuns('Les lettres (ت ث د), le lām.')).toEqual([
      { text: 'Les lettres (', arabic: false },
      { text: 'ت ث د', arabic: true },
      { text: '), le lām.', arabic: false },
    ]);
  });

  it('garde les signes de vocalisation dans le passage arabe', () => {
    expect(splitArabicRuns('الشَّمْسُ (aš-šamsu)')[0]).toEqual({ text: 'الشَّمْسُ', arabic: true });
  });

  it('texte sans arabe : un seul morceau', () => {
    expect(splitArabicRuns('Bonjour')).toEqual([{ text: 'Bonjour', arabic: false }]);
  });
});
