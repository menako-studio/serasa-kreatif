'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import * as Sentry from '@sentry/nextjs'

// Catches errors in the root layout, which the segment-level error boundaries cannot. Without it,
// Sentry cannot see React render errors at the app root, and the visitor gets a blank page.
export default function GlobalError({ error }) {
  useEffect(() => {
    Sentry.captureException(error)
  }, [error])

  return (
    <html lang="id">
      <body>
        <main style={{ padding: '6rem 1.5rem', fontFamily: 'system-ui, sans-serif' }}>
          <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>Terjadi kesalahan</h1>
          <p style={{ marginTop: '1rem' }}>
            Maaf, halaman ini belum bisa ditampilkan. Silakan muat ulang halaman atau kembali ke
            beranda.
          </p>
          <Link href="/" style={{ display: 'inline-block', marginTop: '2rem', fontWeight: 700 }}>
            Kembali ke beranda
          </Link>
        </main>
      </body>
    </html>
  )
}
