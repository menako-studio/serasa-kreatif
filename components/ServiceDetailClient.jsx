'use client'

import Link from 'next/link'
import { useLanguage } from '@/components/LanguageContext'
import PrimaryButton from '@/components/PrimaryButton'

/**
 * Detail page for one service category. The copy comes from the same dictionary as the homepage and
 * /services list, so a service can't say something different on its own page.
 */
export default function ServiceDetailClient({ slug }) {
  const { dict, language } = useLanguage()
  const isIndo = language === 'id'
  const items = dict?.services?.items || []
  const current = items.find((item) => item.slug === slug)
  if (!current) return null

  const related = items.filter((item) => item.slug && item.slug !== slug)

  return (
    <div>
      <section className="bg-primary pb-16 pt-32 text-white">
        <div className="container-custom">
          <p className="mb-4 text-xs font-bold uppercase tracking-wider text-brand-teal">
            {isIndo ? 'Layanan' : 'Services'}
          </p>
          <h1 className="mb-6 max-w-3xl text-4xl font-black uppercase leading-tight tracking-tight md:text-5xl">
            {current.title}
          </h1>
          <p className="max-w-2xl text-lg leading-relaxed text-white/85">
            {current.shortDescription}
          </p>
        </div>
      </section>

      <section className="section-padding">
        <div className="container-custom grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="mb-6 text-2xl font-bold text-primary md:text-3xl">
              {isIndo ? 'Yang termasuk dalam layanan ini' : 'What this service includes'}
            </h2>
            <ul className="space-y-4">
              {current.details.map((detail) => (
                <li key={detail} className="flex gap-3 text-gray-700">
                  <span aria-hidden="true" className="mt-2 h-2 w-2 shrink-0 bg-brand-teal" />
                  <span>{detail}</span>
                </li>
              ))}
            </ul>
          </div>

          <aside className="lg:col-span-4 lg:col-start-9">
            <div className="border border-gray-200 p-8">
              <p className="mb-6 text-lg font-semibold text-primary">
                {isIndo
                  ? 'Ingin tahu apakah layanan ini cocok untuk bisnis Anda?'
                  : 'Not sure if this fits your business?'}
              </p>
              <PrimaryButton href={`/contact?layanan=${slug}`}>
                {isIndo ? 'Konsultasi gratis' : 'Free consultation'}
              </PrimaryButton>
            </div>
          </aside>
        </div>
      </section>

      {related.length > 0 && (
        <section className="section-padding border-t border-gray-200 bg-gray-50">
          <div className="container-custom">
            <h2 className="mb-8 text-2xl font-bold text-primary md:text-3xl">
              {isIndo ? 'Layanan lainnya' : 'Other services'}
            </h2>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {related.map((item) => (
                <Link
                  key={item.slug}
                  href={`/services/${item.slug}`}
                  className="border border-gray-200 bg-white p-6 font-bold uppercase text-primary transition-colors hover:border-primary"
                >
                  {item.title}
                </Link>
              ))}
            </div>
            <Link
              href="/services"
              className="mt-10 inline-block text-sm font-bold uppercase text-brand-pink-text underline underline-offset-4"
            >
              {isIndo ? '← Semua layanan' : '← All services'}
            </Link>
          </div>
        </section>
      )}
    </div>
  )
}
