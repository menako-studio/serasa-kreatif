import { describe, it, expect } from 'vitest'

// Google truncates SERP descriptions at roughly 155-160 characters.
const MAX = 155
const MIN = 70

const pages = {
  '/': () => import('@/app/page'),
  '/services': () => import('@/app/services/page'),
  '/services/printing': () => import('@/app/services/printing/page'),
  '/portfolio': () => import('@/app/portfolio/page'),
  '/about': () => import('@/app/about/page'),
  '/contact': () => import('@/app/contact/page'),
  '/blog': () => import('@/app/blog/page'),
  '/blog/apa-itu-agensi-kreatif': () => import('@/app/blog/apa-itu-agensi-kreatif/page'),
  '/blog/jasa-social-media-management-jakarta': () =>
    import('@/app/blog/jasa-social-media-management-jakarta/page'),
  '/blog/cara-memilih-agensi-sosial-media': () =>
    import('@/app/blog/cara-memilih-agensi-sosial-media/page'),
  '/agensi-kreatif-bintaro': () => import('@/app/agensi-kreatif-bintaro/page'),
  '/privacy-policy': () => import('@/app/privacy-policy/page'),
  '/terms-of-use': () => import('@/app/terms-of-use/page'),
}

describe('meta descriptions', () => {
  for (const [path, load] of Object.entries(pages)) {
    it(`${path} fits the SERP snippet (${MIN}-${MAX} chars)`, async () => {
      const { metadata } = await load()
      const length = metadata.description.length
      expect(length).toBeGreaterThanOrEqual(MIN)
      expect(length).toBeLessThanOrEqual(MAX)
    })
  }

  it('every page has a different description', async () => {
    const all = await Promise.all(
      Object.values(pages).map(async (load) => (await load()).metadata.description)
    )
    expect(new Set(all).size).toBe(all.length)
  })
})
