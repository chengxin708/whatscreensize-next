import { describe, expect, it } from 'vitest';
import { monitorFaq } from '@/lib/faq';
import { idealPpi } from '@/lib/reco/monitorScoring';

describe('monitorFaq', () => {
  it('answers from the same 1 arc-minute rule the calculator uses', () => {
    const [first, , q27] = monitorFaq('en');
    expect(first.a).toContain(`about ${idealPpi(70)} pixels per inch`);
    expect(first.a).toMatch(/sharp: .*27-inch 4K \(163 PPI\)/);
    expect(first.a).toMatch(/fine: .*27-inch 1440p \(109 PPI\)/);
    expect(first.a).toMatch(/soft: .*24-inch 1080p \(92 PPI\)/);
    expect(q27.a).toContain('109 PPI');
  });

  it('has a Chinese version with the same questions', () => {
    const zh = monitorFaq('zh');
    expect(zh).toHaveLength(monitorFaq('en').length);
    expect(zh[0].a).toContain('PPI');
    expect(zh[2].a).not.toContain('undefined');
  });
});
