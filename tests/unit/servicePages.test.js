import { describe, it, expect } from 'vitest'
import * as id from '@/lib/copy-id'
import * as en from '@/lib/copy-en'
import sitemap from '@/app/sitemap'

const pageItems = (lang) => {
  const items = lang.services.items.filter((item) => item.slug)
  // Guard against vacuous passes: every per-item assertion below needs real items to check.
  expect(items.length).toBe(5)
  return items
}

describe('service detail pages (/services/[slug])', () => {
  it('gives every non-printing service a slug, and printing keeps its own page', () => {
    const printing = id.services.items.find((i) => i.link === '/services/printing')
    expect(printing).toBeTruthy()
    expect(printing.slug).toBeUndefined()
    expect(pageItems(id)).toHaveLength(id.services.items.length - 1)
  })

  it('uses the same slugs in Indonesian and English (shared URLs)', () => {
    expect(pageItems(id).map((i) => i.slug)).toEqual(pageItems(en).map((i) => i.slug))
  })

  it('has unique, url-safe slugs', () => {
    const slugs = pageItems(id).map((i) => i.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    slugs.forEach((s) => expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/))
  })

  it('has a meta description of 70–155 characters for every service page', () => {
    pageItems(id).forEach((item) => {
      expect(item.shortDescription.length).toBeGreaterThanOrEqual(70)
      expect(item.shortDescription.length).toBeLessThanOrEqual(155)
    })
  })

  it('lists every service page in the sitemap', () => {
    const urls = sitemap().map((entry) => entry.url)
    pageItems(id).forEach((item) => {
      expect(urls.some((url) => url.endsWith(`/services/${item.slug}`))).toBe(true)
    })
  })
})
