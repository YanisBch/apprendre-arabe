// Écoute (v5) : vitesse retenue, boucle, lecteur unique.
import { describe, expect, it, vi } from 'vitest';
import {
  applyPlaybackSettings,
  createPlayer,
  formatRate,
  getPlaybackRate,
  setPlaybackRate,
} from './playback.js';
import { createEmptyProgress } from './progress.js';

/** Faux élément audio : enregistre ce qu'on lui fait. */
class FakeAudio extends EventTarget {
  constructor(url, { fail = false } = {}) {
    super();
    this.url = url;
    this.fail = fail;
    this.playbackRate = 1;
    this.defaultPlaybackRate = 1;
    this.preservesPitch = false;
    this.loop = false;
    this.currentTime = 0;
    this.paused = true;
  }
  play() {
    if (this.fail) return Promise.reject(new Error('NotSupportedError'));
    this.paused = false;
    return Promise.resolve();
  }
  pause() {
    this.paused = true;
  }
  end() {
    this.dispatchEvent(new Event('ended'));
  }
}

function setup(options) {
  const created = [];
  const player = createPlayer((url) => {
    const audio = new FakeAudio(url, options);
    created.push(audio);
    return audio;
  });
  return { player, created };
}

describe('vitesse enregistrée', () => {
  it('1× par défaut', () => {
    expect(getPlaybackRate(createEmptyProgress())).toBe(1);
    expect(getPlaybackRate({ version: 4 })).toBe(1);
  });

  it.each([0.5, 0.75, 1])('retient %s×', (rate) => {
    expect(getPlaybackRate(setPlaybackRate(createEmptyProgress(), rate))).toBe(rate);
  });

  it('ignore une vitesse non proposée (même objet)', () => {
    const progress = createEmptyProgress();
    expect(setPlaybackRate(progress, 2)).toBe(progress);
    expect(setPlaybackRate(progress, 1)).toBe(progress);
  });

  it('ne modifie pas la progression reçue', () => {
    const progress = createEmptyProgress();
    setPlaybackRate(progress, 0.5);
    expect(progress.preferences.playbackRate).toBe(1);
  });

  it('libellés à la française', () => {
    expect([0.5, 0.75, 1].map(formatRate)).toEqual(['0,5×', '0,75×', '1×']);
  });
});

describe('applyPlaybackSettings', () => {
  it('vitesse sans changer la hauteur de la voix, boucle', () => {
    const audio = new FakeAudio('a.mp3');
    applyPlaybackSettings(audio, { rate: 0.75, loop: true });
    expect(audio).toMatchObject({
      playbackRate: 0.75,
      defaultPlaybackRate: 0.75,
      preservesPitch: true,
      loop: true,
    });
  });
});

describe('lecteur unique', () => {
  it('joue à la vitesse demandée, en boucle si demandé', async () => {
    const { player, created } = setup();
    expect(await player.play('v.mp3', { rate: 0.5, loop: true, owner: 'verset' })).toBe(true);
    expect(created[0]).toMatchObject({
      url: 'v.mp3',
      playbackRate: 0.5,
      loop: true,
      paused: false,
    });
    expect(player.isPlaying('verset')).toBe(true);
  });

  it('lancer un son arrête le précédent', async () => {
    const { player, created } = setup();
    await player.play('a.mp3', { rate: 1, loop: true, owner: 'a' });
    await player.play('b.mp3', { rate: 1, loop: false, owner: 'b' });
    expect(created[0].paused).toBe(true);
    expect(player.isPlaying('a')).toBe(false);
    expect(player.isPlaying('b')).toBe(true);
  });

  it('arrêt : son en pause, remis au début, abonnés prévenus', async () => {
    const { player, created } = setup();
    const listener = vi.fn();
    player.subscribe(listener);
    await player.play('a.mp3', { rate: 1, loop: true, owner: 'a' });
    created[0].currentTime = 3;
    listener.mockClear();
    player.stop();
    expect(created[0]).toMatchObject({ paused: true, currentTime: 0 });
    expect(player.isPlaying('a')).toBe(false);
    expect(listener).toHaveBeenCalledOnce();
  });

  it('fin du son : plus en cours, sauf en boucle', async () => {
    const { player, created } = setup();
    await player.play('a.mp3', { rate: 1, loop: false, owner: 'a' });
    created[0].end();
    expect(player.isPlaying('a')).toBe(false);

    await player.play('b.mp3', { rate: 1, loop: true, owner: 'b' });
    created[1].end();
    expect(player.isPlaying('b')).toBe(true);
  });

  it('vitesse et boucle modifiables pendant la lecture', async () => {
    const { player, created } = setup();
    await player.play('a.mp3', { rate: 1, loop: false, owner: 'a' });
    player.setRate(0.5);
    player.setLoop(true);
    expect(created[0]).toMatchObject({ playbackRate: 0.5, loop: true, preservesPitch: true });
  });

  it('lecture impossible : renvoie false, rien en cours', async () => {
    const { player } = setup({ fail: true });
    expect(await player.play('a.mp3', { rate: 1, loop: false, owner: 'a' })).toBe(false);
    expect(player.isPlaying('a')).toBe(false);
  });

  it('se désabonner', async () => {
    const { player } = setup();
    const listener = vi.fn();
    const unsubscribe = player.subscribe(listener);
    unsubscribe();
    await player.play('a.mp3', { rate: 1, loop: false });
    expect(listener).not.toHaveBeenCalled();
  });
});
