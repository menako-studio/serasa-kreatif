'use client'

import { trackEvent } from '@/lib/analytics'
import { whatsAppUrl } from '@/lib/leadForm'
import { useLanguage } from '@/components/LanguageContext'

const MESSAGES = {
  captcha: {
    id: 'Pemeriksaan keamanan tidak bisa dimuat, jadi form belum bisa dikirim. Kirim lewat WhatsApp, isian Anda ikut terbawa.',
    en: 'The security check could not load, so the form cannot be sent yet. Send via WhatsApp, your details go with it.',
  },
  rate_limited: {
    id: 'Terlalu banyak percobaan. Tunggu sekitar satu menit, atau kirim lewat WhatsApp.',
    en: 'Too many attempts. Wait about a minute, or send via WhatsApp.',
  },
  other: {
    id: 'Maaf, pengiriman gagal. Isian Anda masih ada. Coba lagi, atau kirim lewat WhatsApp.',
    en: 'Sorry, sending failed. Your details are still here. Try again, or send them via WhatsApp.',
  },
}

/** Must be rendered inside the <form>: the WhatsApp message is built from its fields. */
export default function FormFailure({ reason, formName, className = '' }) {
  const { language } = useLanguage()
  const isIndo = language === 'id'

  // A button, not a link: GA4 records the full address of outbound links, and this one holds the
  // visitor's name and email
  const openWhatsApp = (e) => {
    const greeting = isIndo ? 'Halo Serasa Kreatif!' : 'Hello Serasa Kreatif!'
    window.open(whatsAppUrl(e.currentTarget.form, greeting), '_blank', 'noopener,noreferrer')
    trackEvent('whatsapp_chat_start', {
      event_category: 'Lead',
      page_path: window.location.pathname,
      form_name: formName,
      error_type: reason,
    })
  }

  return (
    <div
      role="alert"
      className={`border border-red-200 bg-red-50 px-4 py-3 text-red-800 ${className}`}
    >
      <p>{(MESSAGES[reason] || MESSAGES.other)[language]}</p>
      <button
        type="button"
        onClick={openWhatsApp}
        className="mt-3 bg-[#25D366] px-6 py-3 text-sm font-bold text-primary transition-colors hover:bg-[#20BA5A]"
      >
        {isIndo ? 'Kirim lewat WhatsApp' : 'Send via WhatsApp'}
      </button>
    </div>
  )
}
