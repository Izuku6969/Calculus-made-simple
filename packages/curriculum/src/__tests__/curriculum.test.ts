import { describe, expect, it } from 'vitest';
import { CHALLENGES, getChallengesForModule } from '../challenges';
import { getDefaultParams, MODULES } from '../modules';

describe('curriculum completeness & challenge integrity', () => {
  it('defines all 8 required interactive modules', () => {
    expect(MODULES).toHaveLength(8);
    const ids = MODULES.map((m) => m.id);
    expect(ids).toEqual([
      'motion',
      'cooling',
      'solubility',
      'tank',
      'pendulum',
      'population',
      'revolution',
      'mountain',
    ]);
  });

  it('gives every module at least 3 working challenges with valid validators', () => {
    for (const mod of MODULES) {
      const chs = getChallengesForModule(mod.id);
      expect(chs.length).toBeGreaterThanOrEqual(3);
      const defaults = getDefaultParams(mod);
      for (const ch of chs) {
        const res = ch.validate({ ...defaults, t: mod.timeDomain.defaultT });
        expect(typeof res.passed).toBe('boolean');
        expect(res.progress).toBeGreaterThanOrEqual(0);
        expect(res.progress).toBeLessThanOrEqual(1);
        expect(res.feedback.length).toBeGreaterThan(5);
      }
    }
    expect(CHALLENGES.length).toBeGreaterThanOrEqual(24);
  });

  it('includes both Kid Mode and Exam Mode explanations on every module', () => {
    for (const mod of MODULES) {
      expect(mod.kidMode.headline.length).toBeGreaterThan(5);
      expect(mod.kidMode.analogies.length).toBeGreaterThanOrEqual(1);
      expect(mod.examMode.headline.length).toBeGreaterThan(5);
      expect(mod.examMode.keyTakeaways.length).toBeGreaterThanOrEqual(2);
    }
  });
});
