import Link from 'next/link'

// Explicit variants instead of className overrides: two Tailwind utilities that set the same
// property (e.g. text-brand-pink-text vs text-primary) are resolved by stylesheet order, not by
// class order, so overriding a base style from the outside is unreliable.
const VARIANTS = {
  // Default: outlined pink button for white / light surfaces. Pink text variant keeps AA contrast.
  outline: 'border-brand-pink-text text-brand-pink-text hover:bg-brand-pink-text hover:text-white',
  // For coloured sections (e.g. the teal CTA band): solid white that inverts to navy on hover.
  onAccent:
    'border-white bg-white text-primary hover:border-primary hover:bg-primary hover:text-white',
}

/**
 * PrimaryButton - Tombol utama dengan style konsisten
 */
export default function PrimaryButton({ href, children, variant = 'outline', className = '' }) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center rounded-lg border-2 px-8 py-4 font-bold uppercase transition-colors duration-200 ${VARIANTS[variant] ?? VARIANTS.outline} ${className}`}
    >
      {children}
    </Link>
  )
}
