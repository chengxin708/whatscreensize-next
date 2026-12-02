import { describe, it, expect } from 'vitest';
import { copyFor } from '@/lib/i18n/copy';
import { balanceShort } from '@/lib/standNote';
import { tvWidthIn } from '@/lib/calculators';
import { classHint, classRes, resName } from '@/components/monitor/NeedCard';

const en = copyFor('en');
const zh = copyFor('zh');

describe('balanceShort: the few words on the phone preview', () => {
  const at = (size: number, standIn: number | null) =>
    balanceShort(en, { size, tvWidthIn: tvWidthIn(size), standIn, unit: 'imperial', lang: 'en' });

  it('judges against a typical 71 in stand until one is given', () => {
    expect(at(65, null)).toEqual({ tone: 'good', text: 'Looks balanced with a 71 in stand' });
  });

  it('says by how much the TV is wider than the stand', () => {
    const r = at(65, 55);
    expect(r.tone).toBe('bad');
    expect(r.text).toBe('2.3 in wider than the stand: top-heavy');
  });

  it('warns when the TV is nearly as wide as the stand, or lost on it', () => {
    expect(at(75, 71).tone).toBe('warn'); // 66 in on 71 in
    expect(at(75, 71).text).toBe(en.cam.balance.flush);
    expect(at(43, 100)).toEqual({ tone: 'warn', text: en.cam.balance.small });
  });

  it('uses centimetres and Chinese when asked', () => {
    const r = balanceShort(zh, { size: 65, tvWidthIn: tvWidthIn(65), standIn: null, unit: 'metric', lang: 'zh' });
    expect(r.text).toBe('和 180 厘米的电视柜比例协调');
  });
});

describe('monitor screen choices', () => {
  it('lists what is sharp and what is close for a size at a distance', () => {
    const r = classRes(70, '27'); // needs about 125 PPI
    expect(r.sharp).toEqual(expect.arrayContaining(['4K', '5K']));
    expect(r.close).toEqual(['QHD']);
    expect(r.sharp).not.toContain('QHD');
  });

  it('has nothing sharp when you sit very close to a big panel', () => {
    const r = classRes(40, 'wide'); // needs about 218 PPI
    expect(r.sharp).toEqual([]);
    expect(classHint(en, 'en', 40, 'wide')).toBe(en.mwiz.allSoft);
  });

  it('names common resolutions and leaves the rest as numbers', () => {
    expect(resName('3840x2160')).toBe('4K');
    expect(resName('2560x1440')).toBe('QHD');
    expect(resName('3440 x 1440')).toBe('WQHD');
    expect(resName('6144x3456')).toBe('6144×3456');
  });
});
