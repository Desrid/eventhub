'use client'

import { useRef, useState, type KeyboardEvent, type TouchEvent, type CSSProperties } from 'react'
import Link from 'next/link'
import type { Route } from 'next'
import { ArrowUpRight, ChevronLeft, ChevronRight, MapPin } from 'lucide-react'
import { type Event, type Locale, eventDate } from '@/lib/events'
import { Poster } from './ui'
import { SpeakerAvatar } from './speaker-avatar'
import { CardTags, CardPrice } from './card-elements'
import styles from './event-spotlight.module.css'

export function EventSpotlight({
  events,
  lang,
  preview = false,
}: {
  events: Event[]
  lang: Locale
  preview?: boolean
}) {
  const [selected, setSelected] = useState(0)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const swiped = useRef(false)
  const index = Math.min(selected, Math.max(0, events.length - 1))
  const event = events[index]
  if (!event) return null
  const multiple = events.length > 1

  function move(direction: number) {
    setSelected(
      (current) =>
        (Math.min(current, events.length - 1) + direction + events.length) % events.length,
    )
  }

  function onKeyDown(e: KeyboardEvent<HTMLElement>) {
    if (!multiple || e.altKey || e.ctrlKey || e.metaKey || (e.target as HTMLElement).closest('a'))
      return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      move(e.key === 'ArrowLeft' ? -1 : 1)
    }
    if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault()
      setSelected(e.key === 'Home' ? 0 : events.length - 1)
    }
  }

  function onTouchEnd(e: TouchEvent<HTMLElement>) {
    const end = e.changedTouches[0]
    const start = touch.current
    touch.current = null
    if (!multiple || !start || !end) return
    const dx = end.clientX - start.x
    const dy = end.clientY - start.y
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      swiped.current = true
      move(dx < 0 ? 1 : -1)
    }
  }

  return (
    <section
      id="featured"
      className={styles.spotlight}
      aria-label={lang === 'ru' ? 'Избранные события' : 'Featured events'}
      aria-roledescription={lang === 'ru' ? 'карусель' : 'carousel'}
    >
      <div className={styles.viewport}>
        <div className={`container ${styles.inner}`}>
          <div className={styles.stage}>
            {events.map((item, i) => {
              let offset = (i - index + events.length) % events.length
              if (offset > events.length / 2) offset -= events.length
              const active = i === index
              const href = `${preview ? '/preview' : ''}/events/${item.slug}?lang=${lang}` as Route
              return (
                <div
                  key={item.id}
                  className={styles.slide}
                  data-active={active}
                  data-distance={Math.abs(offset)}
                  data-slide={i}
                  aria-hidden={!active}
                  style={{ '--offset': offset } as CSSProperties}
                >
                  <article
                    className={styles.card}
                    inert={!active}
                    aria-labelledby={`spotlight-title-${i}`}
                    onTouchStart={(e) => {
                      const start = e.touches[0]
                      swiped.current = false
                      touch.current = start ? { x: start.clientX, y: start.clientY } : null
                    }}
                    onTouchEnd={onTouchEnd}
                    onTouchCancel={() => {
                      touch.current = null
                    }}
                    onClickCapture={(e) => {
                      if (swiped.current) {
                        e.preventDefault()
                        e.stopPropagation()
                        swiped.current = false
                      }
                    }}
                  >
                    <Link href={href} className={styles.cover} aria-label={item.title[lang]}>
                      <Poster event={item} lang={lang} large />
                    </Link>
                    <div className={styles.topbar}>
                      {item.speakers.length > 0 && (
                        <div className={styles.speakers}>
                          <div className={styles.avatars} aria-hidden="true">
                            {item.speakers.slice(0, 3).map((speaker) => (
                              <span key={speaker.name}>
                                <SpeakerAvatar speaker={speaker} />
                              </span>
                            ))}
                          </div>
                          <p className="sr-only">
                            {item.speakers
                              .slice(0, 3)
                              .map((speaker) => speaker.name)
                              .join(' · ')}
                          </p>
                        </div>
                      )}
                      <time
                        className={styles.date}
                        dateTime={item.startsAt}
                        aria-label={eventDate(item, lang, true)}
                      >
                        <strong>
                          {new Intl.DateTimeFormat(lang === 'ru' ? 'ru-RU' : 'en-GB', {
                            day: '2-digit',
                            timeZone: item.timezone,
                          }).format(new Date(item.startsAt))}
                        </strong>
                        <span>
                          {new Intl.DateTimeFormat(lang === 'ru' ? 'ru-RU' : 'en-GB', {
                            month: 'short',
                            timeZone: item.timezone,
                          })
                            .format(new Date(item.startsAt))
                            .replace('.', '')}
                        </span>
                      </time>
                    </div>
                    <div className={styles.info}>
                      <p className={styles.meta}>
                        <CardTags event={item} lang={lang} />
                      </p>
                      <h2 id={`spotlight-title-${i}`}>
                        <Link href={href}>{item.title[lang]}</Link>
                      </h2>
                      <p className={styles.place}>
                        <MapPin size={16} aria-hidden="true" />
                        <span>
                          {lang === 'ru' ? item.city : item.cityEn} · {item.venue[lang]}
                        </span>
                      </p>
                      <div className={styles.footer}>
                        <CardPrice price={item.price} lang={lang} />
                        <Link className={styles.action} href={href}>
                          {lang === 'ru' ? 'Программа' : 'Programme'}
                          <ArrowUpRight size={16} aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>
                  {!active && Math.abs(offset) === 1 && (
                    <button
                      className={styles.selectSlide}
                      type="button"
                      tabIndex={-1}
                      aria-label={`${lang === 'ru' ? 'Показать событие' : 'Show event'}: ${item.title[lang]}`}
                      onClick={() => setSelected(i)}
                    />
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
      {multiple && (
        <>
          <div className={`container ${styles.navigation}`}>
            <button
              className={`${styles.arrow} ${styles.previous}`}
              type="button"
              aria-label={lang === 'ru' ? 'Предыдущее событие' : 'Previous event'}
              onClick={() => move(-1)}
              onKeyDown={onKeyDown}
            >
              <ChevronLeft size={32} aria-hidden="true" />
            </button>
            <button
              className={`${styles.arrow} ${styles.next}`}
              type="button"
              aria-label={lang === 'ru' ? 'Следующее событие' : 'Next event'}
              onClick={() => move(1)}
              onKeyDown={onKeyDown}
            >
              <ChevronRight size={32} aria-hidden="true" />
            </button>
          </div>
          <div className={`container ${styles.controls}`}>
            <div
              className={styles.dots}
              aria-label={lang === 'ru' ? 'Выбор события' : 'Choose event'}
            >
              {events.map((item, i) => (
                <button
                  type="button"
                  key={item.id}
                  aria-label={`${i + 1}. ${item.title[lang]}`}
                  aria-current={i === index ? 'true' : undefined}
                  onClick={() => setSelected(i)}
                  onKeyDown={onKeyDown}
                >
                  <span />
                </button>
              ))}
            </div>
          </div>
        </>
      )}
      <div>
        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {index + 1} / {events.length}: {event.title[lang]}
        </p>
      </div>
    </section>
  )
}
