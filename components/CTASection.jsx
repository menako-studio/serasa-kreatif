import Link from 'next/link'

export default function CTASection({
  title = "Let's Create Something Amazing Together",
  description = "Ready to transform your brand? Contact us and let's discuss how we can help your business stand out.",
  primaryCTA = { text: 'Start Project', href: '/contact' },
  secondaryCTA = { text: 'View Portfolio', href: '/work' },
  background = 'primary',
}) {
  const bgClasses = {
    primary: 'bg-primary',
    accent: 'bg-brand-teal',
    gradient: 'bg-gradient-to-r from-primary via-primary to-primary-dark',
  }

  const textClasses = {
    primary: 'text-white',
    accent: 'text-primary',
    gradient: 'text-white',
  }

  return (
    <section className={`section-padding ${bgClasses[background]}`}>
      <div className="container-custom">
        <div className="mx-auto max-w-4xl space-y-8 text-center">
          <h2 className={`${textClasses[background]}`}>{title}</h2>
          <p className={`text-xl ${background === 'accent' ? 'text-gray-800' : 'text-gray-300'}`}>
            {description}
          </p>

          <div className="flex flex-col justify-center gap-4 sm:flex-row">
            <Link
              href={primaryCTA.href}
              className={`btn ${
                background === 'accent'
                  ? 'bg-primary-dark text-white hover:bg-primary'
                  : 'bg-brand-teal text-primary hover:bg-opacity-90'
              } hover:scale-105`}
            >
              {primaryCTA.text}
            </Link>
            {secondaryCTA && (
              <Link
                href={secondaryCTA.href}
                className={`btn ${
                  background === 'accent'
                    ? 'border-2 border-primary-dark text-primary hover:bg-primary-dark hover:text-white'
                    : 'border-2 border-white text-white hover:bg-white hover:text-primary'
                }`}
              >
                {secondaryCTA.text}
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
