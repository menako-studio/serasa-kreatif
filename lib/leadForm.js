// Longer than the 9 seconds /api/contact may spend on its own timeouts, so the browser does not
// report a failure for a lead that is still being sent
const TIMEOUT = 12000

// Keeps the link short enough to open. The full message stays in the form.
const WHATSAPP_TEXT_LIMIT = 1500

/**
 * Posts a lead to /api/contact. Never throws.
 * @returns {Promise<null | 'rate_limited' | 'bad_response' | 'timeout' | 'network_error'>} null when sent
 */
export async function sendLead(payload, turnstileToken) {
  // Not AbortSignal.timeout(): iOS 15 and older Android browsers do not have it
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT)

  try {
    const response = await fetch('/api/contact', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(turnstileToken ? { 'X-Turnstile-Token': turnstileToken } : {}),
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })
    if (response.ok) return null
    return response.status === 429 ? 'rate_limited' : 'bad_response'
  } catch {
    return controller.signal.aborted ? 'timeout' : 'network_error'
  } finally {
    clearTimeout(timer)
  }
}

/** Builds a WhatsApp link from what the visitor typed, using the form's own labels. */
export function whatsAppUrl(form, greeting) {
  const lines = [...form.elements]
    .filter((field) => field.labels?.length && field.value.trim())
    .map((field) => {
      // "Spesifikasi Cetak (mis. Dimensi)" and "Email *" become "Spesifikasi Cetak" and "Email"
      const label = field.labels[0].textContent.replace(/\s*(\(.*\))?\s*\*?\s*$/, '')
      return `${label}: ${field.selectedOptions?.[0].text ?? field.value.trim()}`
    })

  // Array.from splits by character, so an emoji is never cut in half (encodeURIComponent would throw)
  const text = Array.from([greeting, ...lines].join('\n'))
  const shortened =
    text.length > WHATSAPP_TEXT_LIMIT
      ? text.slice(0, WHATSAPP_TEXT_LIMIT).join('') + '…'
      : text.join('')

  return `https://api.whatsapp.com/send?phone=6281288971453&text=${encodeURIComponent(shortened)}`
}
