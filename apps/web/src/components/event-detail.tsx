import { Button } from '@repo/core'
import Link from 'next/link'
import Image from 'next/image'
import {
  ArrowLeft,
  ArrowUpRight,
  MapPin,
  Clock3,
  Mic2,
  Coffee,
  Code2,
  CalendarDays,
} from 'lucide-react'
import { type Event, type Locale, eventDate, eventTime } from '@/lib/events'
import { Header, Footer, eventCoverSource } from './ui'
import { Booking } from './booking'
import { SpeakerAvatar } from './speaker-avatar'
import { CardTags, CardPrice } from './card-elements'
import styles from './event-detail.module.css'

export function EventDetail({
  event,
  lang,
  preview = false,
}: {
  event: Event
  lang: Locale
  preview?: boolean
}) {
  const ru = lang === 'ru'
  const root = preview ? '/preview' : '/'
  return (
    <>
      {preview && (
        <aside className="preview-notice">
          {ru
            ? 'Дизайн-предпросмотр · Событие и доступность — примеры.'
            : 'Design preview · Sample event and availability.'}
        </aside>
      )}
      <Header lang={lang} preview={preview} overlay />
      <main id="main" className={styles.page}>
        <section className={styles.hero} aria-labelledby="event-title">
          <div className={styles.backdrop} aria-hidden="true">
            <Image src={eventCoverSource(event)} alt="" fill unoptimized priority sizes="100vw" />
          </div>
          <div className={`container ${styles.heroInner}`}>
            <Link className={styles.back} href={`${root}?lang=${lang}`}>
              <ArrowLeft size={17} aria-hidden="true" />
              {ru ? 'Все события' : 'All events'}
            </Link>
            <div className={styles.heroLayout}>
              <div className={styles.intro}>
                <CardTags event={event} lang={lang} />
                <h1 id="event-title">{event.title[lang]}</h1>
                <div className={styles.facts}>
                  <p>
                    <CalendarDays size={19} aria-hidden="true" />
                    <time dateTime={event.startsAt}>
                      {eventDate(event, lang, true)} · {eventTime(event, lang)}
                    </time>
                  </p>
                  <p>
                    <MapPin size={19} aria-hidden="true" />
                    <span>
                      {ru ? event.city : event.cityEn} · {event.venue[lang]}
                    </span>
                  </p>
                </div>
                <a className={styles.programmeLink} href="#programme">
                  {ru ? 'Смотреть программу' : 'Explore the programme'}
                  <ArrowUpRight size={18} aria-hidden="true" />
                </a>
              </div>
              <aside
                className={`booking-panel ${styles.booking}`}
                aria-label={ru ? 'Участие в событии' : 'Attend this event'}
              >
                <p className={styles.eyebrow}>
                  {ru ? 'Ваше место на событии' : 'Your place at the event'}
                </p>
                <div className={styles.price}>
                  <CardPrice price={event.price} lang={lang} />
                </div>
                <p>
                  {preview
                    ? ru
                      ? 'Доступность показана для примера.'
                      : 'Availability is shown for illustration.'
                    : `${event.available} ${ru ? 'свободных мест из' : 'seats available out of'} ${event.capacity}`}
                </p>
                {preview ? (
                  <>
                    <Button disabled className="button button-accent">
                      {ru ? 'Запись в предпросмотре отключена' : 'Booking disabled in preview'}
                    </Button>
                    <Link className="button button-outline" href="/">
                      {ru ? 'Открыть рабочий каталог' : 'Open live catalogue'}
                    </Link>
                  </>
                ) : (
                  <Booking event={event} lang={lang} />
                )}
                <div className={`booking-info ${styles.bookingInfo}`}>
                  {ru
                    ? 'Одно место на участника. Коллег можно записать вместе. Для платных событий резерв действует 15 минут. Отмена доступна до начала; возврат — не менее чем за 24 часа.'
                    : 'One seat per attendee. Book colleagues together. Paid reservations last 15 minutes. Cancel before the event; refunds are available at least 24 hours in advance.'}
                </div>
              </aside>
            </div>
          </div>
        </section>
        <div className={`container ${styles.body}`}>
          <section className={styles.about} aria-labelledby="about-title">
            <p className={styles.eyebrow}>{ru ? 'О событии' : 'About this event'}</p>
            <h2 id="about-title">
              {ru ? 'Встретимся, чтобы разобраться.' : 'Meet. Explore. Understand.'}
            </h2>
            <p>{event.description[lang]}</p>
          </section>
          <div className={styles.contentGrid}>
            <section id="programme" className={styles.programme} aria-labelledby="programme-title">
              <div className={styles.sectionHeading}>
                <h2 id="programme-title">{ru ? 'Программа' : 'Programme'}</h2>
                <Clock3 size={21} aria-hidden="true" />
              </div>
              <p className={styles.zone}>
                {ru ? 'Время в часовом поясе мероприятия' : 'Times in the event’s time zone'} ·{' '}
                {event.timezone}
              </p>
              <ol className={styles.timeline}>
                {event.program.map((item, index) => {
                  const Icon = /кофе|coffee|обед|lunch|перерыв|break/i.test(item.title[lang])
                    ? Coffee
                    : event.topic === 'development'
                      ? Code2
                      : Mic2
                  return (
                    <li key={`${item.time}-${index}`} className={styles.timelineItem}>
                      <time>{item.time}</time>
                      <span className={styles.marker} data-tone={index % 4}>
                        <Icon size={20} aria-hidden="true" />
                      </span>
                      <div className={styles.session}>
                        <span className={styles.sessionNumber}>
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <h3>{item.title[lang]}</h3>
                      </div>
                    </li>
                  )
                })}
              </ol>
            </section>
            <div className={styles.sidebar}>
              <section className={styles.infoPanel} aria-labelledby="speakers-title">
                <h2 id="speakers-title">{ru ? 'Спикеры' : 'Speakers'}</h2>
                <div className={styles.speakerList}>
                  {event.speakers.map((speaker) => (
                    <div className={styles.speaker} key={speaker.name}>
                      <div className={styles.portrait}>
                        <SpeakerAvatar speaker={speaker} />
                      </div>
                      <div>
                        <h3>{speaker.name}</h3>
                        <p>{speaker.role[lang]}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
              <section className={styles.infoPanel} aria-labelledby="venue-title">
                <span className={styles.venueIcon}>
                  <MapPin size={23} aria-hidden="true" />
                </span>
                <p className={styles.eyebrow}>{ru ? 'Место встречи' : 'The venue'}</p>
                <h2 id="venue-title">{event.venue[lang]}</h2>
                <p>
                  {ru ? event.city : event.cityEn}, {event.address[lang]}
                </p>
                <a
                  className={styles.mapLink}
                  href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(`${event.city} ${event.address.ru}`)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {ru ? 'Открыть карту' : 'Open map'}
                  <ArrowUpRight size={17} aria-hidden="true" />
                </a>
              </section>
            </div>
          </div>
        </div>
      </main>
      <Footer lang={lang} />
    </>
  )
}
