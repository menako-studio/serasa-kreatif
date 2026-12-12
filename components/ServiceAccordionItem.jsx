'use client'

import { useEffect, useId, useState } from 'react'
import Image from 'next/image'

/**
 * ServiceAccordionItem - Komponen item accordion untuk services
 * Adjusted for dark theme: white headings, stronger contrast, larger typography
 *
 * The panel is ALWAYS in the DOM and collapses with a CSS grid-rows transition. It used to be
 * mounted only when open, so the service descriptions never appeared in the HTML crawlers read.
 * While collapsed the panel is `inert`, which removes it from tab order and the accessibility tree.
 */
export default function ServiceAccordionItem({
  service,
  isOpen,
  onToggle,
  previewImage,
  variant = 'dark',
}) {
  const isDark = variant === 'dark'
  const headerText = isDark ? 'text-white' : 'text-primary'
  const headerHover = isDark ? 'hover:text-gray-200' : 'hover:text-gray-800'
  const descText = isDark ? 'text-gray-300' : 'text-primary'
  const detailsText = isDark ? 'text-gray-400' : 'text-primary'
  const imageBg = isDark ? 'bg-white/5' : 'bg-gray-100'

  const id = useId()
  const buttonId = `${id}-button`
  const panelId = `${id}-panel`

  // Load the preview image only once the item has been opened (a collapsed item would otherwise
  // download an image nobody can see).
  const [hasOpened, setHasOpened] = useState(isOpen)
  useEffect(() => {
    if (isOpen) setHasOpened(true)
  }, [isOpen])
  const imageSrc = service.preview || previewImage
  const showImage = imageSrc && (isOpen || hasOpened)

  return (
    <div className="group transition-colors duration-300 hover:bg-gray-50">
      <button
        id={buttonId}
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={panelId}
        className={`flex w-full items-center justify-between px-4 py-8 text-left transition-colors duration-300 ${headerHover}`}
      >
        <span
          className={`font-sans text-2xl font-medium tracking-tight transition-transform duration-300 group-hover:translate-x-2 md:text-3xl ${headerText}`}
        >
          {service.title}
        </span>
        <svg
          aria-hidden="true"
          className={`ml-4 h-6 w-6 flex-shrink-0 transform transition-transform duration-300 ${
            isOpen ? 'rotate-180' : 'rotate-0'
          }`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        inert={isOpen ? undefined : ''}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
          isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="px-4 pb-10 pt-4">
            <div className="grid gap-8 md:grid-cols-2 lg:gap-12">
              <div className="space-y-6">
                <p className={`text-base leading-relaxed ${descText}`}>
                  {service.shortDescription || service.description}
                </p>
                {service.details && (
                  <ul className={`grid gap-2 text-sm ${detailsText}`}>
                    {service.details.map((d, i) => (
                      <li key={d + i} className="flex items-start gap-3">
                        <span aria-hidden="true" className="mt-1 text-brand-teal">
                          •
                        </span>
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {service.link && (
                  <div className="pt-4">
                    <a
                      href={service.link}
                      className="inline-flex items-center gap-2 bg-brand-teal px-6 py-3 text-xs font-bold uppercase tracking-wider text-primary transition-colors duration-200 hover:bg-brand-accent"
                    >
                      <span>Explore {service.brandName || service.title}</span>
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
                          strokeWidth={2.5}
                          d="M9 5l7 7-7 7"
                        />
                      </svg>
                    </a>
                  </div>
                )}
              </div>
              <div className={`relative aspect-video w-full overflow-hidden rounded ${imageBg}`}>
                {showImage && (
                  <Image
                    src={imageSrc}
                    alt={service.title}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 50vw"
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
