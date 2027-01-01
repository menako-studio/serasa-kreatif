import { act, fireEvent, render, screen } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import StickyWhatsApp from '@/components/StickyWhatsApp'
import { LanguageProvider } from '@/components/LanguageContext'

const nav = vi.hoisted(() => ({ pathname: '/' }))
vi.mock('next/navigation', () => ({ usePathname: () => nav.pathname }))

function show(pathname, query = '') {
  nav.pathname = pathname
  window.history.replaceState(null, '', pathname + query)
  return render(
    <LanguageProvider>
      <StickyWhatsApp />
    </LanguageProvider>
  )
}
const link = () => screen.getByRole('link', { name: /whatsapp/i })
const message = () => new URL(link().href).searchParams.get('text')

beforeEach(() => {
  window.dataLayer = []
  window.gtag = vi.fn()
})

afterEach(() => {
  document.cookie = 'lang=; max-age=0; path=/'
  window.localStorage?.clear()
  window.history.replaceState(null, '', '/')
  vi.useRealTimers()
})

describe('StickyWhatsApp', () => {
  it('opens WhatsApp in one tap, without a form in between', () => {
    show('/services')
    expect(link().href).toMatch(/^https:\/\/api\.whatsapp\.com\/send\?phone=6281288971453&text=/)
    expect(link()).toHaveAttribute('target', '_blank')
    expect(link()).toHaveAttribute('rel', 'noopener noreferrer')
    expect(fireEvent.click(link())).toBe(true) // false would mean that the link was blocked
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('never covers the page with a prompt and cannot be dismissed by accident', () => {
    vi.useFakeTimers()
    const { container } = show('/blog')
    act(() => vi.advanceTimersByTime(60000))
    expect(container.children).toHaveLength(1)
    expect(container.firstChild).toBe(link())
    expect(container).toHaveTextContent(/^$/)
    expect(screen.queryByRole('button')).toBeNull()
  })

  it.each([
    [
      '/services/branding',
      '',
      'Halo Serasa Kreatif, saya ingin konsultasi tentang Branding & Positioning.',
    ],
    [
      '/services/branding',
      '?lang=en',
      "Hello Serasa Kreatif, I'd like to discuss Brand Building & Positioning.",
    ],
    [
      '/portfolio',
      '',
      'Halo Serasa Kreatif, saya ingin konsultasi. Saya sedang melihat serasakreatif.id/portfolio',
    ],
    [
      '/portfolio',
      '?lang=en',
      "Hello Serasa Kreatif, I'd like a consultation. I'm looking at serasakreatif.id/portfolio",
    ],
    ['/', '', 'Halo Serasa Kreatif, saya ingin konsultasi. Saya sedang melihat serasakreatif.id/'],
  ])('tells the team where the visitor is: %s%s', (pathname, query, expected) => {
    show(pathname, query)
    expect(message()).toBe(expected)
    expect(link()).toHaveAccessibleName(query ? 'Chat on WhatsApp' : 'Chat via WhatsApp')
  })

  it('leaves the page out of the server HTML, where a 404 is called /_not-found', () => {
    nav.pathname = '/_not-found'
    const html = renderToString(
      <LanguageProvider>
        <StickyWhatsApp />
      </LanguageProvider>
    )
    expect(html).toContain('api.whatsapp.com')
    expect(html).not.toContain('_not-found')
  })

  it('records a chat start with the page, not a generate_lead conversion', () => {
    show('/portfolio')
    fireEvent.click(link())
    expect(window.dataLayer).toEqual([
      { event: 'whatsapp_chat_start', event_category: 'Lead', page_path: '/portfolio' },
    ])
  })

  it('stays away from the contact page, which has its own WhatsApp button', () => {
    expect(show('/contact').container).toBeEmptyDOMElement()
  })
})
