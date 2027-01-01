import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ArticleWhatIsAgency from '@/app/blog/apa-itu-agensi-kreatif/page'
import ArticleChooseAgency from '@/app/blog/cara-memilih-agensi-sosial-media/page'
import ArticleSocialMedia from '@/app/blog/jasa-social-media-management-jakarta/page'
import Footer from '@/components/Footer'
import { LanguageProvider } from '@/components/LanguageContext'
import ServiceDetailClient from '@/components/ServiceDetailClient'

vi.mock('next/navigation', () => ({ usePathname: () => '/' }))

const show = (children) => render(<LanguageProvider>{children}</LanguageProvider>)
const message = (link) => new URL(link.href).searchParams.get('text')
const click = (event) => expect.objectContaining({ event: 'whatsapp_click', ...event })

beforeEach(() => {
  window.dataLayer = []
  window.gtag = vi.fn()
})

afterEach(() => {
  document.cookie = 'lang=; max-age=0; path=/'
  window.localStorage?.clear()
  window.history.replaceState(null, '', '/')
})

describe('WhatsApp links', () => {
  it.each([
    ['blog_apa_itu_agensi_kreatif', ArticleWhatIsAgency],
    ['blog_cara_memilih_agensi', ArticleChooseAgency],
    ['blog_jasa_social_media', ArticleSocialMedia],
  ])('records a WhatsApp click from the article %s', (label, Article) => {
    show(<Article />)
    const link = screen.getByRole('link', { name: /via whatsapp/i })
    expect(link.href).toMatch(/\/send\?phone=6281288971453&text=Halo/)
    expect(link).toHaveAttribute('target', '_blank')
    fireEvent.click(link)
    expect(window.dataLayer).toContainEqual(
      click({ click_label: label, click_location: 'blog_article' })
    )
  })

  it.each([
    ['', /chat via whatsapp/i, 'Halo Serasa Kreatif, saya ingin konsultasi.'],
    ['?lang=en', /chat on whatsapp/i, "Hello Serasa Kreatif, I'd like a consultation."],
  ])('offers WhatsApp in the footer %s', (query, name, text) => {
    window.history.replaceState(null, '', `/${query}`)
    show(<Footer />)
    const link = screen.getByRole('link', { name })
    expect(link.href).toContain('/send?phone=6281288971453&')
    expect(message(link)).toBe(text)
    fireEvent.click(link)
    expect(window.dataLayer).toContainEqual(
      click({ click_label: 'footer_whatsapp', click_location: 'footer' })
    )
  })
})

it.each(['iklan-digital', 'branding'])('takes the service %s to the contact form', (slug) => {
  show(<ServiceDetailClient slug={slug} />)
  expect(screen.getByRole('link', { name: /konsultasi gratis/i })).toHaveAttribute(
    'href',
    `/contact?layanan=${slug}`
  )
})
