'use client'
import { useId, useState } from 'react'
import { useQueryStates, parseAsString, debounce } from 'nuqs'
import { Search, SlidersHorizontal } from 'lucide-react'
import { Button, Input, Select, Checkbox, DateInput } from '@repo/core'
import type { Event, Filters, Locale } from '@/lib/events'
import styles from './catalog-filters.module.css'

export function CatalogFilters({
  events,
  filters,
  lang,
}: {
  events: Event[]
  filters: Filters
  lang: Locale
}) {
  const ru = lang === 'ru'
  const panelId = useId()
  const [values, setFilters] = useQueryStates(
    {
      q: parseAsString,
      city: parseAsString,
      from: parseAsString,
      to: parseAsString,
      available: parseAsString,
      sort: parseAsString,
    },
    { shallow: false, history: 'replace', scroll: false },
  )
  const active = !!(
    values.city ||
    values.from ||
    values.to ||
    values.available ||
    values.sort === 'price'
  )
  const [open, setOpen] = useState(active)
  function applyFilters(...args: Parameters<typeof setFilters>) {
    // The catalogue is already in view. Drop its navigation anchor before the
    // server query refresh so Next does not append it again to the new URL.
    if (window.location.hash) {
      window.history.replaceState(
        window.history.state,
        '',
        window.location.pathname + window.location.search,
      )
    }
    return setFilters(...args)
  }
  const update = (key: 'city' | 'from' | 'to' | 'available' | 'sort', value: string) =>
    void applyFilters({ [key]: value || null })
  return (
    <form
      className={`filter-form ${styles.form}`}
      role="search"
      aria-label={ru ? 'Поиск мероприятий' : 'Search events'}
      onSubmit={(e) => {
        e.preventDefault()
        void applyFilters({ q: values.q || null }, { limitUrlUpdates: debounce(0) })
      }}
    >
      <div className={`search-field ${styles.search}`}>
        <Search size={23} aria-hidden="true" />
        <label className="sr-only" htmlFor={panelId + '-search'}>
          {ru ? 'Поиск мероприятий' : 'Search events'}
        </label>
        <Input
          id={panelId + '-search'}
          name="q"
          value={values.q || ''}
          placeholder={ru ? 'Название или тема события' : 'An event or topic'}
          onChange={(e) =>
            void applyFilters({ q: e.target.value || null }, { limitUrlUpdates: debounce(350) })
          }
        />
      </div>
      <Button
        className={styles.toggle}
        type="button"
        aria-label={ru ? 'Фильтры' : 'Filters'}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
      >
        <SlidersHorizontal size={23} aria-hidden="true" />
        {active && <span className={styles.dot} aria-hidden="true" />}
      </Button>
      <div id={panelId} className={styles.panel} hidden={!open}>
        <div className={styles.field}>
          <span>{ru ? 'Город' : 'City'}</span>
          <Select
            name="city"
            label={ru ? 'Город' : 'City'}
            value={values.city || ''}
            onValueChange={(value) => update('city', value || '')}
            options={[
              { value: '', label: ru ? 'Все города' : 'All cities' },
              ...Array.from(new Set(events.map((e) => e.city)))
                .sort()
                .map((city) => ({
                  value: city,
                  label: ru ? city : events.find((e) => e.city === city)?.cityEn || city,
                })),
            ]}
          />
        </div>
        <DateInput
          key={'from-' + (filters.from || '')}
          name="from"
          defaultValue={filters.from}
          lang={lang}
          label={ru ? 'С даты' : 'From'}
          onValueChange={(value) => update('from', value)}
        />
        <DateInput
          key={'to-' + (filters.to || '')}
          name="to"
          defaultValue={filters.to}
          lang={lang}
          label={ru ? 'До даты' : 'Until'}
          onValueChange={(value) => update('to', value)}
        />
        <div className={styles.field}>
          <span>{ru ? 'Сортировка' : 'Sort by'}</span>
          <Select
            name="sort"
            label={ru ? 'Сортировка' : 'Sort by'}
            value={values.sort || 'date'}
            onValueChange={(value) => update('sort', value === 'date' ? '' : value || '')}
            options={[
              { value: 'date', label: ru ? 'По дате' : 'Date' },
              { value: 'price', label: ru ? 'По цене' : 'Price' },
            ]}
          />
        </div>
        <label className={styles.available}>
          <Checkbox
            name="available"
            value="1"
            checked={values.available === '1'}
            onCheckedChange={(checked) => update('available', checked ? '1' : '')}
          />
          {ru ? 'Только со свободными местами' : 'Seats available only'}
        </label>
        <Button
          type="button"
          className={styles.reset}
          onClick={() =>
            void applyFilters({
              q: null,
              city: null,
              from: null,
              to: null,
              available: null,
              sort: null,
            })
          }
        >
          {ru ? 'Сбросить' : 'Reset'}
        </Button>
      </div>
    </form>
  )
}
