// @vitest-environment node
import { inspect } from 'node:util'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { captureException } = vi.hoisted(() => ({ captureException: vi.fn() }))
vi.mock('@sentry/nextjs', () => ({ captureException }))

const lead = {
  name: 'Budi Rahasia',
  company: 'PT Uji',
  email: 'budi@example.com',
  phone: '+62 812 3456 7890',
  budget: '',
  message: 'Halo,\nini pesan rahasia',
}
const turnstile = { TURNSTILE_SECRET_KEY: 'secret', NEXT_PUBLIC_TURNSTILE_SITE_KEY: 'site' }
const withToken = { 'x-turnstile-token': 'token' }

// The real Resend SDK runs; only the network is faked.
let resendReply, turnstileReply
const fetchMock = vi.fn(async (url) =>
  String(url).includes('api.resend.com') ? resendReply() : turnstileReply()
)
const callsTo = (host) => fetchMock.mock.calls.filter(([url]) => String(url).includes(host))
const sentEmails = () => callsTo('api.resend.com').map(([, init]) => JSON.parse(init.body))

// Env, the Resend client and the rate limiter are read when the module loads.
async function loadApi(env = {}) {
  const defaults = {
    NODE_ENV: 'production',
    CI: undefined,
    PLAYWRIGHT_TEST: undefined,
    RESEND_API_KEY: 're_test',
    CONTACT_EMAIL: 'team@example.com',
    TURNSTILE_SECRET_KEY: undefined,
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: undefined,
  }
  for (const [key, value] of Object.entries({ ...defaults, ...env })) vi.stubEnv(key, value)
  vi.resetModules()
  const { POST } = await import('@/app/api/contact/route')
  return (body = lead, headers = {}) =>
    POST(
      new Request('http://localhost/api/contact', {
        method: 'POST',
        headers,
        body: typeof body === 'string' ? body : JSON.stringify(body),
      })
    )
}

// inspect, unlike JSON.stringify, also shows the message inside an Error
function expectNoSecretsWritten() {
  const written = inspect(
    [captureException, console.error, console.warn, console.log].map((fn) => fn.mock.calls),
    { depth: null, maxStringLength: null }
  )
  for (const value of [lead.name, lead.email, lead.phone, 'pesan rahasia', 're_test']) {
    expect(written).not.toContain(value)
  }
}

function expectOneReportWithoutFormData() {
  expect(captureException).toHaveBeenCalledTimes(1)
  expectNoSecretsWritten()
}

