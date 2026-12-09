'use client'
import { Button } from '@repo/core'

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main id="main" className="container empty-state">
      <h1>Не удалось открыть страницу</h1>
      <p>Попробуйте ещё раз через несколько секунд.</p>
      <Button className="button button-dark" onClick={reset}>
        Попробовать снова
      </Button>
    </main>
  )
}
