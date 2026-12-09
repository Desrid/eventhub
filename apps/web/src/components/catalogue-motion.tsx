'use client'

import { useEffect, useRef, type ReactNode } from 'react'

const clamp = (value: number) => Math.min(1, Math.max(0, value))

export function CatalogueMotion({ children }: { children: ReactNode }) {
  const page = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = page.current
    if (!root || !('IntersectionObserver' in window)) return
    const hero = root.querySelector<HTMLElement>('.programme-hero')
    const sections = Array.from(root.querySelectorAll<HTMLElement>('[data-entry]'))
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    let stop: (() => void) | undefined

    function start() {
      stop?.()
      if (preference.matches) return
      const visible = new Set<HTMLElement>()
      let frame = 0

      function draw() {
        frame = 0
        const height = document.documentElement.clientHeight
        if (hero && visible.has(hero)) {
          const box = hero.getBoundingClientRect()
          hero.style.setProperty(
            '--departure',
            clamp(-box.top / Math.max(1, box.height)).toFixed(4),
          )
        }
        // Measure the stationary parent; only its children move.
        const positions = Array.from(visible)
          .filter((node) => node !== hero)
          .map((node) => ({ node, top: node.getBoundingClientRect().top }))
        for (const { node, top } of positions) {
          const progress = clamp((height - top) / Math.min(310, height * 0.43))
          node.style.setProperty('--entry', (1 - (1 - progress) ** 2).toFixed(4))
        }
      }

      function schedule() {
        if (!frame && visible.size) frame = requestAnimationFrame(draw)
      }

      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const node = entry.target as HTMLElement
            if (entry.isIntersecting) visible.add(node)
            else {
              visible.delete(node)
              const above = entry.boundingClientRect.bottom <= 0
              node.style.setProperty(node === hero ? '--departure' : '--entry', above ? '1' : '0')
            }
          }
          schedule()
        },
        { rootMargin: '64px 0px' },
      )

      if (hero) observer.observe(hero)
      sections.forEach((section) => observer.observe(section))
      window.addEventListener('scroll', schedule, { passive: true })
      window.addEventListener('resize', schedule)
      stop = () => {
        observer.disconnect()
        window.removeEventListener('scroll', schedule)
        window.removeEventListener('resize', schedule)
        cancelAnimationFrame(frame)
        hero?.style.removeProperty('--departure')
        sections.forEach((section) => section.style.removeProperty('--entry'))
      }
    }

    start()
    preference.addEventListener('change', start)
    return () => {
      preference.removeEventListener('change', start)
      stop?.()
    }
  }, [children])

  return (
    <div ref={page} className="catalogue-motion">
      {children}
    </div>
  )
}
