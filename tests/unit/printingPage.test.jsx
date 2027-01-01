import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { fireEvent, render } from '@testing-library/react'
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
    // ?lang=en is remembered, so it would leak into the next test
    document.cookie = 'lang=; max-age=0; path=/'
    window.localStorage?.clear()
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

  it.each([
    [
      '',
      [
        'Halo Serasa Printing, saya ingin konsultasi kebutuhan cetak perusahaan kami.',
        'Halo Serasa Printing, saya ingin minta daftar harga cetak.',
      ],
    ],
    [
      '?lang=en',
      [
        "Hello Serasa Printing, I would like to consult about our company's B2B printing needs.",
        'Hello Serasa Printing, I would like to request a printing price list.',
      ],
    ],
  ])('writes the WhatsApp messages in the active language %s', (query, messages) => {
    window.history.pushState({}, '', `/services/printing${query}`)
    window.dataLayer = []
    const { container } = renderPage()
    const links = [...container.querySelectorAll('a[href*="api.whatsapp.com"]')]
    expect(links.map((link) => new URL(link.href).searchParams.get('text'))).toEqual(messages)
    for (const link of links) {
      expect(link.href).toContain('/send?phone=6281288971453&')
      expect(link).toHaveAccessibleName()
    }

    fireEvent.click(links[0])
    expect(links[0]).toHaveAttribute('target', '_blank')
    expect(window.dataLayer).toContainEqual(
      expect.objectContaining({ event: 'whatsapp_click', click_label: 'printing_hero_whatsapp' })
    )
  })
})
