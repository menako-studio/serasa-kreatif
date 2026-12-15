import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { caseStudies, localizedCase } from '@/lib/case-data'
import PortfolioVideoGrid from '@/components/PortfolioVideoGrid'
import BreadcrumbSchema from '@/components/BreadcrumbSchema'
import { Lang } from '@/components/LanguageContext'
import { buildMetadata, IDS, SITE_URL } from '@/lib/seo'

export async function generateStaticParams() {
  return caseStudies.map((study) => ({
    slug: study.slug,
  }))
}

export async function generateMetadata({ params }) {
  const found = caseStudies.find((study) => study.slug === params.slug)

  if (!found) {
    return {
      title: 'Case Study Not Found',
    }
  }

  // Metadata is Indonesian: it is the default language and what search engines index.
  const caseStudy = localizedCase(found, 'id')

  // Capitalize each word of category for aesthetic titles
  const formattedCategory = caseStudy.category
    .toLowerCase()
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')

  return buildMetadata({
    // Short title: the brand suffix is appended by the root template (keeps it under ~60 chars).
    title: `Studi Kasus ${caseStudy.client}`,
    description: `${formattedCategory}: ${caseStudy.description}`.slice(0, 160),
    path: `/portfolio/${caseStudy.slug}`,
    type: 'article',
    // Each case study has its own generated share image (opengraph-image.jsx), with the title baked in.
    image: {
      url: `${SITE_URL}/portfolio/${caseStudy.slug}/opengraph-image`,
      width: 1200,
      height: 630,
      alt: `${caseStudy.client} — ${caseStudy.title}`,
    },
  })
}

function CaseStudySchema({ caseStudy }) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    headline: `${caseStudy.client} — ${caseStudy.title}`,
    name: `${caseStudy.client} Case Study`,
    description: caseStudy.description,
    image: caseStudy.image.startsWith('http') ? caseStudy.image : `${SITE_URL}${caseStudy.image}`,
    inLanguage: 'id-ID',
    creator: { '@id': IDS.business },
    publisher: { '@id': IDS.business },
    about: {
      '@type': 'Thing',
      name: caseStudy.category,
    },
    mainEntityOfPage: `https://serasakreatif.id/portfolio/${caseStudy.slug}`,
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  )
}

