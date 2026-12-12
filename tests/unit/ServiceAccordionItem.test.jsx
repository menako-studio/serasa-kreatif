import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import ServiceAccordionItem from '@/components/ServiceAccordionItem'

const service = {
  title: 'Social Media Management',
  shortDescription: 'Kelola akun Instagram dan TikTok harian.',
  details: ['Kalender konten bulanan', 'Laporan performa'],
  preview: '/assets/images/thumbnail/Thumbnail-JAPO.webp',
}

describe('ServiceAccordionItem', () => {
  it('keeps the collapsed description in the DOM so crawlers can read it', () => {
    render(<ServiceAccordionItem service={service} isOpen={false} onToggle={() => {}} />)
    expect(screen.getByText('Kelola akun Instagram dan TikTok harian.')).toBeInTheDocument()
    expect(screen.getByText('Kalender konten bulanan')).toBeInTheDocument()
  })

  it('hides the collapsed panel from keyboard and screen readers (inert)', () => {
    render(<ServiceAccordionItem service={service} isOpen={false} onToggle={() => {}} />)
    const panel = screen.getByRole('region', { hidden: true })
    expect(panel).toHaveAttribute('inert')
  })

  it('wires the button to the panel with aria-expanded and aria-controls', () => {
    const { rerender } = render(
      <ServiceAccordionItem service={service} isOpen={false} onToggle={() => {}} />
    )
    const button = screen.getByRole('button', { name: /social media management/i })
    const panelId = button.getAttribute('aria-controls')
    expect(panelId).toBeTruthy()
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(document.getElementById(panelId)).toBeInTheDocument()

    rerender(<ServiceAccordionItem service={service} isOpen onToggle={() => {}} />)
    expect(screen.getByRole('button', { name: /social media management/i })).toHaveAttribute(
      'aria-expanded',
      'true'
    )
    expect(screen.getByRole('region')).not.toHaveAttribute('inert')
  })

  it('does not download the preview image until the item has been opened', () => {
    const { container, rerender } = render(
      <ServiceAccordionItem service={service} isOpen={false} onToggle={() => {}} />
    )
    expect(container.querySelector('img')).toBeNull()
    rerender(<ServiceAccordionItem service={service} isOpen onToggle={() => {}} />)
    expect(container.querySelector('img')).not.toBeNull()
  })
})
