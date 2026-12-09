import { type Event, type Locale, formatLabels, topicLabels, money } from '@/lib/events'
import styles from './card-elements.module.css'

export function CardTags({ event, lang }: { event: Event; lang: Locale }) {
  return (
    <span className={styles.tags}>
      <span>{formatLabels[event.format][lang]}</span>
      <span>{topicLabels[event.topic][lang]}</span>
    </span>
  )
}

export function CardPrice({ price, lang }: { price: number; lang: Locale }) {
  if (price === 0)
    return (
      <strong className={`${styles.price} ${styles.free}`}>
        {lang === 'ru' ? 'Бесплатно' : 'Free'}
      </strong>
    )
  return (
    <strong className={styles.price} aria-label={money(price, lang)}>
      <span>
        {new Intl.NumberFormat(lang === 'ru' ? 'ru-RU' : 'en-GB', {
          minimumFractionDigits: price % 100 ? 2 : 0,
          maximumFractionDigits: 2,
        }).format(price / 100)}
      </span>
      <span className={styles.ruble} aria-hidden="true">
        ₽
      </span>
    </strong>
  )
}
