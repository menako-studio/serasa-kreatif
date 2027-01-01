import { act, cleanup, configure, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ContactForm from '@/components/ContactForm'
import PrintingContactForm from '@/components/PrintingContactForm'
import PortfolioFilters from '@/components/PortfolioFilters'
import { LanguageProvider } from '@/components/LanguageContext'

// The default of 1 second is tight on a busy CI machine: a real API handler answers these forms
configure({ asyncUtilTimeout: 4000 })

vi.mock('next/navigation', () => ({ usePathname: () => '/contact' }))
vi.mock('@sentry/nextjs', () => ({ captureException: vi.fn() }))

const visitor = {
  name: 'Budi Rahasia',
  company: 'PT Rahasia',
  email: 'budi@example.com',
  phone: '+62 812 3456 7890',
}
const forms = [
  ['contact', ContactForm, { ...visitor, message: 'Butuh konten Instagram' }, /kirim pesan/i],
  [
    'printing',
    PrintingContactForm,
    { ...visitor, specs: 'Art Paper 150gsm', notes: 'Kotak ukuran A5' },
    /minta penawaran/i,
  ],
]
const failure = /pengiriman gagal/i
const captchaFailure = /pemeriksaan keamanan/i

// The forms talk to the real /api/contact handler and the real Resend SDK.
// Only the internet is faked: Resend, Cloudflare and the Turnstile script.
let POST, resendReply, browserFetch, widget
const fetchMock = vi.fn(async (url, init) => {
  if (url === '/api/contact') return browserFetch(init)
  return String(url).includes('api.resend.com')
    ? resendReply()
    : Response.json({ success: init.body.includes('response=good-token') })
})
const emails = () =>
  fetchMock.mock.calls
    .filter(([url]) => String(url).includes('api.resend.com'))
    .map(([, init]) => JSON.parse(init.body).html)

async function setup({ turnstile = false } = {}) {
  vi.stubEnv('NODE_ENV', 'production')
  vi.stubEnv('RESEND_API_KEY', 're_test')
  vi.stubEnv('TURNSTILE_SECRET_KEY', turnstile ? 'secret' : '')
  vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', turnstile ? 'site' : '')
  vi.resetModules()
  POST = (await import('@/app/api/contact/route')).POST
}

const show = (Form) =>
  render(
    <LanguageProvider>
      <Form />
    </LanguageProvider>
  )
const field = (name) => document.querySelector(`[name="${name}"]`)
const fill = (values) => {
  for (const [name, value] of Object.entries(values))
    fireEvent.change(field(name), { target: { value } })
}
const submitButton = () => document.querySelector('button[type="submit"]')
const script = () => document.querySelector('script[src*="challenges.cloudflare.com"]')
const whatsAppText = () => new URL(window.open.mock.calls[0][0]).searchParams.get('text')

function installTurnstile() {
  window.turnstile = {
    render: vi.fn((container, options) => {
      widget = options
      return `widget-${window.turnstile.render.mock.calls.length}`
    }),
    remove: vi.fn(),
    reset: vi.fn(),
  }
}

beforeEach(() => {
  fetchMock.mockClear()
  resendReply = () => Response.json({ id: '1' })
  browserFetch = ({ method, headers, body }) =>
    POST(new Request('http://localhost/api/contact', { method, headers, body }))
  widget = undefined
  window.dataLayer = []
  window.gtag = vi.fn()
  window.open = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  cleanup()
  script()?.remove()
  delete window.turnstile
  window.history.replaceState(null, '', '/')
  document.cookie = 'lang=; max-age=0; path=/'
  window.localStorage?.clear()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe.each(forms)('%s form', (kind, Form, values, buttonName) => {
  const [choices, inEmail, details] = {
    contact: [{ budget: '25M - 50M' }, ['25M - 50M'], { budget: '' }],
    printing: [
      { category: 'editorial', quantity: '5000' },
      ['EDITORIAL', '5000', 'B2B Printing Quote', '>Cetak Offset &amp; Kemasan B2B</td>'],
      { category: 'packaging', quantity: '1000' },
    ],
  }[kind]
  const tracked = (event) => expect(window.dataLayer).toContainEqual(expect.objectContaining(event))

  it('delivers every field to the team and clears the form', async () => {
    await setup()
    show(Form)
    fill(values)
    fill(choices)
    fireEvent.click(screen.getByRole('button', { name: buttonName }))

    expect(await screen.findByRole('status')).toHaveTextContent(/terima kasih/i)
    expect(emails()).toHaveLength(1)
    for (const value of [...Object.values(values), ...inEmail]) expect(emails()[0]).toContain(value)
    expect(field('name')).toHaveValue('')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('never sends personal data or the company name to analytics', async () => {
    await setup()
    show(Form)
    fill(values)
    fireEvent.click(submitButton())
    await screen.findByRole('status')

    resendReply = () => Response.json({ name: 'x', message: 'x' }, { status: 403 })
    fill(values)
    fireEvent.click(submitButton())
    fireEvent.click(await screen.findByRole('button', { name: /whatsapp/i }))

    const sent = JSON.stringify([window.dataLayer, window.gtag.mock.calls])
    for (const event of ['attempt', 'success', 'error']) expect(sent).toContain(`form_${event}`)
    expect(sent).toContain('whatsapp_chat_start')
    for (const value of Object.values(values)) {
      expect(sent).not.toContain(value)
      expect(sent).not.toContain(encodeURIComponent(value))
    }
  })

  it('keeps the input after a failure and offers WhatsApp with the same content', async () => {
    await setup()
    resendReply = () => Response.json({ name: 'x', message: 'x' }, { status: 403 })
    show(Form)
    fill(values)
    fireEvent.click(submitButton())

    expect(await screen.findByRole('alert')).toHaveTextContent(failure)
    for (const [name, value] of Object.entries(values)) expect(field(name)).toHaveValue(value)
    expect(submitButton()).toBeEnabled()

    const button = screen.getByRole('button', { name: /kirim lewat whatsapp/i })
    expect(button).toHaveAttribute('type', 'button')
    fireEvent.click(button)
    expect(window.open).toHaveBeenCalledWith(
      expect.stringMatching(/^https:\/\/api\.whatsapp\.com\/send\?phone=6281288971453&text=/),
      '_blank',
      'noopener,noreferrer'
    )
    for (const value of Object.values(values)) expect(whatsAppText()).toContain(value)
    expect(whatsAppText()).not.toMatch(/\*|opsional|undefined|null|Pilih kisaran/)
    expect(whatsAppText()).toMatch(/\nEmail.*: budi@example\.com\n/)
  })

  it('explains the rate limit', async () => {
    await setup()
    show(Form)
    for (let i = 0; i < 3; i++) {
      fill(values)
      fireEvent.click(submitButton())
      await screen.findByRole('status')
    }
    fill(values)
    fireEvent.click(submitButton())
    expect(await screen.findByRole('alert')).toHaveTextContent(/terlalu banyak.*satu menit/i)
    expect(emails()).toHaveLength(3)
  })

  it('reports a lost connection', async () => {
    await setup()
    browserFetch = () => Promise.reject(new TypeError('Failed to fetch'))
    show(Form)
    fill(values)
    fireEvent.click(submitButton())
    expect(await screen.findByRole('alert')).toHaveTextContent(failure)
    expect(submitButton()).toBeEnabled()

    fireEvent.click(screen.getByRole('button', { name: /whatsapp/i }))
    const report = {
      form_name: kind === 'contact' ? 'contact_form' : 'printing_contact_form',
      error_type: 'network_error',
    }
    tracked({ ...report, ...details, submission_status: 'error' })
    tracked({ ...report, event: 'whatsapp_chat_start' })
  })

  it('removes a message once it no longer applies', async () => {
    await setup()
    show(Form)
    fill(values)
    fireEvent.click(submitButton())
    await screen.findByRole('status')
    fill({ name: 'Ani' })
    expect(screen.queryByRole('status')).toBeNull()

    browserFetch = () => Promise.reject(new TypeError('Failed to fetch'))
    fill(values)
    fireEvent.click(submitButton())
    await screen.findByRole('alert')
    fill({ name: 'Ani' })
    expect(screen.getByRole('alert')).toBeInTheDocument()

    browserFetch = () => new Promise(() => {})
    fireEvent.click(submitButton())
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('stops waiting after 12 seconds, later than the 9 seconds the server may need', async () => {
    await setup()
    vi.useFakeTimers()
    browserFetch = ({ signal }) =>
      new Promise((_, reject) => {
        signal?.addEventListener('abort', () => reject(new DOMException('late', 'AbortError')))
      })
    show(Form)
    fill(values)
    fireEvent.click(submitButton())

    await act(() => vi.advanceTimersByTimeAsync(11000))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(submitButton()).toBeDisabled()

    await act(() => vi.advanceTimersByTimeAsync(1500))
    expect(screen.getByRole('alert')).toHaveTextContent(failure)
    expect(submitButton()).toBeEnabled()
    tracked({ submission_status: 'error', error_type: 'timeout' })
  })

  it('shows failures in English when the visitor chose English', async () => {
    window.history.replaceState(null, '', '/?lang=en')
    await setup()
    browserFetch = () => Promise.reject(new TypeError('Failed to fetch'))
    show(Form)
    fill(values)
    fireEvent.click(submitButton())
    expect(await screen.findByRole('alert')).toHaveTextContent(/sending failed/i)
    fireEvent.click(screen.getByRole('button', { name: /send via whatsapp/i }))
    expect(whatsAppText()).toMatch(/^Hello/)
    expect(whatsAppText()).toMatch(/phone/i)

    browserFetch = async () => Response.json({}, { status: 429 })
    fireEvent.click(submitButton())
    expect(await screen.findByText(/too many attempts/i)).toBeInTheDocument()
  })

  it('lets the browser fill in contact details and never calls a required field optional', async () => {
    await setup()
    show(Form)
    const autofill = { name: 'name', company: 'organization', email: 'email', phone: 'tel' }
    for (const [name, value] of Object.entries(autofill))
      expect(field(name)).toHaveAttribute('autocomplete', value)
    expect(field('phone')).toBeRequired() // the API refuses a lead without it
    for (const el of document.querySelectorAll('[required]'))
      expect(el.labels[0]).not.toHaveTextContent(/opsional|optional/i)
  })

  it('keeps personal data out of the address when sent before the page is ready', () => {
    show(Form)
    expect(document.querySelector('form')).toHaveAttribute('method', 'post')
  })

  describe('with Turnstile', () => {
    beforeEach(() => setup({ turnstile: true }))

    it('passes the token on and asks for a new one after sending', async () => {
      installTurnstile()
      show(Form)
      fill(values)
      expect(submitButton()).toBeDisabled()
      expect(window.turnstile.render).toHaveBeenCalledWith(
        expect.any(HTMLElement),
        expect.objectContaining({ sitekey: 'site', size: 'compact' }) // jsdom has no layout: width 0
      )

      act(() => widget.callback('good-token'))
      fireEvent.click(submitButton())
      await screen.findByRole('status')
      expect(emails()).toHaveLength(1)

      // A token works once, so the old widget makes room for a new one
      expect(window.turnstile.remove).toHaveBeenCalledWith('widget-1')
      expect(window.turnstile.render).toHaveBeenCalledTimes(2)
      expect(submitButton()).toBeDisabled()
    })

    it('can be retried after the token was refused', async () => {
      installTurnstile()
      show(Form)
      fill(values)
      act(() => widget.callback('bad-token'))
      fireEvent.click(submitButton())
      expect(await screen.findByRole('alert')).toHaveTextContent(failure)
      expect(window.turnstile.render).toHaveBeenCalledTimes(2)
      expect(submitButton()).toBeDisabled()

      act(() => void widget['error-callback']('300010'))
      expect(screen.getByRole('alert')).toHaveTextContent(captchaFailure)

      act(() => widget.callback('good-token'))
      fireEvent.click(submitButton())
      await screen.findByRole('status')
      expect(emails()).toHaveLength(1)
    })

    it('renders the widget once the script has loaded', () => {
      show(Form)
      expect(script().src).toBe(
        'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
      )
      installTurnstile()
      fireEvent.load(script())
      act(() => widget.callback('good-token'))
      expect(submitButton()).toBeEnabled()
      expect(screen.queryByRole('alert')).toBeNull()
    })

    it('explains a blocked script and still offers WhatsApp', () => {
      show(Form)
      fill(values)
      fireEvent.error(script())
      expect(screen.getByRole('alert')).toHaveTextContent(captchaFailure)
      expect(submitButton()).toBeDisabled()
      fireEvent.click(screen.getByRole('button', { name: /kirim lewat whatsapp/i }))
      for (const value of Object.values(values)) expect(whatsAppText()).toContain(value)
    })

    it('explains a blocked script in English', () => {
      window.history.replaceState(null, '', '/?lang=en')
      show(Form)
      fireEvent.error(script())
      expect(screen.getByRole('alert')).toHaveTextContent(/security check/i)
    })

    it('explains a script that a blocker replaced with an empty file', () => {
      show(Form)
      fireEvent.load(script())
      expect(screen.getByRole('alert')).toHaveTextContent(captchaFailure)
    })

    it.each(['before', 'after'])('loads the script again if it failed %s leaving', (moment) => {
      const { unmount } = show(Form)
      const failed = script()
      if (moment === 'after') unmount()
      fireEvent.error(failed)
      if (moment === 'before') unmount()
      show(Form)
      expect(script()).not.toBeNull()
      expect(script()).not.toBe(failed)
    })

    it('keeps the token while the visitor is still typing', () => {
      vi.useFakeTimers()
      installTurnstile()
      show(Form)
      act(() => widget.callback('good-token'))
      act(() => vi.advanceTimersByTime(60000))
      expect(submitButton()).toBeEnabled()
      expect(screen.queryByRole('alert')).toBeNull()
    })

    it('explains a silent check after 10 seconds and recovers when the token arrives', () => {
      vi.useFakeTimers()
      show(Form)
      act(() => vi.advanceTimersByTime(9000))
      expect(screen.queryByRole('alert')).toBeNull()
      act(() => vi.advanceTimersByTime(1500))
      expect(screen.getByRole('alert')).toHaveTextContent(captchaFailure)

      installTurnstile()
      fireEvent.load(script())
      act(() => widget.callback('good-token'))
      expect(screen.queryByRole('alert')).toBeNull()
      expect(submitButton()).toBeEnabled()
    })

    it('does not complain while the visitor still has to tick the box', () => {
      vi.useFakeTimers()
      installTurnstile()
      show(Form)
      act(() => widget['before-interactive-callback']())
      act(() => vi.advanceTimersByTime(60000))
      expect(screen.queryByRole('alert')).toBeNull()
    })

    it.each(['error-callback', 'unsupported-callback'])('explains %s', (callback) => {
      installTurnstile()
      show(Form)
      act(() => void widget[callback]('300010'))
      expect(screen.getByRole('alert')).toHaveTextContent(captchaFailure)
    })

    it('does not crash when the widget refuses to render', () => {
      installTurnstile()
      window.turnstile.render.mockImplementation(() => {
        throw new Error('Invalid sitekey')
      })
      show(Form)
      expect(screen.getByRole('alert')).toHaveTextContent(captchaFailure)
    })

    it('waits for a new token when the old one expires', () => {
      installTurnstile()
      show(Form)
      act(() => widget.callback('good-token'))
      act(() => widget['expired-callback']())
      expect(submitButton()).toBeDisabled()
      expect(screen.queryByRole('alert')).toBeNull()
    })

    it('stops when the visitor leaves before the script has loaded', () => {
      const { unmount } = show(Form)
      const pending = script()
      unmount()
      const read = vi.fn()
      Object.defineProperty(window, 'turnstile', { configurable: true, get: read })
      fireEvent.load(pending)
      expect(read).not.toHaveBeenCalled()
    })
  })
})

it('shortens a long message for WhatsApp without breaking an emoji', async () => {
  await setup()
  browserFetch = () => Promise.reject(new TypeError('Failed to fetch'))
  show(ContactForm)
  // Two lengths, so that one of them would be cut in the middle of an emoji
  for (const start of ['', 'x']) {
    window.open.mockClear()
    fill({ ...visitor, message: start + '🎨'.repeat(3000) })
    fireEvent.click(submitButton())
    await waitFor(() => expect(submitButton()).toBeEnabled())
    fireEvent.click(screen.getByRole('button', { name: /whatsapp/i }))
    expect(whatsAppText().length).toBeLessThan(3200)
    expect(whatsAppText()).toContain(visitor.phone)
    expect(whatsAppText()).toMatch(/🎨…$/u)
  }
})

it('sends the budget to WhatsApp in words: "10M" reads as 10 billion in Indonesian', async () => {
  await setup()
  browserFetch = () => Promise.reject(new TypeError('Failed to fetch'))
  show(ContactForm)
  fill({ ...visitor, message: 'Halo', budget: '10M - 25M' })
  fireEvent.click(submitButton())
  fireEvent.click(await screen.findByRole('button', { name: /whatsapp/i }))
  expect(whatsAppText()).toContain('10 - 25 Juta')
})

describe('service of interest', () => {
  const values = { ...visitor, message: 'Halo' }

  it.each([
    ['?layanan=iklan-digital', 'Iklan Digital &amp; Digital Marketing', /^Layanan/, /^Pilih/],
    ['?layanan=iklan-digital&lang=en', 'Digital Marketing &amp; Ads', /^Service/, /^Select/],
  ])(
    'arrives from the service page and reaches the team: %s',
    async (query, title, label, placeholder) => {
      window.history.replaceState(null, '', `/contact${query}`)
      await setup()
      show(ContactForm)
      expect(field('service')).toHaveValue('iklan-digital')
      expect(field('service').labels[0]).toHaveTextContent(label)
      expect(field('service').options[0]).toHaveTextContent(placeholder)
      fill(values)
      fireEvent.click(submitButton())
      await screen.findByRole('status')
      expect(emails()[0]).toContain(`>${title}</td>`)
    }
  )

  it('goes along to WhatsApp when sending fails', async () => {
    window.history.replaceState(null, '', '/contact?layanan=branding')
    await setup()
    browserFetch = () => Promise.reject(new TypeError('Failed to fetch'))
    show(ContactForm)
    fill(values)
    fireEvent.click(submitButton())
    fireEvent.click(await screen.findByRole('button', { name: /whatsapp/i }))
    expect(whatsAppText()).toContain('\nLayanan yang diminati: Branding & Positioning\n')
  })

  it.each(['', '?layanan=%3Cb%3Etidak-ada'])(
    'stays optional and offers every service: "%s"',
    async (query) => {
      window.history.replaceState(null, '', `/contact${query}`)
      await setup()
      show(ContactForm)
      expect(field('service')).not.toBeRequired()
      expect(field('service')).toHaveDisplayValue('Pilih layanan')
      expect(field('service').options).toHaveLength(7)
      fill(values)
      fireEvent.click(submitButton())
      await screen.findByRole('status')
      expect(emails()[0]).toMatch(/Service:<\/td>\s*<td[^>]*>-<\/td>/)

      fill({ ...values, service: 'printing' })
      fireEvent.click(submitButton())
      await screen.findByRole('status')
      expect(emails()[1]).toContain('>Cetak Offset &amp; Kemasan B2B</td>')
    }
  )
})

it('uses 16px portfolio filters on phones so iOS does not zoom the page on focus', () => {
  render(
    <PortfolioFilters
      filterOptions={{ services: ['ALL SERVICES'], industries: ['ALL INDUSTRIES'] }}
      currentFilters={{}}
      onFilterChange={() => {}}
    />
  )
  for (const el of document.querySelectorAll('input, select')) expect(el).toHaveClass('text-base')
})
