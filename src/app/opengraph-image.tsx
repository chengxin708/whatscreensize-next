import { ImageResponse } from 'next/og';

export const dynamic = 'force-static';
export const alt = 'My Screen Size Calculator: what size TV to buy, and which one';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** Share image: a screen with its diagonal measured by tape. */
export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: '#ffffff', padding: 72, flexDirection: 'column', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', fontSize: 40, fontWeight: 800, color: '#161a22' }}>My Screen Size Calculator</div>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexDirection: 'column', fontSize: 84, fontWeight: 800, color: '#161a22', lineHeight: 1.02, maxWidth: 640 }}>
            <span>What size TV,</span>
            <span>and which one.</span>
          </div>
          <div style={{ display: 'flex', position: 'relative', width: 400, height: 225, background: '#0e1116', borderRadius: 6 }}>
            <div style={{ position: 'absolute', left: 30, top: 105, width: 360, height: 26, background: '#ffc20e', transform: 'rotate(-26deg)' }} />
          </div>
        </div>
        <div style={{ display: 'flex', fontSize: 28, color: '#4a5261' }}>Measure your room. See today’s prices at Best Buy, Amazon and Walmart.</div>
      </div>
    ),
    size
  );
}
