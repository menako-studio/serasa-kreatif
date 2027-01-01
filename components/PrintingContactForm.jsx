'use client'

import { useState } from 'react'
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
  category: 'packaging', // default category
  quantity: '1000',
  specs: '',
  notes: '',
}

export default function PrintingContactForm() {
  const { language } = useLanguage()
  const isIndo = language === 'id'
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [isSubmitting, setIsSubmitting] = useState(false)
  // null, 'success' or the reason that sendLead gave
  const [submitStatus, setSubmitStatus] = useState(null)
  const [captcha, setCaptcha] = useState(NO_CAPTCHA_TOKEN)
  const [attempt, setAttempt] = useState(0)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)
    setSubmitStatus(null)

    const details = { category: formData.category, quantity: formData.quantity }
    trackForm('printing_contact_form', 'attempt', details)

    // Package the printing-specific fields into the message field expected by /api/contact
    const combinedMessage = `
Product Category: ${formData.category.toUpperCase()}
Target Quantity: ${formData.quantity}
Specifications: ${formData.specs || 'None provided'}
Additional Notes: ${formData.notes || 'None'}
    `.trim()

    const payload = {
      name: formData.name,
      company: formData.company,
      email: formData.email,
      phone: formData.phone,
      service: 'Cetak Offset & Kemasan B2B',
      budget: 'B2B Printing Quote', // Tagging the budget field
      message: combinedMessage,
    }

    const error = await sendLead(payload, captcha.token)

    setIsSubmitting(false)
    setAttempt((prev) => prev + 1)
    setSubmitStatus(error || 'success')
    if (error) {
      trackForm('printing_contact_form', 'error', { ...details, error_type: error })
    } else {
      setFormData(EMPTY_FORM)
      trackForm('printing_contact_form', 'success', details)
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
          <label
            htmlFor="name"
            className="mb-2 block text-sm font-bold uppercase tracking-wider text-gray-700"
          >
            {isIndo ? 'Nama Narahubung *' : 'Contact Person *'}
          </label>
          <input
            type="text"
            id="name"
            name="name"
            autoComplete="name"
            required
            value={formData.name}
            onChange={handleChange}
            className="w-full border border-gray-300 px-4 py-3 transition-all focus:border-primary focus:ring-0"
            placeholder={isIndo ? 'Nama Anda' : 'Your Name'}
          />
        </div>

        <div>
          <label
            htmlFor="company"
            className="mb-2 block text-sm font-bold uppercase tracking-wider text-gray-700"
          >
            {isIndo ? 'Nama Perusahaan *' : 'Company Name *'}
          </label>
          <input
            type="text"
            id="company"
            name="company"
            autoComplete="organization"
            required
            value={formData.company}
            onChange={handleChange}
            className="w-full border border-gray-300 px-4 py-3 transition-all focus:border-primary focus:ring-0"
            placeholder={isIndo ? 'Nama perusahaan Anda' : 'Your Company Name'}
          />
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <label
            htmlFor="email"
            className="mb-2 block text-sm font-bold uppercase tracking-wider text-gray-700"
          >
            {isIndo ? 'Email Perusahaan *' : 'Corporate Email *'}
          </label>
          <input
            type="email"
            id="email"
            name="email"
            autoComplete="email"
            required
            value={formData.email}
            onChange={handleChange}
            className="w-full border border-gray-300 px-4 py-3 transition-all focus:border-primary focus:ring-0"
            placeholder="name@company.com"
          />
        </div>

        <div>
          <label
            htmlFor="phone"
            className="mb-2 block text-sm font-bold uppercase tracking-wider text-gray-700"
          >
            {isIndo ? 'WhatsApp / Nomor Telepon *' : 'WhatsApp / Phone Number *'}
          </label>
          <input
            type="tel"
            id="phone"
            name="phone"
            autoComplete="tel"
            required
            value={formData.phone}
            onChange={handleChange}
            className="w-full border border-gray-300 px-4 py-3 transition-all focus:border-primary focus:ring-0"
            placeholder="+62 812 xxxx xxxx"
          />
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <label
            htmlFor="category"
            className="mb-2 block text-sm font-bold uppercase tracking-wider text-gray-700"
          >
            {isIndo ? 'Kategori Produk *' : 'Product Category *'}
          </label>
          <select
            id="category"
            name="category"
            required
            value={formData.category}
            onChange={handleChange}
            className="w-full border border-gray-300 bg-white px-4 py-3 transition-all focus:border-primary focus:ring-0"
          >
            <option value="stationery">
              {isIndo
                ? 'Alat Tulis Perusahaan (kartu nama, kop surat, amplop)'
                : 'Corporate Stationery (Cards, letterheads, envelopes)'}
            </option>
            <option value="packaging">
              {isIndo ? 'Kemasan Custom & Kotak Korugasi' : 'Custom Packaging & Corrugated Boxes'}
            </option>
            <option value="collateral">
              {isIndo
                ? 'Materi Pemasaran (brosur, flyer, katalog)'
                : 'Marketing Collateral (Brochures, flyers, catalogs)'}
            </option>
            <option value="editorial">
              {isIndo ? 'Buku & Majalah Perusahaan' : 'Books & Corporate Magazines'}
            </option>
            <option value="custom">
              {isIndo ? 'Cetak Offset Custom Lainnya' : 'Other Custom Offset Printing'}
            </option>
          </select>
        </div>

        <div>
          <label
            htmlFor="quantity"
            className="mb-2 block text-sm font-bold uppercase tracking-wider text-gray-700"
          >
            {isIndo ? 'Estimasi Jumlah Cetak *' : 'Estimated Print Quantity *'}
          </label>
          <select
            id="quantity"
            name="quantity"
            required
            value={formData.quantity}
            onChange={handleChange}
            className="w-full border border-gray-300 bg-white px-4 py-3 transition-all focus:border-primary focus:ring-0"
          >
            <option value="500">
              {isIndo ? '500 pcs (Tier Minimum)' : '500 pcs (Minimum Tier)'}
            </option>
            <option value="1000">
              {isIndo ? '1.000 pcs (Tier Grosir Standar)' : '1,000 pcs (Standard Wholesale Tier)'}
            </option>
            <option value="5000">
              {isIndo ? '5.000 pcs (Tier Besar)' : '5,000 pcs (Bulk Tier)'}
            </option>
            <option value="10000">
              {isIndo ? '10.000+ pcs (Tier Enterprise)' : '10,000+ pcs (Enterprise Tier)'}
            </option>
          </select>
        </div>
      </div>

      <div>
        <label
          htmlFor="specs"
          className="mb-2 block text-sm font-bold uppercase tracking-wider text-gray-700"
        >
          {isIndo
            ? 'Spesifikasi Cetak (mis. Dimensi, Gramatur Kertas, Finishing)'
            : 'Printing Specifications (e.g. Dimensions, Paper Weight, Finishing)'}
        </label>
        <textarea
          id="specs"
          name="specs"
          rows={3}
          value={formData.specs}
          onChange={handleChange}
          className="w-full resize-none border border-gray-300 px-4 py-3 transition-all focus:border-primary focus:ring-0"
          placeholder={
            isIndo
              ? 'Mis. ukuran A5, Art Paper 150gsm, Laminasi Doff, Spot UV di cover...'
              : 'E.g., A5 size, Art Paper 150gsm, Matte Lamination, Spot UV on cover...'
          }
        />
      </div>

      <div>
        <label
          htmlFor="notes"
          className="mb-2 block text-sm font-bold uppercase tracking-wider text-gray-700"
        >
          {isIndo ? 'Brief Proyek / Catatan Tambahan' : 'Project Brief / Additional Notes'}
        </label>
        <textarea
          id="notes"
          name="notes"
          rows={4}
          value={formData.notes}
          onChange={handleChange}
          className="w-full resize-none border border-gray-300 px-4 py-3 transition-all focus:border-primary focus:ring-0"
          placeholder={
            isIndo
              ? 'Jelaskan kesiapan desain, target tenggat, atau kebutuhan cetak berulang Anda...'
              : 'Describe your design readiness, targeted deadlines, or recurring printing needs...'
          }
        />
      </div>

      <TurnstileWidget key={attempt} onChange={setCaptcha} />

      {submitStatus === 'success' && (
        <div
          role="status"
          aria-live="polite"
          className="border border-green-200 bg-green-50 px-4 py-3 text-green-800"
        >
          {isIndo
            ? 'Terima kasih! Permintaan penawaran Anda sudah kami terima. Spesialis kami akan menghubungi Anda dalam 24 jam.'
            : 'Thank you! Your quotation request has been received. Our Specialist will reach out to you within 24 hours.'}
        </div>
      )}

      {failure && <FormFailure reason={failure} formName="printing_contact_form" />}

      <button
        type="submit"
        disabled={isSubmitDisabled}
        className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isSubmitting
          ? isIndo
            ? 'Mengirim Permintaan...'
            : 'Sending Request...'
          : isIndo
            ? 'Minta Penawaran Custom'
            : 'Request Custom Quote'}
      </button>
    </form>
  )
}
