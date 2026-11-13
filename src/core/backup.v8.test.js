// Export et import, format de fichier 2 (v8) : numéro de format, contenu annoncé, notes,
// carnet et journal compris, messages d'erreur qui nomment la partie abîmée.
import { describe, expect, it } from 'vitest';
import {
  EXPORT_FORMAT,
  EXPORT_FORMAT_VERSION,
  IMPORT_ERRORS,
  parseImport,
  parseImportDetailed,
  serializeExport,
  summarizeAll,
} from './backup.js';
import { recordVerseReading } from './notebook.js';
import { setNote } from './notes.js';
import { addListening } from './activity.js';
import { PROGRESS_VERSION, createEmptyProgress, recordItemAnswer } from './progress.js';
import fixtureV7 from '../test-utils/fixtures/localStorage-v7.json';

const NOW = Date.UTC(2026, 10, 13, 9);

function sample() {
  let p = recordItemAnswer(createEmptyProgress(), 'words', 'kitab', false, NOW);
  p = setNote(p, 'letters', 'qaf', 'Je confonds avec kāf.', NOW);
  p = recordVerseReading(p, '1-2', true, NOW);
  p = recordItemAnswer(p, 'irab', 'accord:mafoul', true, NOW);
  return addListening(p, 120_000, NOW);
}

describe('export (format 2)', () => {
  it('porte le numéro de format, la date, ce qu’il contient et ce qu’il ne contient pas', () => {
    const file = JSON.parse(serializeExport(sample(), NOW));
    expect(file).toMatchObject({
      format: EXPORT_FORMAT,
      formatVersion: 2,
      exportedAt: '2026-11-13T09:00:00.000Z',
    });
    expect(EXPORT_FORMAT_VERSION).toBe(2);
    expect(file.contents.join(' ')).toMatch(/notes.*carnet/);
    expect(file.notIncluded).toMatch(/enregistrements audio/);
  });

  it('aller-retour : progression, notes, carnet et journal identiques', () => {
    const progress = sample();
    const result = parseImportDetailed(serializeExport(progress, NOW));
    expect(result).toMatchObject({ ok: true, formatVersion: 2, fromVersion: progress.version });
    expect(result.progress).toEqual(progress);
    expect(result.progress.notes).toHaveProperty('letters:qaf');
    expect(result.progress.verses).toHaveProperty('1-2');
    expect(Object.values(result.progress.activity)[0].listeningMs).toBe(120_000);
  });

  it('chiffres clés complets', () => {
    expect(summarizeAll(sample())).toMatchObject({
      words: 1,
      notes: 1,
      verses: 1,
      irab: 1,
      activityDays: 1,
    });
  });
});

describe('import : formats et messages', () => {
  const wrap = (patch) =>
    JSON.stringify({ format: EXPORT_FORMAT, exportedAt: 'x', progress: sample(), ...patch });

  it('un fichier de format 1 (sans numéro, v5 à v7) est accepté et migré', () => {
    const v7 = JSON.parse(fixtureV7.localStorage['apprendre-arabe:progress']);
    const result = parseImportDetailed(
      JSON.stringify({ format: EXPORT_FORMAT, exportedAt: 'x', progress: v7 }),
    );
    expect(result).toMatchObject({ ok: true, formatVersion: 1, fromVersion: 7 });
    expect(result.progress.version).toBe(PROGRESS_VERSION); // v9 : jusqu'à la version actuelle
    expect(result.progress.notes).toEqual(v7.notes);
  });

  it.each([
    ['format de fichier trop récent', { formatVersion: 3 }, IMPORT_ERRORS.formatTooRecent(3)],
    ['numéro de format illisible', { formatVersion: 'deux' }, IMPORT_ERRORS.badFormatVersion],
    ['numéro de format nul', { formatVersion: 0 }, IMPORT_ERRORS.badFormatVersion],
    ['sans progression', { progress: undefined }, IMPORT_ERRORS.noProgress],
  ])('%s : refusé avec un message clair', (_name, patch, error) => {
    const text = JSON.stringify({ ...JSON.parse(wrap({})), ...patch });
    expect(parseImport(text)).toEqual({ ok: false, error });
  });

  it.each([
    ['notes', { notes: [] }, 'notes personnelles'],
    ['carnet', { verses: 'oui' }, 'carnet de révision (versets)'],
    ['journal', { activity: { hier: 1 } }, 'journal d’activité'],
    ['erreurs', { mistakes: { ba: 1 } }, 'éléments à revoir'],
  ])('%s abîmé : le message nomme la partie', (_name, patch, part) => {
    const result = parseImportDetailed(wrap({ progress: { ...sample(), ...patch } }));
    expect(result).toEqual({ ok: false, error: IMPORT_ERRORS.damagedPart(part) });
  });

  it('les autres erreurs restent inchangées', () => {
    expect(parseImportDetailed('pas du json')).toEqual({ ok: false, error: IMPORT_ERRORS.notJson });
    expect(parseImportDetailed('{"format":"autre"}')).toEqual({
      ok: false,
      error: IMPORT_ERRORS.notProgress,
    });
  });
});
