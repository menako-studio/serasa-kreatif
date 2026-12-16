import { describe, it, expect } from 'vitest'
import { caseStudies } from '@/lib/case-data'
import { generateMetadata } from '@/app/portfolio/[slug]/page'
import { SITE_URL } from '@/lib/seo'

describe('case study Open Graph image', () => {
  it('points each case study at its own 1200x630 generated image, not the thumbnail', async () => {
    for (const study of caseStudies) {
      const meta = await generateMetadata({ params: { slug: study.slug } })
      const image = meta.openGraph.images[0]
      expect(image.url).toBe(`${SITE_URL}/portfolio/${study.slug}/opengraph-image`)
      expect(image.width).toBe(1200)
      expect(image.height).toBe(630)
    }
  })
})
