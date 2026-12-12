/**
 * SectionDescription - Komponen deskripsi konsisten untuk intro section
 *
 * The default colour is skipped when the caller passes its own text colour: two colour utilities on
 * one element are resolved by stylesheet order, not class order, so an override would be unreliable.
 */
const HAS_OWN_COLOR = /(^|\s)text-(white|black|primary|gray|neutral|brand|current)/

export default function SectionDescription({ children, className = '', white = false }) {
  const color = HAS_OWN_COLOR.test(className) ? '' : white ? 'text-gray-300' : 'text-gray-700'
  return (
    <p className={`mt-6 max-w-3xl text-base leading-relaxed ${color} ${className}`}>{children}</p>
  )
}
