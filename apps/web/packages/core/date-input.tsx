'use client'
import { useState, useId, useRef, type KeyboardEvent } from 'react'
import { Popover } from '@base-ui/react/popover'
import { Button, Input } from './controls'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'

export function DateInput({
  name,
  defaultValue = '',
  label,
  lang,
  onValueChange,
}: {
  name: string
  defaultValue?: string
  label: string
  lang: 'ru' | 'en'
  onValueChange?: (value: string) => void
}) {
  const [value, setValue] = useState(defaultValue)
  const [open, setOpen] = useState(false)
  const [month, setMonth] = useState({ year: 2000, month: 0 })
  const grid = useRef<HTMLDivElement>(null)
  const id = useId()
  const locale = lang === 'ru' ? 'ru-RU' : 'en-GB'
  const first = new Date(Date.UTC(month.year, month.month, 1))
  const offset = (first.getUTCDay() + 6) % 7
  const days = new Date(Date.UTC(month.year, month.month + 1, 0)).getUTCDate()
  function shift(delta: number) {
    const date = new Date(Date.UTC(month.year, month.month + delta, 1))
    setMonth({ year: date.getUTCFullYear(), month: date.getUTCMonth() })
  }
  function moveFocus(e: KeyboardEvent<HTMLButtonElement>) {
    const delta = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key]
    if (delta && grid.current) {
      const buttons = Array.from(grid.current.querySelectorAll('button'))
      const index = buttons.indexOf(e.currentTarget)
      const target = buttons[index + delta]
      if (target) {
        e.preventDefault()
        target.focus()
      }
    }
  }
  return (
    <div className="ds-date">
      <label htmlFor={id}>{label}</label>
      <div className="ds-date-input">
        <Input
          id={id}
          name={name}
          value={value}
          onChange={(e) => {
            const next = e.target.value
            setValue(next)
            if (!next || /^\d{4}-\d{2}-\d{2}$/.test(next)) onValueChange?.(next)
          }}
          type="text"
          inputMode="numeric"
          placeholder="YYYY-MM-DD"
          pattern="\d{4}-\d{2}-\d{2}"
          aria-label={label}
        />
        <Popover.Root
          open={open}
          onOpenChange={(next) => {
            if (next) {
              const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
                ? new Date(`${value}T12:00:00Z`)
                : new Date()
              if (Number.isFinite(date.getTime()))
                setMonth({ year: date.getUTCFullYear(), month: date.getUTCMonth() })
            }
            setOpen(next)
          }}
        >
          <Popover.Trigger
            render={<Button className="ds-calendar-trigger" />}
            aria-label={`${lang === 'ru' ? 'Календарь' : 'Calendar'}: ${label}`}
          >
            <CalendarDays size={24} aria-hidden="true" />
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner sideOffset={6} className="ds-select-positioner">
              <Popover.Popup className="ds-calendar">
                <div className="ds-calendar-heading">
                  <Button
                    aria-label={lang === 'ru' ? 'Предыдущий месяц' : 'Previous month'}
                    onClick={() => shift(-1)}
                  >
                    <ChevronLeft size={16} aria-hidden="true" />
                  </Button>
                  <Popover.Title>
                    {new Intl.DateTimeFormat(locale, {
                      month: 'long',
                      year: 'numeric',
                      timeZone: 'UTC',
                    }).format(first)}
                  </Popover.Title>
                  <Button
                    aria-label={lang === 'ru' ? 'Следующий месяц' : 'Next month'}
                    onClick={() => shift(1)}
                  >
                    <ChevronRight size={16} aria-hidden="true" />
                  </Button>
                </div>
                <div className="ds-calendar-grid" ref={grid} role="group" aria-label={label}>
                  {Array.from({ length: offset }, (_, i) => (
                    <span key={`empty-${i}`} />
                  ))}
                  {Array.from({ length: days }, (_, i) => {
                    const day = `${month.year}-${String(month.month + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`
                    return (
                      <Button
                        key={day}
                        className="ds-calendar-day"
                        onKeyDown={moveFocus}
                        aria-label={new Intl.DateTimeFormat(locale, {
                          dateStyle: 'long',
                          timeZone: 'UTC',
                        }).format(new Date(`${day}T12:00:00Z`))}
                        aria-pressed={value === day}
                        onClick={() => {
                          setValue(day)
                          onValueChange?.(day)
                          setOpen(false)
                        }}
                      >
                        {i + 1}
                      </Button>
                    )
                  })}
                </div>
                <Button
                  className="text-link"
                  onClick={() => {
                    setValue('')
                    onValueChange?.('')
                    setOpen(false)
                  }}
                >
                  {lang === 'ru' ? 'Очистить' : 'Clear'}
                </Button>
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      </div>
    </div>
  )
}
