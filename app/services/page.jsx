import ServicesPageClient from './ServicesPageClient'
import BreadcrumbSchema from '@/components/BreadcrumbSchema'
import { buildMetadata, IDS } from '@/lib/seo'
import { services } from '@/lib/copy-id'

export const metadata = buildMetadata({
  title: 'Jasa Social Media & Branding Jakarta',
  description:
    'Layanan social media management, branding, kampanye digital, produksi video, dan cetak offset B2B dengan hasil terukur untuk bisnis di Jabodetabek.',
  path: '/services',
})

function ServiceCatalogSchema() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    serviceType: 'Creative Agency & Social Media Management',
    provider: { '@id': IDS.business },
    areaServed: {
      '@type': 'Country',
      name: 'Indonesia',
    },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Layanan Agensi Kreatif Serasa',
      // Single source of truth: the same list that renders on the page.
      itemListElement: services.items.map((item) => ({
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: item.title,
          description: item.shortDescription,
        },
      })),
    },
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  )
}

export default function ServicesPage() {
  return (
    <>
      <BreadcrumbSchema
        items={[
          { name: 'Beranda', url: 'https://serasakreatif.id' },
          { name: 'Layanan', url: 'https://serasakreatif.id/services' },
        ]}
      />
      <ServiceCatalogSchema />
      <ServicesPageClient />
    </>
  )
}
