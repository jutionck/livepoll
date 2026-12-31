import { ImageResponse } from 'next/og';
import { getTranslations } from 'next-intl/server';
import { SITE_URL } from '@/config';

export const alt = 'LivePoll';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const BARS = [44, 29, 17];

// Preview image shown when a link to the site is shared (WhatsApp, LinkedIn, X)
export default async function OpengraphImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'landing' });
  const options = t.raw('previewOptions') as string[];

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 72,
        background: '#0f172a',
        color: '#f8fafc',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <svg
            width="44"
            height="44"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#f8fafc"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m12 3-10 5 10 5 10-5-10-5Z" />
            <path d="m2 17 10 5 10-5" />
            <path d="m2 12 10 5 10-5" />
          </svg>
          <span style={{ marginLeft: 16 }}>LivePoll</span>
        </div>
        <span style={{ color: '#94a3b8', fontSize: 28 }}>{SITE_URL.replace('https://', '')}</span>
      </div>

      <div style={{ display: 'flex', fontSize: 68, lineHeight: 1.12, letterSpacing: '-0.02em', maxWidth: 980 }}>
        {t('headline')}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {BARS.map((pct, i) => (
          <div key={pct} style={{ display: 'flex', alignItems: 'center', marginTop: i === 0 ? 0 : 20 }}>
            <div style={{ display: 'flex', width: 340, fontSize: 28, color: '#cbd5e1' }}>{options[i]}</div>
            <div style={{ display: 'flex', flex: 1, height: 24, borderRadius: 12, background: '#1e293b' }}>
              <div style={{ width: `${pct}%`, height: 24, borderRadius: 12, background: '#f8fafc' }} />
            </div>
            <div style={{ display: 'flex', width: 100, justifyContent: 'flex-end', fontSize: 28 }}>{`${pct}%`}</div>
          </div>
        ))}
      </div>
    </div>,
    size,
  );
}
