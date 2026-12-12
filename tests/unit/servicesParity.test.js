import { describe, it, expect } from 'vitest'
import * as id from '@/lib/copy-id'
import * as en from '@/lib/copy-en'

describe('services copy parity (single list of services in both languages)', () => {
  it('has the same number of services in ID and EN', () => {
    expect(id.services.items).toHaveLength(en.services.items.length)
  })

  it('keeps media and links identical across languages', () => {
    id.services.items.forEach((item, i) => {
      expect(item.preview).toBe(en.services.items[i].preview)
      expect(item.link).toBe(en.services.items[i].link)
    })
  })

  it('has a title, short description and details for every Indonesian service', () => {
    id.services.items.forEach((item) => {
      expect(item.title).toBeTruthy()
      expect(item.shortDescription?.length).toBeGreaterThan(30)
      expect(item.details.length).toBeGreaterThanOrEqual(3)
    })
  })

  it('has as many details per service as the English list', () => {
    id.services.items.forEach((item, i) => {
      expect(item.details).toHaveLength(en.services.items[i].details.length)
    })
  })

  it('/services page uses the same items as the homepage in both languages', () => {
    expect(id.servicesPage.items).toBe(id.services.items)
    expect(en.servicesPage.items).toBe(en.services.items)
  })

  it('does not use remote stock photos for service previews', () => {
    id.services.items.forEach((item) => expect(item.preview).not.toMatch(/^https?:/))
  })
})
