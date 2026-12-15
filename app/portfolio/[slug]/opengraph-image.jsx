import { ImageResponse } from 'next/og'
import { caseStudies, localizedCase } from '@/lib/case-data'

// Each case study gets its own 1200x630 share image with its Indonesian title, so WhatsApp, LinkedIn
// and Instagram previews show the case rather than a generic logo. The old share image was the
// thumbnail in WebP, which some scrapers did not render.
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const alt = 'Studi kasus Serasa Kreatif'

export function generateStaticParams() {
  return caseStudies.map((study) => ({ slug: study.slug }))
}

export default async function Image({ params }) {
  const { slug } = await params
  const found = caseStudies.find((study) => study.slug === slug)
  const study = found ? localizedCase(found, 'id') : null

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '72px',
        background: '#04104b',
        color: '#ffffff',
      }}
    >
      <div style={{ display: 'flex', fontSize: 28, letterSpacing: 6, color: '#00d6b6' }}>
        SERASA KREATIF · STUDI KASUS
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', fontSize: 40, letterSpacing: 4, opacity: 0.85 }}>
          {study ? study.client : 'SERASA KREATIF'}
        </div>
        <div
          style={{
            display: 'flex',
            marginTop: 24,
            fontSize: 76,
            fontWeight: 800,
            lineHeight: 1.05,
            color: '#00d6b6',
          }}
        >
          {study ? study.title : 'Agensi Kreatif & Social Media Jakarta'}
        </div>
      </div>
      <div style={{ display: 'flex', fontSize: 26, opacity: 0.7 }}>serasakreatif.id</div>
    </div>,
    { ...size }
  )
}
