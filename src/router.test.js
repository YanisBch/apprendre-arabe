import { describe, expect, it } from 'vitest';
import { matchPath } from './router.js';

describe('matchPath', () => {
  it('reconnaît un chemin exact', () => {
    expect(matchPath('/', '/')).toEqual({});
    expect(matchPath('/association', '/association')).toEqual({});
  });

  it('extrait les paramètres', () => {
    expect(matchPath('/decouverte/:id', '/decouverte/ba')).toEqual({ id: 'ba' });
  });

  it('refuse un chemin différent', () => {
    expect(matchPath('/decouverte/:id', '/decouverte')).toBeNull();
    expect(matchPath('/association', '/reconnaissance')).toBeNull();
  });
});
