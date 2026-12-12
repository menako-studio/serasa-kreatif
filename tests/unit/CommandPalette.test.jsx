import { describe, it, expect, vi } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import CommandPalette from '@/components/CommandPalette'
import { LanguageProvider } from '@/components/LanguageContext'

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: vi.fn() }),
}))

function renderPalette() {
  return render(
    <LanguageProvider>
      <CommandPalette />
    </LanguageProvider>
  )
}

describe('CommandPalette', () => {
  it('renders nothing while closed (no floating button competing with the WhatsApp widget)', () => {
    renderPalette()
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('opens as a dialog when the navbar fires the open-search event', () => {
    renderPalette()
    act(() => {
      window.dispatchEvent(new CustomEvent('open-search'))
    })
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })
})
