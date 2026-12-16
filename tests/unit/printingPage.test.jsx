import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import PrintingPage from '@/app/services/printing/page'
import { LanguageProvider } from '@/components/LanguageContext'

vi.mock('@/components/PrintingReels', () => ({ default: () => null }))

vi.mock('next/navigation', () => ({
  usePathname: () => '/services/printing',
}))

function renderPage() {
  return render(
    <LanguageProvider>
      <PrintingPage />
    </LanguageProvider>
  )
}

describe('Printing page language', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/services/printing')
  })
  afterEach(() => {
    window.history.pushState({}, '', '/')
  })

  it('renders Indonesian by default (crawlers and the first visit)', () => {
    const { container } = renderPage()
    const text = container.textContent
    expect(text).toContain('KEUNGGULAN B2B KAMI')
    expect(text).toContain('ALUR KERJA B2B')
    expect(text).toContain('Nama Narahubung *')
    expect(text).not.toContain('CORE B2B ADVANTAGES')
    expect(text).not.toContain('Request A Quote')
  })

  it('still renders the English copy when ?lang=en is set', () => {
    window.history.pushState({}, '', '/services/printing?lang=en')
    const { container } = renderPage()
    const text = container.textContent
    expect(text).toContain('CORE B2B ADVANTAGES')
    expect(text).toContain('B2B WORKFLOW TIMELINE')
    expect(text).toContain('Contact Person *')
  })

  it('translates the image alt text used by crawlers', () => {
    const { container } = renderPage()
    const alts = [...container.querySelectorAll('img')].map((img) => img.getAttribute('alt'))
    expect(alts).toContain('Mesin offset Serasa Printing')
    expect(alts).not.toContain('Serasa Printing Offset Press')
  })
})
