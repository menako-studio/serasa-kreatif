import * as Sentry from '@sentry/nextjs'
import { NextResponse } from 'next/server'
import { Resend } from 'resend'

// Room for both timeouts below plus sending the Sentry report
export const maxDuration = 20

const TURNSTILE_TIMEOUT = 3000
const RESEND_TIMEOUT = 6000

// Simple in-memory rate limiter using Token Bucket algorithm
const RATE_LIMIT_WINDOW = 60 * 1000 // 1 minute
const MAX_REQUESTS_PER_WINDOW = process.env.NODE_ENV === 'production' ? 3 : 20
const clientBuckets = new Map()

// Safe initialization of Resend client
let resend = null
if (process.env.RESEND_API_KEY && process.env.RESEND_API_KEY.trim() !== '') {
  try {
    resend = new Resend(process.env.RESEND_API_KEY)
  } catch {
    // A malformed key is reported as email_not_configured on each request; the error text holds the key
  }
}

const destEmail = process.env.CONTACT_EMAIL || 'serasakreatif.id@gmail.com'

// Generous on purpose: the forms have no maxLength, and a rejected visitor only sees a generic error
const MAX_LENGTH = {
  name: 200,
  company: 200,
  email: 254,
  phone: 100,
  service: 200,
  budget: 50,
  message: 50000,
}

// Stricter than the check that accepts a lead: Resend refuses the whole email if replyTo is malformed,
// and "?" or "&" in a mailto: link could add recipients
const LINKABLE_EMAIL =
  /^[A-Za-z0-9_+'-]+(\.[A-Za-z0-9_+'-]+)*@([A-Za-z0-9]+(-+[A-Za-z0-9]+)*\.)+[A-Za-z]{2,}$/

// Returns the trimmed form fields, or null when the input is not a usable lead
function readFields(body) {
  if (!body || typeof body !== 'object') return null

  const fields = {}
  for (const [key, max] of Object.entries(MAX_LENGTH)) {
    const value = body[key] ?? ''
    if (typeof value !== 'string') return null
    fields[key] = key === 'message' ? value.trim() : value.trim().replace(/\s+/g, ' ')
    if (fields[key].length > max) return null
  }

  const { name, email, phone, message } = fields
  return name && phone && message && /^[^\s@]+@[^\s@]+$/.test(email) ? fields : null
}

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const escapeHtml = (value) => value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char])

// Never pass form values or provider messages here: Sentry also records console output
function reportFailure(code, details = {}) {
  console.error(`Contact form: ${code}`, details)
  Sentry.captureException(new Error(`Contact form: ${code}`), {
    extra: details,
    fingerprint: ['contact-form', code],
  })
}

function checkRateLimit(ip) {
  const now = Date.now()

  // Lazy cleanup of expired client buckets to prevent memory leaks in serverless warm containers
  for (const [key, bucket] of clientBuckets.entries()) {
    if (now - bucket.lastRefill > RATE_LIMIT_WINDOW) {
      clientBuckets.delete(key)
    }
  }

  if (!clientBuckets.has(ip)) {
    clientBuckets.set(ip, {
      tokens: MAX_REQUESTS_PER_WINDOW - 1,
      lastRefill: now,
    })
    return { allowed: true, remaining: MAX_REQUESTS_PER_WINDOW - 1 }
  }

  const bucket = clientBuckets.get(ip)
  const timePassed = now - bucket.lastRefill
  const tokensToAdd = Math.floor(timePassed / (RATE_LIMIT_WINDOW / MAX_REQUESTS_PER_WINDOW))

  if (tokensToAdd > 0) {
    bucket.tokens = Math.min(MAX_REQUESTS_PER_WINDOW, bucket.tokens + tokensToAdd)
    bucket.lastRefill = now
  }

  if (bucket.tokens > 0) {
    bucket.tokens -= 1
    clientBuckets.set(ip, bucket)
    return { allowed: true, remaining: bucket.tokens }
  }

  return { allowed: false, remaining: 0 }
}

