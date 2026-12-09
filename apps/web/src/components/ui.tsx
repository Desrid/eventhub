import Link from 'next/link'
import Image from 'next/image'
import cardStyles from './event-card.module.css'
import { SpeakerAvatar } from './speaker-avatar'
import { CardTags, CardPrice } from './card-elements'
import { LanguageSwitch } from './language-switch'
import { ArrowUpRight, ArrowRight, MapPin, CalendarDays } from 'lucide-react'
import { type Event, type Locale, eventDate, eventTime, topicLabels } from '@/lib/events'
export function Header({
  lang,
  preview = false,
  overlay = false,
}: {
  lang: Locale
  preview?: boolean
  overlay?: boolean
}) {
  const root = preview ? '/preview' : '/'
  return (
    <header className={overlay ? 'site-header site-header-overlay' : 'site-header'}>
      <div className="container header-inner">
        <Link href={`${root}?lang=${lang}`} className="wordmark" aria-label="EventHub">
          eventhub
          <span className="brand-dot" />
        </Link>
        <nav aria-label={lang === 'ru' ? 'Основная навигация' : 'Main navigation'}>
          <Link href={`${root}?lang=${lang}`}>{lang === 'ru' ? 'События' : 'Events'}</Link>
          <Link href={`/organizer?lang=${lang}`}>
            {lang === 'ru' ? 'Организаторам' : 'For organizers'}
          </Link>
          <Link href={`/account?lang=${lang}`}>{lang === 'ru' ? 'Мои билеты' : 'My tickets'}</Link>
        </nav>
        <div className="header-actions">
          <LanguageSwitch lang={lang} />
          <Link href={`/account?lang=${lang}`} className="button button-small button-dark">
            {lang === 'ru' ? 'Кабинет' : 'Account'}
            <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
    </header>
  )
}
export function Footer({ lang }: { lang: Locale }) {
  return (
    <footer className="container footer" data-entry="">
      <Link className="wordmark" href="/">
        eventhub
        <span className="brand-dot" />
      </Link>
      <p>
        {lang === 'ru'
          ? 'Встречи, после которых что-то меняется.'
          : 'Meetings that move you forward.'}
      </p>
      <span>© 2026 EventHub</span>
    </footer>
  )
}
export function eventCoverSource(event: Event) {
  const subject = {
    development: event.cover === 'grid' ? 'backend' : 'frontend',
    design: event.cover === 'wave' ? 'interfaces' : 'design-systems',
    product: 'product-research',
    data: 'ai-production',
  }[event.topic]
  return `/media/programme-art/${subject}.webp`
}
export function Poster({
  event,
  large = false,
  lang = 'ru',
}: {
  event: Event
  large?: boolean
  lang?: Locale
}) {
  return (
    <div className={`show-poster${large ? ' show-poster-large' : ''}`} aria-hidden="true">
      <Image
        className="subject-art"
        src={eventCoverSource(event)}
        alt=""
        width={1280}
        height={720}
        unoptimized
      />
      <span className="poster-topic">{topicLabels[event.topic][lang]}</span>
    </div>
  )
}
export function EventCard({
  event,
  lang,
  preview = false,
}: {
  event: Event
  lang: Locale
  preview?: boolean
}) {
  return (
    <article className={`event-card ${cardStyles.card}`} data-entry="">
      <Link
        className={`card-main ${cardStyles.link}`}
        href={`${preview ? '/preview' : ''}/events/${event.slug}?lang=${lang}`}
      >
        <Image
          className={cardStyles.art}
          src={eventCoverSource(event)}
          alt=""
          fill
          unoptimized
          sizes="(max-width: 760px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
        <div className={cardStyles.topbar}>
          <div className={cardStyles.avatars}>
            {event.speakers.slice(0, 3).map((speaker) => (
              <span key={speaker.name} aria-label={speaker.name}>
                <SpeakerAvatar speaker={speaker} />
              </span>
            ))}
          </div>
          <time
            className={cardStyles.date}
            dateTime={event.startsAt}
            aria-label={eventDate(event, lang, true)}
          >
            <strong>
              {new Intl.DateTimeFormat(lang === 'ru' ? 'ru-RU' : 'en-GB', {
                day: '2-digit',
                timeZone: event.timezone,
              }).format(new Date(event.startsAt))}
            </strong>
            <span>
              {new Intl.DateTimeFormat(lang === 'ru' ? 'ru-RU' : 'en-GB', {
                month: 'short',
                timeZone: event.timezone,
              })
                .format(new Date(event.startsAt))
                .replace('.', '')}
            </span>
          </time>
        </div>
        <div className={cardStyles.content}>
          <p className={cardStyles.labels}>
            <CardTags event={event} lang={lang} />
          </p>
          <h3>{event.title[lang]}</h3>
          <p className={cardStyles.place}>
            <MapPin size={15} aria-hidden="true" />
            {lang === 'ru' ? event.city : event.cityEn}
          </p>
          <div className={cardStyles.ticket}>
            <div>
              <CardPrice price={event.price} lang={lang} />
              <span
                className={
                  event.available === 0
                    ? 'sold-out'
                    : event.available < 15
                      ? 'few-seats'
                      : 'seat-count'
                }
              >
                {event.available === 0
                  ? lang === 'ru'
                    ? 'Мест нет'
                    : 'Sold out'
                  : preview
                    ? lang === 'ru'
                      ? 'Пример доступности'
                      : 'Sample availability'
                    : `${event.available} ${lang === 'ru' ? 'мест' : 'seats'}`}
              </span>
            </div>
            <span className={cardStyles.arrow}>
              <ArrowUpRight size={21} aria-hidden="true" />
            </span>
          </div>
        </div>
      </Link>
    </article>
  )
}
export function TimeLine({ event, lang }: { event: Event; lang: Locale }) {
  return (
    <div className="event-meta">
      <span>
        <CalendarDays size={16} />
        {eventDate(event, lang, true)} · {eventTime(event, lang)}
      </span>
      <span>
        <MapPin size={16} />
        {lang === 'ru' ? event.city : event.cityEn}
      </span>
    </div>
  )
}
export function Empty({ lang, error = false }: { lang: Locale; error?: boolean }) {
  return (
    <div className="empty-state">
      <h2>
        {error
          ? lang === 'ru'
            ? 'Не удалось загрузить события'
            : 'Events could not be loaded'
          : lang === 'ru'
            ? 'Пока ничего не нашлось'
            : 'No events found'}
      </h2>
      <p>
        {error
          ? lang === 'ru'
            ? 'Попробуйте обновить страницу чуть позже. Ваши билеты сохранятся.'
            : 'Try refreshing this page later. Your tickets are safe.'
          : lang === 'ru'
            ? 'Попробуйте другой город, тему или уберите часть фильтров.'
            : 'Try a different city, topic or fewer filters.'}
      </p>
      <Link className="button button-dark" href={error ? `/?lang=${lang}` : `?lang=${lang}`}>
        {lang === 'ru'
          ? error
            ? 'Попробовать снова'
            : 'Сбросить фильтры'
          : error
            ? 'Try again'
            : 'Clear filters'}
        <ArrowRight size={16} />
      </Link>
      {error && (
        <Link className="text-link" href="/preview">
          {lang === 'ru' ? 'Посмотреть дизайн-предпросмотр' : 'Explore the design preview'}
        </Link>
      )}
    </div>
  )
}
