import { describe, expect, it } from 'vitest';
import { auditContent, formatReport, isQuranic } from './contentAudit.js';

const validLicence = { name: 'CC BY 3.0', status: 'validée' };
const pendingLicence = { name: 'CC BY 3.0', status: 'à valider' };

describe('auditContent', () => {
  it('ne signale rien quand tout est validé', () => {
    const report = auditContent([
      {
        file: 'a.json',
        entries: [
          { id: 'x', entry: { licence: validLicence } },
          {
            id: 'y',
            entry: {
              licence: validLicence,
              quran: { references: ['1:1'] },
              validation: { status: 'validé' },
            },
          },
        ],
      },
    ]);
    expect(report.ok).toBe(true);
    expect(report.totals).toEqual({
      entries: 2,
      withoutLicence: 0,
      licencePending: 0,
      quranPending: 0,
    });
  });

  it('signale l’absence de licence et la licence non validée', () => {
    const report = auditContent([
      {
        file: 'a.json',
        entries: [
          { id: 'x', entry: {} },
          { id: 'y', entry: { licence: pendingLicence } },
        ],
      },
    ]);
    expect(report.files[0].withoutLicence).toEqual(['x']);
    expect(report.files[0].licencePending).toEqual(['y']);
    expect(report.ok).toBe(false);
  });

  it('signale le texte coranique encore à valider', () => {
    const report = auditContent([
      {
        file: 'a.json',
        entries: [
          {
            id: 'q',
            entry: {
              licence: validLicence,
              quran: { references: ['2:2'] },
              validation: { status: 'à valider' },
            },
          },
          { id: 'r', entry: { licence: validLicence, quran: { references: ['2:3'] } } },
          { id: 'p', entry: { licence: validLicence } },
        ],
      },
    ]);
    expect(report.files[0].quranPending).toEqual(['q', 'r']);
  });

  it('applique la licence et le caractère coranique déclarés au niveau du fichier', () => {
    const report = auditContent([
      {
        file: 'fatiha.json',
        quranic: true,
        defaultLicence: pendingLicence,
        entries: [{ id: '1-1', entry: { validation: { status: 'à valider' } } }],
      },
    ]);
    expect(report.files[0]).toMatchObject({
      withoutLicence: [],
      licencePending: ['1-1'],
      quranPending: ['1-1'],
    });
  });

  it('isQuranic', () => {
    expect(isQuranic({ quran: { references: [] } })).toBe(true);
    expect(isQuranic({})).toBe(false);
    expect(isQuranic({}, true)).toBe(true);
  });
});

describe('formatReport', () => {
  it('produit un rapport lisible, avec le verdict', () => {
    const text = formatReport(
      auditContent([
        {
          file: 'a.json',
          entries: Array.from({ length: 15 }, (_, i) => ({ id: `e${i}`, entry: {} })),
        },
      ]),
      { maxIds: 3 },
    );
    expect(text).toContain('a.json (15 éléments)');
    expect(text).toContain('sans licence : 15 — e0, e1, e2… (+12)');
    expect(text).toContain('✗ Contenu non prêt pour la publication.');
  });

  it('indique quand le contenu est prêt', () => {
    const text = formatReport(auditContent([{ file: 'a.json', entries: [] }]));
    expect(text).toContain('✓ rien à signaler');
    expect(text).toContain('✓ Prêt pour la publication.');
  });
});
