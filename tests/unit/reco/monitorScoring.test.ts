import { describe, it, expect } from 'vitest';
import {
  ppiOf,
  idealPpi,
  sharpFromCm,
  sharpnessScore,
  motionScore,
  workspaceScore,
  connectivityScore,
  monitorBaseScores,
  monitorScores,
  monitorOverall,
  type MonitorSpecs,
} from '@/lib/reco/monitorScoring';

const oled27qhd: MonitorSpecs = {
  size: 26.5, resolution: '2560x1440', panel: 'QD-OLED', refreshHz: 500, peakNits: 1000, p3: 99, usbcW: null, kvm: false,
};
const office27uhd: MonitorSpecs = {
  size: 27, resolution: '3840x2160', panel: 'IPS', refreshHz: 120, peakNits: 400, p3: 98, usbcW: 140, kvm: true,
};
const budget24: MonitorSpecs = {
  size: 23.8, resolution: '1920x1080', panel: 'IPS', refreshHz: 100, peakNits: 250, p3: null, usbcW: null, kvm: null,
};

describe('pixel density', () => {
  it('computes PPI from size and resolution', () => {
    expect(ppiOf(27, '3840x2160')).toBe(163);
    expect(ppiOf(27, '2560x1440')).toBe(109);
    expect(ppiOf(34, '3440x1440')).toBe(110);
  });

  it('turns distance into the needed density and back', () => {
    expect(idealPpi(70)).toBe(125);
    expect(sharpFromCm(109)).toBe(80);
  });

  it('scores sharpness against the density needed from your seat', () => {
    expect(sharpnessScore(163, 70)).toBe(10); // 4K 27" at 70 cm: sharper than needed
    expect(sharpnessScore(109, 70)).toBeLessThan(8); // 1440p 27" at 70 cm: a bit soft
    expect(sharpnessScore(109, 90)).toBe(10); // same monitor from 90 cm: fine
    expect(sharpnessScore(92, 50)).toBeLessThan(3); // 1080p 24" at 50 cm: very soft
  });
});

describe('other sub-scores', () => {
  it('rewards refresh rate and OLED response', () => {
    expect(motionScore(oled27qhd)).toBe(10);
    expect(motionScore(budget24)).toBe(5.5);
  });

  it('rates screen space by pixel count', () => {
    expect(workspaceScore(budget24)).toBe(3);
    expect(workspaceScore(office27uhd)).toBe(9);
    expect(workspaceScore({ ...office27uhd, resolution: '5120x2880' })).toBe(10);
  });

  it('values USB-C power and KVM for laptops', () => {
    expect(connectivityScore(office27uhd)).toBe(10);
    expect(connectivityScore(budget24)).toBe(2);
  });
});

describe('use cases', () => {
  it('prefers the fast OLED for esports and the 4K hub monitor for work', () => {
    const d = 70;
    const o = monitorScores(monitorBaseScores(oled27qhd), ppiOf(26.5, '2560x1440'), d);
    const w = monitorScores(monitorBaseScores(office27uhd), ppiOf(27, '3840x2160'), d);
    expect(monitorOverall(o, 'esports')).toBeGreaterThan(monitorOverall(w, 'esports'));
    expect(monitorOverall(w, 'work')).toBeGreaterThan(monitorOverall(o, 'work'));
  });

  it('keeps every overall score within 0–10', () => {
    for (const s of [oled27qhd, office27uhd, budget24]) {
      const sc = monitorScores(monitorBaseScores(s), ppiOf(s.size, s.resolution), 60);
      for (const use of ['everyday', 'esports', 'immersive', 'work', 'creative'] as const) {
        const v = monitorOverall(sc, use);
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(10);
      }
    }
  });
});

describe('OLED for office work', () => {
  it('takes a small penalty only for the work use', () => {
    const sc = monitorScores(monitorBaseScores(oled27qhd), ppiOf(26.5, '2560x1440'), 90);
    expect(monitorOverall(sc, 'work', 'QD-OLED')).toBeCloseTo(monitorOverall(sc, 'work') - 0.7, 1);
    expect(monitorOverall(sc, 'esports', 'QD-OLED')).toBe(monitorOverall(sc, 'esports'));
  });
});
