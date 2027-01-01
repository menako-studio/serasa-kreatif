'use client'

import { useEffect, useRef } from 'react'

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
const SILENCE_LIMIT = 10000

export const NO_CAPTCHA_TOKEN = { token: '', failed: false }

export const isCaptchaRequired = () => !!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY

/**
 * Cloudflare Turnstile check. Renders nothing when no site key is set.
 * Calls onChange({ token, failed }); failed means no token is coming (blocked, error or silence).
 * A token works once: change the `key` prop after each submit to get a new one.
 * onChange must be stable, e.g. a useState setter.
 */
export default function TurnstileWidget({ onChange }) {
  const containerRef = useRef(null)

  useEffect(() => {
    if (!isCaptchaRequired()) return

    let widgetId
    const fail = () => {
      clearTimeout(timer)
      onChange({ token: '', failed: true })
      return true // tells Turnstile that the error is handled
    }
    const timer = setTimeout(fail, SILENCE_LIMIT)

    const renderWidget = () => {
      try {
        widgetId = window.turnstile.render(containerRef.current, {
          sitekey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
          // The normal widget is 300px wide, more than the printing form offers on a phone
          size: containerRef.current.parentElement.clientWidth < 300 ? 'compact' : 'normal',
          callback: (token) => {
            clearTimeout(timer)
            onChange({ token, failed: false })
          },
          // The visitor has to tick a box: that may take as long as they like
          'before-interactive-callback': () => {
            clearTimeout(timer)
            onChange(NO_CAPTCHA_TOKEN)
          },
          // Turnstile fetches a new token by itself
          'expired-callback': () => onChange(NO_CAPTCHA_TOKEN),
          'error-callback': fail,
          'unsupported-callback': fail,
        })
      } catch {
        // No window.turnstile (a blocker served an empty script) or a refused site key
        fail()
      }
    }

    onChange(NO_CAPTCHA_TOKEN)

    let script
    if (window.turnstile) {
      renderWidget()
    } else {
      script = document.querySelector(`script[src="${SCRIPT_URL}"]`)
      if (!script) {
        script = document.createElement('script')
        script.src = SCRIPT_URL
        script.async = true
        // Stays attached after this form is gone, so the next form loads the script again
        script.onerror = (event) => event.target.remove()
        document.head.appendChild(script)
      }
      script.addEventListener('load', renderWidget)
      script.addEventListener('error', fail)
    }

    return () => {
      clearTimeout(timer)
      script?.removeEventListener('load', renderWidget)
      script?.removeEventListener('error', fail)
      if (widgetId) window.turnstile?.remove(widgetId)
    }
  }, [onChange])

  if (!isCaptchaRequired()) return null

  return (
    <div className="flex justify-center py-2">
      <div ref={containerRef} />
    </div>
  )
}
