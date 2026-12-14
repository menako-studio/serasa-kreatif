import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import Hero from '@/components/Hero'
import { LanguageProvider } from '@/components/LanguageContext'

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
}))
vi.mock('framer-motion', async () => {
  const actual = await vi.importActual('framer-motion')
  // Exit animations run on real time, not on the fake timers, so mount the next slide immediately.
  return {
    ...actual,
    useReducedMotion: () => false,
    AnimatePresence: ({ children }) => children,
  }
})

function renderHero() {
  return render(
    <LanguageProvider>
      <Hero />
    </LanguageProvider>
  )
}

describe('Hero', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    // jsdom reports document.hidden === true unless pretendToBeVisual; the carousel skips ticks
    // while hidden, so make the test page visible.
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows a primary CTA to the contact page and a secondary CTA to the portfolio', () => {
    renderHero()
    const primary = screen.getByRole('link', { name: /mulai proyek|start project/i })
    const secondary = screen.getByRole('link', { name: /lihat karya|view work/i })
    expect(primary.getAttribute('href')).toBe('/contact')
    expect(secondary.getAttribute('href')).toBe('/portfolio')
  })

  it('has a pause control for the autoplay carousel (WCAG 2.2.2)', () => {
    renderHero()
    expect(screen.getByRole('button', { name: /jeda|pause/i })).toBeTruthy()
  })

  it('stops advancing slides after the pause control is pressed', () => {
    renderHero()
    const pause = screen.getByRole('button', { name: /jeda|pause/i })
    const slideOne = screen.getByRole('button', { name: /tampilkan slide 1|show slide 1/i })
    expect(slideOne.getAttribute('aria-current')).toBe('true')

    fireEvent.click(pause)
    act(() => {
      vi.advanceTimersByTime(20000)
    })
    expect(slideOne.getAttribute('aria-current')).toBe('true')
    expect(pause.getAttribute('aria-pressed')).toBe('true')
  })

  it('keeps autoplay running until it is paused', () => {
    renderHero()
    act(() => {
      vi.advanceTimersByTime(6100)
    })
    expect(
      screen
        .getByRole('button', { name: /tampilkan slide 2|show slide 2/i })
        .getAttribute('aria-current')
    ).toBe('true')
  })

  it('offers the pause control on banner slides too', () => {
    renderHero()
    act(() => {
      vi.advanceTimersByTime(6100)
    })
    expect(screen.getAllByRole('button', { name: /jeda|pause/i }).length).toBeGreaterThan(0)
  })
})
