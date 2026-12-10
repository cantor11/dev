import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { buildMailtoDraft, isValidEmail } from '@/utils/contactValidation';
import { submitContactMessage, type ContactSubmission } from '@/utils/contactTransport';
import { createBoxBeam, createCylinderStrut, mergeIndexedGeometries } from '@/utils/geometryKit';
import { createLcg, createMulberry32 } from '@/utils/prng';
import { computeTargetDpr, maxDprForPreset } from '@/utils/qualityDpr';

describe('Shared utilities (DRY abstractions)', () => {
  it('merges indexed and non-indexed geometries and disposes both sources and intermediate clones', () => {
    const indexed = new THREE.BoxGeometry(1, 1, 1);
    const nonIndexed = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
    const disposeProto = vi.spyOn(THREE.BufferGeometry.prototype, 'dispose');

    const merged = mergeIndexedGeometries([indexed, nonIndexed]);
    expect(merged.getAttribute('position').count).toBeGreaterThan(0);
    // 2 source geometries + 1 intermediate toNonIndexed clone = 3 total disposes
    expect(disposeProto).toHaveBeenCalledTimes(3);

    merged.dispose();
    disposeProto.mockRestore();
  });

  it('builds oriented box beams and cylinder struts between arbitrary endpoints', () => {
    const a = new THREE.Vector3(0, 0, 0);
    const b = new THREE.Vector3(3, 4, 0);
    const beam = createBoxBeam(a, b, 0.2, 0.2);
    const strut = createCylinderStrut(a, b, 0.1);
    beam.computeBoundingBox();
    strut.computeBoundingBox();
    const beamCenter = beam.boundingBox?.getCenter(new THREE.Vector3());
    const strutCenter = strut.boundingBox?.getCenter(new THREE.Vector3());
    expect(beamCenter?.x).toBeCloseTo(1.5, 4);
    expect(beamCenter?.y).toBeCloseTo(2, 4);
    expect(strutCenter?.x).toBeCloseTo(1.5, 4);
    expect(strutCenter?.y).toBeCloseTo(2, 4);
    beam.dispose();
    strut.dispose();
  });

  it('validates email addresses with at least a 2-char TLD and builds encoded mailto drafts', () => {
    expect(isValidEmail('ana@empresa.com')).toBe(true);
    expect(isValidEmail('ana@empresa.co')).toBe(true);
    expect(isValidEmail('ana@empresa.c')).toBe(false);
    expect(isValidEmail('not-an-email')).toBe(false);

    const draft = buildMailtoDraft({
      to: 'jcantor.dev@gmail.com',
      subject: 'Datos & ETL',
      body: 'Hola Junior',
    });
    expect(draft.mailtoHref).toBe('mailto:jcantor.dev@gmail.com?subject=Datos%20%26%20ETL&body=Hola%20Junior');
    expect(draft.plainText).toBe('Datos & ETL\n\nHola Junior');
  });

  it('does not treat a rejected message or a lost response as a confirmed send', async () => {
    const payload: ContactSubmission = {
      name: 'Ana', email: 'ana@example.com', topic: 'Consulta', message: 'Hola, tengo una consulta.',
      company: '', elapsedMs: 3000, locale: 'es', privacyVersion: '2026-12-09',
    };
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(Response.json({ ok: true, sent: false }))
      .mockRejectedValueOnce(new Error('Response lost'));
    try {
      await expect(submitContactMessage(payload)).resolves.toEqual({ kind: 'error' });
      await expect(submitContactMessage(payload)).resolves.toEqual({ kind: 'error' });
    } finally {
      fetchMock.mockRestore();
    }
  });

  it('produces deterministic sequences from LCG and Mulberry32 PRNGs', () => {
    const a = createLcg(42);
    const b = createLcg(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);

    const m1 = createMulberry32(99);
    const m2 = createMulberry32(99);
    expect([m1(), m1(), m1()]).toEqual([m2(), m2(), m2()]);
  });

  it('computes quality DPR caps consistently', () => {
    expect(maxDprForPreset('performance')).toBe(1);
    expect(maxDprForPreset('balanced')).toBe(1.5);
    expect(maxDprForPreset('ultra')).toBe(2);
    expect(computeTargetDpr('performance', 0.8)).toBe(1);
  });
});