beforeEach(() => {
  captureException.mockClear()
  fetchMock.mockClear()
  resendReply = () => Response.json({ id: '1' })
  turnstileReply = () => Response.json({ success: true })
  vi.stubGlobal('fetch', fetchMock)
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(console, 'log').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('sending the lead', () => {
  it('emails the team and keeps the success response', async () => {
    const post = await loadApi()
    const res = await post()
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ success: true, message: 'Form submitted successfully' })
    expect(res.headers.get('X-RateLimit-Limit')).toBe('3')
    expect(res.headers.get('X-RateLimit-Remaining')).toBe('2')
    expect(sentEmails()).toHaveLength(1)
    expect(sentEmails()[0].to).toEqual('team@example.com')
    expect(captureException).not.toHaveBeenCalled()
    expectNoSecretsWritten()
  })

  it('tells the team which service the visitor wants', async () => {
    const post = await loadApi()
    await post({ ...lead, service: 'Branding & <b>Positioning</b>' })
    expect(sentEmails()[0].html).toMatch(
      /Service:<\/td>\s*<td[^>]*>Branding &amp; &lt;b&gt;Positioning&lt;\/b&gt;<\/td>/
    )
    await post()
    expect(sentEmails()[1].html).toMatch(/Service:<\/td>\s*<td[^>]*>-<\/td>/)
  })

  it('limits one visitor to 3 requests per minute', async () => {
    const post = await loadApi()
    for (let i = 0; i < 3; i++) expect((await post()).status).toBe(200)
    const res = await post()
    expect(res.status).toBe(429)
    expect(res.headers.get('Retry-After')).toBe('60')
  })

  it('never fakes success because of a CI or test variable', async () => {
    const post = await loadApi({ CI: 'true', PLAYWRIGHT_TEST: 'true' })
    expect((await post()).status).toBe(200)
    expect(sentEmails()).toHaveLength(1)
  })

  it('escapes form values and keeps the subject on one line', async () => {
    const post = await loadApi()
    await post({
      ...lead,
      name: 'Budi\r\nBcc: <b>x',
      company: '<b>PT</b>',
      email: 'a<b>@x.co',
      budget: '<b>5</b>',
      phone: '08"><i>\'&',
      message: '<a href="https://evil.example">klik</a>\nbaris dua',
    })
    const [email] = sentEmails()
    expect(email.subject).toBe('New B2B Lead: Budi Bcc: <b>x (<b>PT</b>)')
    expect(email.html).not.toMatch(/<b>|<i>|href="https:/)
    expect(email.html).toContain('href="tel:08&quot;&gt;&lt;i&gt;&#39;&amp;"')
    expect(email.html).toContain('&lt;/a&gt;\nbaris dua')
  })

  it('lets the team reply straight to the visitor', async () => {
    const post = await loadApi()
    await post()
    expect(sentEmails()[0].reply_to).toBe(lead.email)
    expect(sentEmails()[0].html).toContain('href="mailto:budi@example.com"')
  })

  it.each(['budi@gmail', 'budi..s@gmail.com', 'a?cc=x%40evil.example&body=@x.co', 'Budi<b@x.co'])(
    'keeps the lead but does not link or reply to the odd address %s',
    async (email) => {
      const post = await loadApi()
      expect((await post({ ...lead, email })).status).toBe(200)
      expect(sentEmails()[0]).not.toHaveProperty('reply_to')
      expect(sentEmails()[0].html).not.toContain('mailto:')
    }
  )

  it('accepts two phone numbers and a long brief', async () => {
    const post = await loadApi()
    const phone = '+62 812 3456 7890 / (021) 555 1234 ext. 12'
    expect((await post({ ...lead, phone, message: 'x'.repeat(20000) })).status).toBe(200)
  })
})

describe('bad input', () => {
  it.each([
    ['not JSON', 'Budi Rahasia'],
    ['null', 'null'],
    ['an object as name', { ...lead, name: { a: 1 } }],
    ['an email without @', { ...lead, email: 'b' }],
    ['a name of spaces', { ...lead, name: '   ' }],
    ['a 2 MB message', { ...lead, message: 'x'.repeat(2_000_000) }],
    ['a missing phone', { ...lead, phone: undefined }],
    ['a name that is too long', { ...lead, name: 'x'.repeat(201) }],
    ['a company that is too long', { ...lead, company: 'x'.repeat(201) }],
    ['an email that is too long', { ...lead, email: `${'x'.repeat(250)}@x.co` }],
    ['a phone that is too long', { ...lead, phone: '0'.repeat(101) }],
    ['a budget that is too long', { ...lead, budget: 'x'.repeat(51) }],
  ])('answers 400 to %s without an email or a report', async (_, body) => {
    const post = await loadApi()
    expect((await post(body)).status).toBe(400)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(captureException).not.toHaveBeenCalled()
    expectNoSecretsWritten()
  })
})

describe('email failures reach the visitor and Sentry', () => {
  it.each([
    ['empty', ''],
    ['malformed', 're_test\nkey'],
  ])('answers 503 in production when RESEND_API_KEY is %s', async (_, key) => {
    const post = await loadApi({ RESEND_API_KEY: key })
    expect((await post()).status).toBe(503)
    expectOneReportWithoutFormData()
  })

  it('still works without a key in local development', async () => {
    const post = await loadApi({ NODE_ENV: 'development', RESEND_API_KEY: '' })
    expect((await post()).status).toBe(200)
    expect(captureException).not.toHaveBeenCalled()
  })

  it('answers 502 when Resend rejects the email', async () => {
    resendReply = () =>
      Response.json(
        { name: 'validation_error', statusCode: 422, message: `Invalid ${lead.email}` },
        { status: 422 }
      )
    const post = await loadApi()
    expect((await post()).status).toBe(502)
    expectOneReportWithoutFormData()
    expect(captureException.mock.calls[0][1].extra).toEqual({
      name: 'validation_error',
      statusCode: 422,
    })
  })

  it('answers 502 when Resend fails without an error body', async () => {
    resendReply = () => new Response('null', { status: 500 })
    const post = await loadApi()
    expect((await post()).status).toBe(502)
    expectOneReportWithoutFormData()
  })

  it('answers 500 and reports when something unexpected breaks', async () => {
    await loadApi()
    const { POST } = await import('@/app/api/contact/route')
    const brokenRequest = {
      headers: {
        get() {
          throw new Error(lead.email)
        },
      },
    }
    expect((await POST(brokenRequest)).status).toBe(500)
    expectOneReportWithoutFormData()
  })

  it('gives Resend a deadline and answers 502 when it passes', async () => {
    resendReply = () => Promise.reject(new DOMException('late', 'TimeoutError'))
    const post = await loadApi()
    expect((await post()).status).toBe(502)
    expect(callsTo('api.resend.com')[0][1].signal).toBeInstanceOf(AbortSignal)
    expectOneReportWithoutFormData()
  })
})

describe('Turnstile', () => {
  it('requires a valid token when both keys are set, also in CI', async () => {
    const post = await loadApi({ ...turnstile, CI: 'true', PLAYWRIGHT_TEST: 'true' })
    expect((await post()).status).toBe(400)
    turnstileReply = () =>
      Response.json({ success: false, 'error-codes': ['invalid-input-response'] })
    expect((await post(lead, withToken)).status).toBe(400)
    turnstileReply = () => Response.json({ success: true })
    expect((await post(lead, withToken)).status).toBe(200)
    expect(callsTo('cloudflare')[0][1].body).toContain('secret=secret&response=token&')
    expect(sentEmails()).toHaveLength(1)
    expect(captureException).not.toHaveBeenCalled()
  })

  it.each(Object.keys(turnstile))('sends the lead and reports when only %s is set', async (key) => {
    const post = await loadApi({ [key]: turnstile[key] })
    expect((await post()).status).toBe(200)
    expect(sentEmails()).toHaveLength(1)
    expect(callsTo('cloudflare')).toHaveLength(0)
    expectOneReportWithoutFormData()
  })

  it('reports a wrong secret instead of blaming the visitor', async () => {
    turnstileReply = () =>
      Response.json({ success: false, 'error-codes': ['invalid-input-secret'] })
    const post = await loadApi(turnstile)
    expect((await post(lead, withToken)).status).toBe(503)
    expectOneReportWithoutFormData()
  })

  it('gives Cloudflare a deadline and answers 503 when it passes', async () => {
    turnstileReply = () => Promise.reject(new DOMException('late', 'TimeoutError'))
    const post = await loadApi(turnstile)
    expect((await post(lead, withToken)).status).toBe(503)
    expect(callsTo('cloudflare')[0][1].signal).toBeInstanceOf(AbortSignal)
    expectOneReportWithoutFormData()
  })
})
