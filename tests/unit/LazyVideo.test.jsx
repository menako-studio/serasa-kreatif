import { describe, it, expect, beforeAll } from 'vitest'
import { render } from '@testing-library/react'
import LazyVideo from '@/components/LazyVideo'

beforeAll(() => {
  window.IntersectionObserver = class {
    observe() {}
    disconnect() {}
  }
})

describe('LazyVideo', () => {
  it('derives a poster image next to the mp4 so there is no black box before play', () => {
    const { container } = render(<LazyVideo src="/assets/videos/arkaff.mp4" />)
    expect(container.querySelector('video').getAttribute('poster')).toBe(
      '/assets/videos/arkaff.jpg'
    )
  })

  it('lets an explicit poster win', () => {
    const { container } = render(<LazyVideo src="/a/b.mp4" poster="/x.jpg" />)
    expect(container.querySelector('video').getAttribute('poster')).toBe('/x.jpg')
  })

  it('does not set a src until the video is near the viewport', () => {
    const { container } = render(<LazyVideo src="/a/b.mp4" />)
    expect(container.querySelector('video').getAttribute('src')).toBeNull()
  })
})
