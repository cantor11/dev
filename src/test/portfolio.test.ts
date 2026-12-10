import { PROJECT_CASES } from '@/data/projectCases';
import { beforeEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  PROFILE,
  STATIONS,
  getStationFromHash,
  stackLabel,
} from '@/data/portfolioData';
import { NODE_DETAILS } from '@/data/portfolioDetails';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

describe('Portfolio spatial configuration & state machine', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '#sobre-mi');
    usePortfolioStore.setState({
      currentSection: 'sobre-mi',
      targetSection: 'sobre-mi',
      isTransitioning: false,
      transitionRequestId: 0,
      hoveredNodeId: null,
      selectedNodeId: null,
      focusedNodeId: null,
      initialModalView: 'overview',
      locale: 'es',
      theme: 'dark',
      qualityPreset: 'balanced',
      autoQuality: true,
    });
  });

  it('keeps every station and node focus camera preset within polar [15deg, 85deg] and orbital distance [3.0, 18]', () => {
    for (const station of STATIONS) {
      const cam = new THREE.Vector3(...station.cameraPosition);
      const tgt = new THREE.Vector3(...station.cameraTarget);
      const offset = cam.clone().sub(tgt);
      const dist = offset.length();
      const polarDeg = THREE.MathUtils.radToDeg(Math.acos(offset.y / dist));

      expect(dist).toBeGreaterThanOrEqual(3.2);
      expect(dist).toBeLessThanOrEqual(18);
      expect(polarDeg).toBeGreaterThanOrEqual(15);
      expect(polarDeg).toBeLessThanOrEqual(85);
      expect(cam.y).toBeGreaterThan(0);
    }

    for (const detail of Object.values(NODE_DETAILS)) {
      const cam = new THREE.Vector3(...detail.focusCameraPosition);
      const tgt = new THREE.Vector3(...detail.focusCameraTarget);
      const offset = cam.clone().sub(tgt);
      const dist = offset.length();
      const polarDeg = THREE.MathUtils.radToDeg(Math.acos(offset.y / dist));

      expect(dist).toBeGreaterThanOrEqual(3.0);
      expect(dist).toBeLessThanOrEqual(15);
      expect(polarDeg).toBeGreaterThanOrEqual(15);
      expect(polarDeg).toBeLessThanOrEqual(85);
      expect(detail.focusCameraPosition[0]).toBeCloseTo(detail.focusCameraTarget[0], 3);
    }
  });

  it('resolves rapid concurrent station transitions cleanly to the latest requested target', () => {
    const store = usePortfolioStore.getState();

    store.navigateTo('experiencia');
    const firstReq = usePortfolioStore.getState().transitionRequestId;
    store.navigateTo('habilidades');
    const secondReq = usePortfolioStore.getState().transitionRequestId;
    store.navigateTo('proyectos');
    const finalReq = usePortfolioStore.getState().transitionRequestId;

    expect(window.location.hash).toBe('#proyectos');
    expect(usePortfolioStore.getState().isTransitioning).toBe(true);

    // Outdated completions must be ignored
    usePortfolioStore.getState().completeTransition('experiencia', firstReq);
    expect(usePortfolioStore.getState().isTransitioning).toBe(true);
    expect(usePortfolioStore.getState().targetSection).toBe('proyectos');

    usePortfolioStore.getState().completeTransition('habilidades', secondReq);
    expect(usePortfolioStore.getState().isTransitioning).toBe(true);

    // Latest completion finalizes cleanly
    usePortfolioStore.getState().completeTransition('proyectos', finalReq);
    expect(usePortfolioStore.getState().isTransitioning).toBe(false);
    expect(usePortfolioStore.getState().currentSection).toBe('proyectos');
  });

  it('tells every project as a complete bilingual case study with public links', () => {
    const cases = PROJECT_CASES;
    expect(cases).toHaveLength(8);
    expect(cases.filter((study) => study.demoUrl)).toHaveLength(5);
    const ids = new Set<string>();
    for (const study of cases) {
      expect(ids.has(study.id)).toBe(false);
      ids.add(study.id);
      for (const field of ['title', 'kind', 'context', 'role', 'approach', 'outcome'] as const) {
        expect(study[field].es.trim().length, `${study.id}.${field}.es`).toBeGreaterThan(8);
        expect(study[field].en.trim().length, `${study.id}.${field}.en`).toBeGreaterThan(8);
        expect(study[field].es).not.toBe(study[field].en);
      }
      expect(study.year).toMatch(/^20\d{2}$/);
      expect(study.stack.length).toBeGreaterThan(2);
      expect(study.repoUrl).toMatch(/^https:\/\/github\.com\/(cantor11|kevinJ1910)\/[\w.-]+$/);
      if (study.demoUrl) expect(study.demoUrl).toMatch(/^https:\/\//);
    }
  });

  it('translates descriptive stack chips and links the contact facts', () => {
    for (const detail of Object.values(NODE_DETAILS)) {
      for (const item of detail.stack) {
        if (typeof item !== 'string') {
          expect(stackLabel(item, 'es')).not.toBe('');
          expect(stackLabel(item, 'en')).not.toBe('');
        }
      }
    }
    const email = NODE_DETAILS['contact-terminal'].facts.find((f) => f.label.en === 'Email');
    expect(email?.href).toBe(`mailto:${PROFILE.email}`);
    expect(email?.copyable).toBe(true);
  });

  it('maps hash routes, LinkedIn URL, quality presets, and contains zero em dashes (R-02)', () => {
    expect(getStationFromHash('#experiencia')).toBe('experiencia');
    expect(getStationFromHash('#invalid')).toBeNull();

    expect(PROFILE.email).toBe('jcantor.dev@gmail.com');
    expect(PROFILE.cvUrls.es).toContain('drive.google.com/file/d/1xbumK_A7wqwKgiIdwSgWw9e-ICj71aN2');
    expect(PROFILE.cvUrls.en).toContain('drive.google.com/file/d/1qwXJQRNaBYUEKvIf6gfeUgGkk5M3-5L2');
    expect(PROFILE.atsResumeUrl).toBe('https://resume-ats-jcantor.vercel.app/');
    expect(PROFILE.linkedinUrl).toBe('https://www.linkedin.com/in/jr-cantor/');
    expect(
      NODE_DETAILS['contact-terminal'].links?.some(
        (l) => l.href === 'https://www.linkedin.com/in/jr-cantor/',
      ),
    ).toBe(true);
    expect(NODE_DETAILS['uplanner-rack'].highlights.es.join(' ')).toContain('Polars');
    expect(NODE_DETAILS['uplanner-rack'].highlights.es.join(' ')).toContain('Airflow');
    expect(NODE_DETAILS['gss-mobile'].highlights.es.join(' ')).toContain('REST');

    const serializedData = JSON.stringify({ PROFILE, STATIONS, NODE_DETAILS, PROJECT_CASES });
    expect(serializedData).not.toContain('\u2014');
    // Phone numbers belong in downloadable PDF CV rather than scraped JSON metadata
    expect(serializedData).not.toMatch(/\+57\s*3\d{2}/);

    // Quality preset step-down & manual override
    usePortfolioStore.getState().setQualityPreset('ultra');
    expect(usePortfolioStore.getState().qualityPreset).toBe('ultra');
    expect(usePortfolioStore.getState().autoQuality).toBe(false);

    usePortfolioStore.getState().setAutoQuality(true);
    usePortfolioStore.getState().stepDownQuality();
    expect(usePortfolioStore.getState().qualityPreset).toBe('balanced');
    usePortfolioStore.getState().stepDownQuality();
    expect(usePortfolioStore.getState().qualityPreset).toBe('performance');

    usePortfolioStore.getState().toggleLocale();
    expect(usePortfolioStore.getState().locale).toBe('en');

    usePortfolioStore.getState().toggleTheme();
    expect(usePortfolioStore.getState().theme).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');
  });
});
