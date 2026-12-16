import { describe, it, expect } from 'vitest'
import { caseStudies, localizedCase } from '@/lib/case-data'

describe('case study bilingual copy', () => {
  it('gives every case study an Indonesian version with the same structure', () => {
    expect(caseStudies.length).toBeGreaterThan(0)
    caseStudies.forEach((study) => {
      expect(study.id, `${study.slug} has no id copy`).toBeTruthy()
      expect(study.id.title).toBeTruthy()
      expect(study.id.description).toBeTruthy()
      expect(study.id.challenge).toBeTruthy()
      expect(study.id.approach).toBeTruthy()
      expect(study.id.results).toBeTruthy()
      expect(study.id.tags).toHaveLength(study.tags.length)
      expect(study.id.metrics).toHaveLength(study.metrics.length)
    })
  })

  it('keeps the numbers identical between languages', () => {
    caseStudies.forEach((study) => {
      study.metrics.forEach((metric, i) => {
        const hasDigit = /\d/.test(metric.value)
        if (hasDigit) {
          const digitsEn = metric.value.replace(/\D/g, '')
          const digitsId = study.id.metrics[i].value.replace(/\D/g, '')
          expect(digitsId, `${study.slug} metric ${i}`).toBe(digitsEn)
        }
      })
    })
  })

  it('returns Indonesian copy for id and the English base otherwise', () => {
    const study = caseStudies[0]
    expect(localizedCase(study, 'id').title).toBe(study.id.title)
    expect(localizedCase(study, 'en')).toBe(study)
  })

  it('falls back to English when a CMS entry has no id copy (Sanity path)', () => {
    const cmsEntry = { slug: 'x', title: 'English only', description: 'd' }
    expect(localizedCase(cmsEntry, 'id')).toBe(cmsEntry)
  })
})
