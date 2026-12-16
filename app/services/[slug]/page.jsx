import { notFound } from 'next/navigation'
import ServiceDetailClient from '@/components/ServiceDetailClient'
import BreadcrumbSchema from '@/components/BreadcrumbSchema'
import { buildMetadata, IDS, SITE_URL } from '@/lib/seo'
import { services } from '@/lib/copy-id'

// Printing keeps its own page at /services/printing, so only items with a slug get a page here.
const servicePages = services.items.filter((item) => item.slug)

export const dynamicParams = false

export function generateStaticParams() {
  return servicePages.map((item) => ({ slug: item.slug }))
}

export async function generateMetadata({ params }) {
  const { slug } = await params
  const item = servicePages.find((s) => s.slug === slug)
  if (!item) return { title: 'Layanan Tidak Ditemukan' }

  return buildMetadata({
    title: `${item.title} Jakarta`,
    description: item.shortDescription,
    path: `/services/${item.slug}`,
  })
}

function ServiceJsonLd({ item }) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: item.title,
    description: item.shortDescription,
    provider: { '@id': IDS.business },
    areaServed: { '@type': 'Country', name: 'Indonesia' },
    url: `${SITE_URL}/services/${item.slug}`,
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  )
}

export default async function ServiceDetailPage({ params }) {
  const { slug } = await params
  const item = servicePages.find((s) => s.slug === slug)
  if (!item) notFound()

  return (
    <>
      <BreadcrumbSchema
        items={[
          { name: 'Beranda', url: SITE_URL },
          { name: 'Layanan', url: `${SITE_URL}/services` },
          { name: item.title, url: `${SITE_URL}/services/${item.slug}` },
        ]}
      />
      <ServiceJsonLd item={item} />
      <ServiceDetailClient slug={item.slug} />
    </>
  )
}