export default function CaseDetailPage({ params }) {
  const caseStudy = caseStudies.find((study) => study.slug === params.slug)

  if (!caseStudy) {
    notFound()
  }

  // Indonesian copy from `id`, English from the base fields; the language toggle picks one via Lang.
  const copy = caseStudy.id || {}
  const tags = copy.tags || caseStudy.tags
  const pick = (key) => copy[key] ?? caseStudy[key]
  const localizedTitle = localizedCase(caseStudy, 'id').title

  return (
    <div className="bg-black">
      <CaseStudySchema caseStudy={localizedCase(caseStudy, 'id')} />
      <BreadcrumbSchema
        items={[
          { name: 'Beranda', url: 'https://serasakreatif.id' },
          { name: 'Portofolio', url: 'https://serasakreatif.id/portfolio' },
          { name: caseStudy.client, url: `https://serasakreatif.id/portfolio/${caseStudy.slug}` },
        ]}
      />
      {/* Hero Section - Full Screen */}
      <section className="relative flex min-h-screen items-end bg-black pt-32">
        <Image
          src={caseStudy.imageBanner || caseStudy.image}
          alt={localizedTitle}
          fill
          className="object-cover opacity-50"
          priority
          sizes="100vw"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />

        <div className="container-custom relative pb-16 pt-32 text-white">
          <div className="mb-6 flex flex-col gap-3">
            {/* Back Button */}
            <Link
              href="/portfolio"
              className="inline-flex items-center gap-2 text-sm uppercase tracking-wider text-white transition-colors hover:text-gray-300"
            >
              <svg
                aria-hidden="true"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
              <Lang id="KEMBALI KE PORTOFOLIO" en="BACK TO PORTFOLIO" />
            </Link>

            {/* Category Tag */}
            <div className="inline-block w-fit border border-white/30 px-4 py-2 text-xs font-bold uppercase tracking-widest">
              <Lang id={pick('category')} en={caseStudy.category} />
            </div>
          </div>

          {/* Title - Extra Large */}
          <h1 className="mb-4 text-4xl font-black uppercase leading-[0.95] tracking-tight text-brand-teal md:text-5xl lg:text-6xl xl:text-7xl">
            <Lang id={pick('title')} en={caseStudy.title} />
          </h1>

          {/* Client Name */}
          <p className="text-lg font-medium uppercase tracking-wider text-gray-300 md:text-xl">
            {caseStudy.client}
          </p>
        </div>
      </section>

      {/* Overview - White Section */}
      <section className="bg-white py-16 md:py-24">
        <div className="container-custom max-w-6xl">
          {/* Meta Info Grid */}
          <div className="mb-12 grid gap-8 border-b border-gray-200 pb-12 md:grid-cols-3 md:gap-10">
            <div>
              <h4 className="mb-2 text-xs font-bold uppercase tracking-widest">
                <Lang id="KLIEN" en="CLIENT" />
              </h4>
              <p className="text-xl font-black uppercase leading-tight text-primary md:text-2xl">
                {caseStudy.client}
              </p>
            </div>
            <div>
              <h4 className="mb-2 text-xs font-bold uppercase tracking-widest">TIMELINE</h4>
              <p className="text-xl font-black uppercase leading-tight text-primary md:text-2xl">
                <Lang id={pick('timeline')} en={caseStudy.timeline} />
              </p>
            </div>
            <div>
              <h4 className="mb-2 text-xs font-bold uppercase tracking-widest">
                <Lang id="PERAN KAMI" en="OUR ROLE" />
              </h4>
              <p className="text-xl font-black uppercase leading-tight text-primary md:text-2xl">
                <Lang id={pick('role')} en={caseStudy.role} />
              </p>
            </div>
          </div>

          {/* Description */}
          <div className="max-w-3xl">
            <p className="text-lg leading-relaxed text-gray-700 md:text-xl md:leading-relaxed">
              <Lang id={pick('description')} en={caseStudy.description} />
            </p>
          </div>
        </div>
      </section>

      {/* Key Results - Black Background */}
      <section className="bg-primary py-16 text-white md:py-24">
        <div className="container-custom max-w-6xl">
          <h2 className="mb-12 text-3xl font-black uppercase text-brand-pink md:text-4xl lg:text-5xl">
            <Lang id="HASIL UTAMA" en="KEY RESULTS" />
          </h2>
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4 md:gap-8">
            {caseStudy.metrics.map((metric, index) => (
              <div key={index}>
                <div className="mb-2 text-4xl font-black leading-none text-brand-yellow md:text-5xl lg:text-5xl">
                  <Lang id={copy.metrics?.[index]?.value ?? metric.value} en={metric.value} />
                </div>
                <div className="text-xs uppercase tracking-wider text-white">
                  <Lang id={copy.metrics?.[index]?.label ?? metric.label} en={metric.label} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* The Challenge - White */}
      <section className="bg-white py-16 md:py-24">
        <div className="container-custom max-w-4xl">
          <h2 className="mb-8 text-3xl font-black uppercase text-primary md:text-4xl lg:text-5xl">
            <Lang id="TANTANGAN" en="THE CHALLENGE" />
          </h2>
          <p className="text-lg leading-relaxed text-primary md:text-xl md:leading-relaxed">
            <Lang id={pick('challenge')} en={caseStudy.challenge} />
          </p>
        </div>
      </section>

      {/* First Gallery Image - Full Width */}
      {caseStudy.gallery && caseStudy.gallery.length > 0 && (
        <section className="relative h-[60vh] min-h-[500px] md:h-[80vh]">
          <Image
            src={caseStudy.gallery[0]}
            alt={`${caseStudy.client} — ${localizedTitle} (dokumentasi proyek 1)`}
            fill
            sizes="100vw"
            className="object-cover"
          />
        </section>
      )}

      {/* Our Approach - White */}
      <section className="bg-white py-16 md:py-24">
        <div className="container-custom max-w-4xl">
          <h2 className="mb-8 text-3xl font-black uppercase text-primary md:text-4xl lg:text-5xl">
            <Lang id="PENDEKATAN KAMI" en="OUR APPROACH" />
          </h2>
          <p className="text-lg leading-relaxed text-primary md:text-xl md:leading-relaxed">
            <Lang id={pick('approach')} en={caseStudy.approach} />
          </p>
        </div>
      </section>

      {/* Video Content / Gallery Grid */}
      {caseStudy.instagramLinks && caseStudy.instagramLinks.length > 0 ? (
        <PortfolioVideoGrid videos={caseStudy.instagramLinks} />
      ) : (
        caseStudy.gallery.length > 2 && (
          <section className="grid md:grid-cols-2">
            <div className="relative h-[50vh] min-h-[400px] md:h-[70vh]">
              <Image
                src={caseStudy.gallery[1]}
                alt={`${caseStudy.client} — ${localizedTitle} (dokumentasi proyek 2)`}
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
            <div className="relative h-[50vh] min-h-[400px] md:h-[70vh]">
              <Image
                src={caseStudy.gallery[2]}
                alt={`${caseStudy.client} — ${localizedTitle} (dokumentasi proyek 3)`}
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
          </section>
        )
      )}

      {/* The Results - Teal */}
      <section className="bg-brand-teal py-16 text-primary md:py-24">
        <div className="container-custom max-w-4xl">
          <h2 className="mb-8 text-3xl font-black uppercase text-primary md:text-4xl lg:text-5xl">
            <Lang id="HASIL" en="THE RESULTS" />
          </h2>
          <p className="mb-10 text-lg leading-relaxed text-primary md:mb-12 md:text-xl md:leading-relaxed">
            <Lang id={pick('results')} en={caseStudy.results} />
          </p>

          {/* Tags */}
          <div className="flex flex-wrap gap-2">
            {caseStudy.tags.map((tag, index) => (
              <span
                key={index}
                className="border border-primary px-3 py-1.5 text-xs font-bold uppercase tracking-wider"
              >
                <Lang id={tags[index] ?? tag} en={tag} />
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Remaining Gallery Images - Full Width Stack */}
      {caseStudy.gallery.length > 3 && (
        <>
          {caseStudy.gallery.slice(3).map((image, index) => (
            <section key={index} className="relative h-[60vh] min-h-[500px] md:h-[80vh]">
              <Image
                src={image}
                alt={`${caseStudy.client} — ${localizedTitle} (dokumentasi proyek ${index + 4})`}
                fill
                sizes="100vw"
                className="object-cover"
              />
            </section>
          ))}
        </>
      )}

      {/* CTA Section - Pink Accent */}
      <section className="bg-brand-pink py-16 text-white md:py-24">
        <div className="container-custom max-w-3xl text-center">
          <h2 className="mb-6 text-3xl font-black uppercase leading-tight text-brand-yellow md:text-4xl lg:text-5xl">
            <Lang id="INGIN HASIL SERUPA?" en="WANT SIMILAR RESULTS?" />
          </h2>
          <p className="mx-auto mb-8 max-w-xl text-base leading-relaxed md:mb-10 md:text-lg">
            <Lang
              id="Mari diskusikan bagaimana kami dapat membantu brand Anda mencapai tujuannya dan mengubah kehadiran digital Anda."
              en="Let's discuss how we can help your brand achieve its goals and transform your digital presence."
            />
          </p>
          <Link
            href="/contact"
            className="inline-flex items-center border-2 border-white bg-white px-10 py-3 text-sm font-bold uppercase tracking-wider text-brand-pink-text transition-all hover:bg-transparent hover:text-white md:px-12 md:py-4"
          >
            <Lang id="MULAI PROYEK" en="START PROJECT" />
          </Link>
        </div>
      </section>
    </div>
  )
}
