import Link from 'next/link'
import Image from 'next/image'
import { CatalogueMotion } from './catalogue-motion'
import { EventSpotlight } from './event-spotlight'
import { ArrowUpRight, ArrowDown } from 'lucide-react'
import { type Event, type Filters, type Locale, filterEvents, topicLabels } from '@/lib/events'
import { Header, Footer, EventCard, Empty } from './ui'
import type { Route } from 'next'
import { CatalogFilters } from './catalog-filters'
export function Catalog({
  events,
  filters,
  lang,
  preview = false,
  error = false,
}: {
  events: Event[]
  filters: Filters
  lang: Locale
  preview?: boolean
  error?: boolean
}) {
  const selected = filterEvents(events, filters),
    root = preview ? '/preview' : '/'
  function topicUrl(topic: string): Route {
    const p = new URLSearchParams(
      Object.entries(filters).filter(([, v]) => !!v) as [string, string][],
    )
    if (topic) p.set('topic', topic)
    else p.delete('topic')
    p.set('lang', lang)
    return `${root}?${p}#events` as Route
  }
  return (
    <CatalogueMotion>
      {preview && (
        <aside className="preview-notice">
          {lang === 'ru'
            ? 'Дизайн-предпросмотр · События и доступность — примеры. Запись и оплата отключены.'
            : 'Design preview · Events and availability are samples. Booking and payment are disabled.'}
        </aside>
      )}
      <Header lang={lang} preview={preview} overlay />
      <main id="main">
        <section className="programme-hero">
          <div className="keynote-scene" aria-hidden="true">
            {['stage', 'back-row', 'middle-row', 'front-row'].map((plane) => (
              <div key={plane} className={`keynote-layer ${plane}`}>
                <Image
                  className={`keynote-plane ${plane}`}
                  src={`/media/keynote-ai/${plane === 'stage' ? 'stage-it' : plane}.webp`}
                  alt=""
                  fill
                  unoptimized
                  loading="eager"
                  fetchPriority={plane === 'stage' ? 'high' : 'auto'}
                  sizes="100vw"
                />
              </div>
            ))}
          </div>
          <div className="container programme-intro">
            <h1>
              {lang === 'ru' ? 'Встречи про IT' : 'Meetups in tech'}{' '}
              <span>{lang === 'ru' ? 'и дизайн' : 'and design'}</span>
            </h1>
            <p>
              {lang === 'ru'
                ? 'Доклады, практические воркшопы и разборы кейсов для разработчиков, дизайнеров и продуктовых команд'
                : 'Talks, hands-on workshops and case studies for developers, designers and product teams'}
            </p>
            <a className="button programme-action" href="#events">
              {lang === 'ru' ? 'Смотреть афишу' : 'Explore events'}{' '}
              <ArrowDown size={16} aria-hidden="true" />
            </a>
          </div>
        </section>
        <EventSpotlight events={events} lang={lang} preview={preview} />
        <section id="events" className="catalog-section">
          <div className="container">
            <div className="section-heading" data-entry="">
              <div>
                <h2>{lang === 'ru' ? 'Афиша событий' : 'Event listings'}</h2>
              </div>
            </div>
            <CatalogFilters events={events} filters={filters} lang={lang} />

            <div className="topics" aria-label={lang === 'ru' ? 'Темы событий' : 'Event topics'}>
              <Link aria-current={!filters.topic ? 'page' : undefined} href={topicUrl('')}>
                {lang === 'ru' ? 'Все события' : 'All events'}
              </Link>
              {Object.entries(topicLabels).map(([key, label]) => (
                <Link
                  key={key}
                  aria-current={filters.topic === key ? 'page' : undefined}
                  href={topicUrl(key)}
                >
                  {label[lang]}
                </Link>
              ))}
            </div>
            {selected.length ? (
              <div className="events-grid">
                {selected.map((event) => (
                  <EventCard key={event.id} event={event} lang={lang} preview={preview} />
                ))}
              </div>
            ) : (
              <Empty lang={lang} error={error} />
            )}
          </div>
        </section>
        <section className="container organizer-callout" data-entry="">
          <div>
            <h2>{lang === 'ru' ? 'Соберите своих.' : 'Bring your people together.'}</h2>
            <p>
              {lang === 'ru'
                ? 'Создайте событие и откройте регистрацию для своего сообщества.'
                : 'Create an event and open registration for your community.'}
            </p>
          </div>
          <Link className="button button-dark" href={`/organizer?lang=${lang}`}>
            {lang === 'ru' ? 'Организовать событие' : 'Organize an event'}
            <ArrowUpRight size={24} aria-hidden="true" />
          </Link>
        </section>
      </main>
      <Footer lang={lang} />
    </CatalogueMotion>
  )
}
