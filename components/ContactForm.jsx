'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { trackForm } from '@/lib/analytics'
import { sendLead } from '@/lib/leadForm'
import FormFailure from '@/components/FormFailure'
import { useLanguage } from '@/components/LanguageContext'
import TurnstileWidget, { NO_CAPTCHA_TOKEN, isCaptchaRequired } from '@/components/TurnstileWidget'

const EMPTY_FORM = {
  name: '',
  company: '',
  email: '',
  phone: '',
  service: '',
  budget: '',
  message: '',
}

export default function ContactForm() {
  const { language, dict } = useLanguage()
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [isSubmitting, setIsSubmitting] = useState(false)
  // null, 'success' or the reason that sendLead gave
  const [submitStatus, setSubmitStatus] = useState(null)
  const [captcha, setCaptcha] = useState(NO_CAPTCHA_TOKEN)
  const [attempt, setAttempt] = useState(0)

  const isIndo = language === 'id'
  const cDict = dict?.contact || {}
  // Printing is the one service without a slug
  const services = dict.services.items.map(({ slug = 'printing', title }) => ({ slug, title }))

  // Service pages link here with ?layanan=<slug>. Read from window.location because useSearchParams()
  // and searchParams would stop this page from being prerendered.
  useEffect(() => {
    const service = new URLSearchParams(window.location.search).get('layanan')
    if (service) setFormData((prev) => ({ ...prev, service }))
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)
    setSubmitStatus(null)

    const details = { budget: formData.budget }
    trackForm('contact_form', 'attempt', details)

    const service = services.find(({ slug }) => slug === formData.service)?.title
    const error = await sendLead({ ...formData, service }, captcha.token)

    setIsSubmitting(false)
    setAttempt((prev) => prev + 1)
    setSubmitStatus(error || 'success')
    if (error) {
      trackForm('contact_form', 'error', { ...details, error_type: error })
    } else {
      setFormData(EMPTY_FORM)
      trackForm('contact_form', 'success', details)
    }
  }

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }))
    setSubmitStatus((prev) => (prev === 'success' ? null : prev))
  }

  const isSubmitDisabled = isSubmitting || (isCaptchaRequired() && !captcha.token)
  const failure = submitStatus !== 'success' && (captcha.failed ? 'captcha' : submitStatus)

  // method="post": if the visitor sends before React is ready, the browser submits the form itself and
  // would otherwise put their details in the address
  return (
    <form method="post" onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <label htmlFor="name" className="mb-2 block text-sm font-medium text-gray-700">
            {cDict.formContactName || 'Full Name'} *
          </label>
          <input
            type="text"
            id="name"
            name="name"
            autoComplete="name"
            required
            value={formData.name}
            onChange={handleChange}
            className="w-full rounded-lg border border-gray-300 px-4 py-3 transition-all focus:border-transparent focus:ring-2 focus:ring-primary"
            placeholder={isIndo ? 'Nama Anda' : 'Your Name'}
          />
        </div>

        <div>
          <label htmlFor="company" className="mb-2 block text-sm font-medium text-gray-700">
            {cDict.formCompanyName || 'Company'}
          </label>
          <input
            type="text"
            id="company"
            name="company"
            autoComplete="organization"
            value={formData.company}
            onChange={handleChange}
            className="w-full rounded-lg border border-gray-300 px-4 py-3 transition-all focus:border-transparent focus:ring-2 focus:ring-primary"
            placeholder={isIndo ? 'Nama perusahaan Anda' : 'Your company name'}
          />
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <label htmlFor="email" className="mb-2 block text-sm font-medium text-gray-700">
            {cDict.formEmail || 'Email'} *
          </label>
          <input
            type="email"
            id="email"
            name="email"
            autoComplete="email"
            required
            value={formData.email}
            onChange={handleChange}
            className="w-full rounded-lg border border-gray-300 px-4 py-3 transition-all focus:border-transparent focus:ring-2 focus:ring-primary"
            placeholder="your@email.com"
          />
        </div>

        <div>
          <label htmlFor="phone" className="mb-2 block text-sm font-medium text-gray-700">
            {cDict.formPhone || 'Phone Number'} *
          </label>
          <input
            type="tel"
            id="phone"
            name="phone"
            autoComplete="tel"
            required
            value={formData.phone}
            onChange={handleChange}
            className="w-full rounded-lg border border-gray-300 px-4 py-3 transition-all focus:border-transparent focus:ring-2 focus:ring-primary"
            placeholder="+62 812 xxxx xxxx"
          />
        </div>
      </div>

      <div>
        <label htmlFor="service" className="mb-2 block text-sm font-medium text-gray-700">
          {isIndo ? 'Layanan yang diminati (opsional)' : 'Service of interest (optional)'}
        </label>
        <select
          id="service"
          name="service"
          value={formData.service}
          onChange={handleChange}
          className="w-full rounded-lg border border-gray-300 px-4 py-3 transition-all focus:border-transparent focus:ring-2 focus:ring-primary"
        >
          <option value="">{isIndo ? 'Pilih layanan' : 'Select a service'}</option>
          {services.map(({ slug, title }) => (
            <option key={slug} value={slug}>
              {title}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="budget" className="mb-2 block text-sm font-medium text-gray-700">
          {isIndo ? 'Kisaran Anggaran (opsional)' : 'Budget Range (optional)'}
        </label>
        <select
          id="budget"
          name="budget"
          value={formData.budget}
          onChange={handleChange}
          className="w-full rounded-lg border border-gray-300 px-4 py-3 transition-all focus:border-transparent focus:ring-2 focus:ring-primary"
        >
          <option value="">{isIndo ? 'Pilih kisaran' : 'Select range'}</option>
          <option value="< 10M">{isIndo ? 'Di bawah 10 Juta' : 'Under 10 Million'}</option>
          <option value="10M - 25M">{isIndo ? '10 - 25 Juta' : '10 - 25 Million'}</option>
          <option value="25M - 50M">{isIndo ? '25 - 50 Juta' : '25 - 50 Million'}</option>
          <option value="50M - 100M">{isIndo ? '50 - 100 Juta' : '50 - 100 Million'}</option>
          <option value="> 100M">{isIndo ? 'Di atas 100 Juta' : 'Over 100 Million'}</option>
        </select>
      </div>

      <div>
        <label htmlFor="message" className="mb-2 block text-sm font-medium text-gray-700">
          {isIndo ? 'Ringkasan Proyek *' : 'Project Summary *'}
        </label>
        <textarea
          id="message"
          name="message"
          required
          rows={6}
          value={formData.message}
          onChange={handleChange}
          className="w-full resize-none rounded-lg border border-gray-300 px-4 py-3 transition-all focus:border-transparent focus:ring-2 focus:ring-primary"
          placeholder={
            isIndo
              ? 'Jelaskan proyek, tujuan, dan linimasa Anda...'
              : 'Tell us about your project, goals, and timeline...'
          }
        />
      </div>

      <TurnstileWidget key={attempt} onChange={setCaptcha} />

      {submitStatus === 'success' && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-green-800"
        >
          {isIndo
            ? 'Terima kasih! Kami akan menghubungi Anda dalam waktu 24 jam.'
            : 'Thank you! We will contact you within 24 hours.'}
        </div>
      )}

      {failure && <FormFailure reason={failure} formName="contact_form" className="rounded-lg" />}

      <button
        type="submit"
        disabled={isSubmitDisabled}
        className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isSubmitting
          ? isIndo
            ? 'Mengirim...'
            : 'Sending...'
          : cDict.formSubmit || 'Send Message'}
      </button>

      <p className="text-center text-sm text-gray-500">
        {isIndo
          ? 'Dengan mengirimkan formulir ini, Anda menyetujui '
          : 'By submitting this form, you agree to our '}
        <Link href="/privacy-policy" className="underline hover:text-primary">
          {isIndo ? 'kebijakan privasi' : 'privacy policy'}
        </Link>
        {isIndo ? ' kami.' : '.'}
      </p>
    </form>
  )
}
