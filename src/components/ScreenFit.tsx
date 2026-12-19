'use client';

import { useState } from 'react';
import type { Lang } from '@/lib/i18n/copy';

export function ScreenFit({ lang, diagonal, resolution }: {
  lang: Lang;
  diagonal: number;
  resolution?: string;
}) {
  const zh = lang === 'zh';
  const [space, setSpace] = useState('');
  const [current, setCurrent] = useState(resolution ? '24' : '55');
  const [aspect, setAspect] = useState('16:9');
  const unit = zh ? 2.54 : 1;
  const [x, y] = (resolution ?? '16x9').split('x').map(Number);
  const scale = diagonal * unit / Math.hypot(x, y);
  const width = scale * x;
  const height = scale * y;
  const [a, b] = aspect.split(':').map(Number);
  const oldArea = (Number(current) * unit) ** 2 * a * b / (a * a + b * b);
  const change = Math.round((width * height / oldArea - 1) * 100);
  const gap = Number(space) - width;
  const field = 'mt-1 block w-full rounded border border-line bg-transparent px-3 py-2 text-base';
  return (
    <section className="mt-8 border-t border-line pt-5 text-[15px]">
      <h2 className="text-xl font-bold">{zh ? '在你的空间里试摆' : 'Check the fit in your space'}</h2>
      <p className="mt-2">{zh
        ? `按 ${diagonal} 英寸对角线估算，画面宽 ${width.toFixed(1)} 厘米，高 ${height.toFixed(1)} 厘米。用胶带贴出这个矩形，从常坐的位置看一看。`
        : `At ${diagonal} inches diagonally, the picture measures about ${width.toFixed(1)} inches wide by ${height.toFixed(1)} inches tall. Tape that rectangle on the wall and check it from your seat.`}</p>
      <div className="my-4 grid gap-3 sm:grid-cols-3">
        <label>{zh ? '可用宽度（厘米）' : 'Available width (in)'}
          <input className={field} type="number" min="0" step="any" value={space} onChange={e => setSpace(e.target.value)} />
        </label>
        <label>{zh ? '现有屏幕（英寸）' : 'Current diagonal (in)'}
          <input className={field} type="number" min="1" step="any" value={current} onChange={e => setCurrent(e.target.value)} />
        </label>
        <label>{zh ? '现有屏幕比例' : 'Current aspect ratio'}
          <select className={field} value={aspect} onChange={e => setAspect(e.target.value)}>
            {['16:9', '16:10', '4:3', '21:9', '32:9'].map(r => <option key={r}>{r}</option>)}
          </select>
        </label>
      </div>
      <div aria-live="polite" className="space-y-1">
        {Number(space) > 0 && <p>{gap < 0
          ? zh ? `仅画面就超出约 ${(-gap).toFixed(1)} 厘米。` : `The picture alone exceeds that width by about ${(-gap).toFixed(1)} inches.`
          : zh ? `居中时，左右各剩约 ${(gap / 2).toFixed(1)} 厘米，需容纳边框和安装间隙。` : `Centered, that leaves about ${(gap / 2).toFixed(1)} inches per side for the bezel and clearance.`}</p>}
        {Number(current) >= 1 && <p>{zh
          ? `与现有屏幕相比，画面面积${change === 0 ? '基本相同' : (change > 0 ? '增加约 ' : '减少约 ') + Math.abs(change) + '%'}。`
          : `Compared with your current screen, the picture area is ${change === 0 ? 'about the same' : Math.abs(change) + (change > 0 ? '% larger' : '% smaller')}.`}</p>}
      </div>
      <p className="mt-2 text-ink-2">{zh
        ? '按平面屏幕估算。购买前请核对厂商标注的机身外宽、底座深度和散热间距，尤其是曲面屏。'
        : 'This assumes a flat panel. Check the manufacturer’s outside width, stand depth and ventilation clearances before buying, especially for curved screens.'}</p>
    </section>
  );
}