export async function POST(request) {
  try {
    // Get client IP address
    const ip = request.headers.get('x-forwarded-for') || '127.0.0.1'

    const { allowed, remaining } = checkRateLimit(ip)
    if (!allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again in a minute.' },
        {
          status: 429,
          headers: {
            'X-RateLimit-Limit': MAX_REQUESTS_PER_WINDOW.toString(),
            'X-RateLimit-Remaining': '0',
            'Retry-After': '60',
          },
        }
      )
    }

    const fields = readFields(await request.json().catch(() => null))
    if (!fields) {
      return NextResponse.json({ error: 'Missing or invalid fields' }, { status: 400 })
    }
    const { name, company, email, phone, service, budget, message } = fields

    // Turnstile needs both keys. Without the site key no visitor can get a token, so requiring one
    // would reject every lead.
    const turnstileSecret = process.env.TURNSTILE_SECRET_KEY
    const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
    if (!turnstileSecret !== !turnstileSiteKey) {
      reportFailure('turnstile_half_configured')
    }
    if (turnstileSecret && turnstileSiteKey) {
      const turnstileToken = request.headers.get('x-turnstile-token')
      if (!turnstileToken) {
        return NextResponse.json({ error: 'Verification token is missing' }, { status: 400 })
      }

      try {
        const verifyResponse = await fetch(
          'https://challenges.cloudflare.com/turnstile/v0/siteverify',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: `secret=${encodeURIComponent(turnstileSecret)}&response=${encodeURIComponent(
              turnstileToken
            )}&remoteip=${encodeURIComponent(ip)}`,
            signal: AbortSignal.timeout(TURNSTILE_TIMEOUT),
          }
        )
        const verifyData = await verifyResponse.json()
        if (verifyData['error-codes']?.some((code) => code.endsWith('-input-secret'))) {
          reportFailure('turnstile_wrong_secret')
          return NextResponse.json({ error: 'Verification system error' }, { status: 503 })
        }
        if (!verifyData.success) {
          return NextResponse.json({ error: 'Failed captcha verification' }, { status: 400 })
        }
      } catch (err) {
        reportFailure('turnstile_unreachable', { name: err?.name })
        return NextResponse.json({ error: 'Verification system error' }, { status: 503 })
      }
    }

    if (resend) {
      const canReply = LINKABLE_EMAIL.test(email)
      const emailHtml = escapeHtml(email)
      const phoneHtml = escapeHtml(phone)

      // The SDK returns network errors and timeouts as `error`, it does not throw them
      const { data, error } = await resend.emails.send(
        {
          // Note: If you haven't verified a domain in Resend, you must send from 'onboarding@resend.dev'
          from: 'Serasa Contact Form <onboarding@resend.dev>',
          to: destEmail,
          ...(canReply && { replyTo: email }),
          subject: `New B2B Lead: ${name} (${company || 'No Company'})`,
          html: `
            <div style="font-family: sans-serif; padding: 20px; color: #0B2545; max-width: 600px; border: 1px solid #e2e8f0; border-radius: 8px;">
              <h2 style="border-bottom: 2px solid #00D9FF; padding-bottom: 10px; margin-top: 0;">New Contact Submission</h2>
              <p>You received a new message from the Serasa Kreatif website contact form.</p>
              <table style="width: 100%; border-collapse: collapse; margin-top: 15px;">
                <tr>
                  <td style="padding: 6px 0; font-weight: bold; width: 120px;">Name:</td>
                  <td style="padding: 6px 0;">${escapeHtml(name)}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; font-weight: bold;">Company:</td>
                  <td style="padding: 6px 0;">${escapeHtml(company) || '-'}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; font-weight: bold;">Email:</td>
                  <td style="padding: 6px 0;">${canReply ? `<a href="mailto:${emailHtml}">${emailHtml}</a>` : emailHtml}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; font-weight: bold;">Phone:</td>
                  <td style="padding: 6px 0;"><a href="tel:${phoneHtml}">${phoneHtml}</a></td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; font-weight: bold;">Service:</td>
                  <td style="padding: 6px 0;">${escapeHtml(service) || '-'}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; font-weight: bold;">Budget:</td>
                  <td style="padding: 6px 0;">${escapeHtml(budget) || '-'}</td>
                </tr>
              </table>
              <div style="margin-top: 20px; padding: 15px; background-color: #f8fafc; border-left: 4px solid #FFA500; border-radius: 4px;">
                <h4 style="margin: 0 0 8px 0; color: #2B2D42;">Message:</h4>
                <p style="margin: 0; line-height: 1.5; white-space: pre-wrap;">${escapeHtml(message)}</p>
              </div>
            </div>
          `,
        },
        { signal: AbortSignal.timeout(RESEND_TIMEOUT) }
      )

      if (!data?.id) {
        reportFailure('email_not_sent', { name: error?.name, statusCode: error?.statusCode })
        return NextResponse.json(
          { error: 'Failed to send message via email provider' },
          { status: 502 }
        )
      }
    } else if (process.env.NODE_ENV === 'production') {
      reportFailure('email_not_configured')
      return NextResponse.json({ error: 'Email service is not configured' }, { status: 503 })
    } else {
      // Graceful fallback for local development when credentials are not configured yet
      console.warn('Resend API Key is missing. Message logged locally:', fields)
    }

    const response = NextResponse.json(
      { success: true, message: 'Form submitted successfully' },
      { status: 200 }
    )

    // Set rate limiter headers
    response.headers.set('X-RateLimit-Limit', MAX_REQUESTS_PER_WINDOW.toString())
    response.headers.set('X-RateLimit-Remaining', remaining.toString())

    return response
  } catch (error) {
    reportFailure('unexpected', { name: error?.name })
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
