import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import StickyWhatsApp from '@/components/StickyWhatsApp'
import { LanguageProvider } from '@/components/LanguageContext'

vi.mock('next/navigation', () => ({
  usePathname: () => '/services',
}))

const NAME = 'Budi Santoso Unik'
const COMPANY = 'PT Rahasia Sekali'

function submitLeadForm() {
  render(
    <LanguageProvider>
      <StickyWhatsApp />
    </LanguageProvider>
  )
  fireEvent.click(screen.getByRole('button', { name: /whatsapp/i }))
  fireEvent.change(screen.getByPlaceholderText(/alex wijaya/i), { target: { value: NAME } })
  fireEvent.change(screen.getByPlaceholderText(/pt maju jaya/i), { target: { value: COMPANY } })
  fireEvent.change(screen.getByPlaceholderText(/kebutuhan bisnis/i), {
    target: { value: 'Butuh konten Instagram' },
  })
  fireEvent.click(screen.getByRole('button', { name: /kirim ke whatsapp/i }))
}

describe('StickyWhatsApp analytics', () => {
  beforeEach(() => {
    window.dataLayer = []
    window.gtag = vi.fn()
    window.open = vi.fn()
    window.localStorage.clear()
  })

  it('never sends the visitor name or company to GA4 / the dataLayer', () => {
    submitLeadForm()

    const sent = JSON.stringify([window.dataLayer, window.gtag.mock.calls])
    expect(sent).not.toContain(NAME)
    expect(sent).not.toContain(COMPANY)
  })

  it('records opening WhatsApp as a chat start, not as a generate_lead conversion', () => {
    submitLeadForm()

    const events = window.dataLayer.map((e) => e.event)
    expect(events).toContain('whatsapp_chat_start')
    expect(events).not.toContain('generate_lead')
    expect(window.open).toHaveBeenCalledWith(
      expect.stringContaining('api.whatsapp.com/send'),
      '_blank',
      'noopener,noreferrer'
    )
  })

  describe('accessibility', () => {
    function openPanel() {
      render(
        <LanguageProvider>
          <StickyWhatsApp />
        </LanguageProvider>
      )
      fireEvent.click(screen.getByRole('button', { name: /whatsapp/i }))
    }

    it('associates every field with its label', () => {
      openPanel()
      expect(screen.getByLabelText(/nama anda/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/nama perusahaan/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/pesan/i)).toBeInTheDocument()
    })

    it('exposes the panel as a dialog that Escape closes', () => {
      openPanel()
      expect(screen.getByRole('dialog')).toBeInTheDocument()
      fireEvent.keyDown(document, { key: 'Escape' })
      expect(screen.queryByRole('dialog')).toBeNull()
    })

    it('stays hidden after the visitor dismisses it, even after a reload', () => {
      window.localStorage.clear()
      const first = render(
        <LanguageProvider>
          <StickyWhatsApp />
        </LanguageProvider>
      )
      fireEvent.click(screen.getByRole('button', { name: /sembunyikan widget chat/i }))
      expect(screen.queryByRole('button', { name: /whatsapp/i })).toBeNull()
      first.unmount()

      render(
        <LanguageProvider>
          <StickyWhatsApp />
        </LanguageProvider>
      )
      expect(screen.queryByRole('button', { name: /whatsapp/i })).toBeNull()
    })

    it('uses 16px+ inputs on mobile so iOS does not zoom the page on focus', () => {
      openPanel()
      for (const el of [
        screen.getByLabelText(/nama anda/i),
        screen.getByLabelText(/nama perusahaan/i),
        screen.getByLabelText(/pesan/i),
      ]) {
        expect(el.className).toMatch(/\btext-base\b/)
      }
    })
  })
})
