import { test, expect, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { Select, ConfirmDialog } from './index'
import { DateInput } from './date-input'
test('select supports keyboard selection and native form data', async () => {
  const screen = await render(
    <form aria-label="filters">
      <Select
        label="Город"
        name="city"
        defaultValue=""
        options={[
          { value: '', label: 'Все города' },
          { value: 'Москва', label: 'Москва' },
        ]}
      />
    </form>,
  )
  await screen.getByRole('combobox', { name: 'Город' }).click()
  await screen.getByRole('option', { name: 'Москва' }).click()
  expect(screen.getByRole('combobox', { name: 'Город' }).element().textContent).toContain('Москва')
  expect(new FormData(document.querySelector('form')!).get('city')).toBe('Москва')
})
test('canceling a dialog leaves the action untouched and returns focus', async () => {
  const confirm = vi.fn()
  const screen = await render(
    <ConfirmDialog
      title="Отменить запись?"
      description="Для всех участников."
      confirmLabel="Да, отменить"
      cancelLabel="Сохранить запись"
      onConfirm={confirm}
    >
      Отменить запись
    </ConfirmDialog>,
  )
  const trigger = screen.getByRole('button', { name: 'Отменить запись', exact: true })
  await trigger.click()
  await screen.getByRole('button', { name: 'Сохранить запись' }).click()
  expect(confirm).not.toHaveBeenCalled()
  await expect.element(trigger).toHaveFocus()
  await trigger.click()
  await screen.getByRole('button', { name: 'Да, отменить' }).click()
  expect(confirm).toHaveBeenCalledTimes(1)
})
test('date calendar selects a date and clears the form value', async () => {
  const screen = await render(
    <form>
      <DateInput name="from" label="From" lang="en" defaultValue="2026-11-01" />
    </form>,
  )
  const trigger = screen.getByRole('button', { name: 'Calendar: From' })
  await trigger.click()
  await screen.getByRole('button', { name: '16 November 2026', exact: true }).click()
  expect(new FormData(document.querySelector('form')!).get('from')).toBe('2026-11-16')
  await trigger.click()
  await screen.getByRole('button', { name: 'Clear', exact: true }).click()
  expect(new FormData(document.querySelector('form')!).get('from')).toBe('')
})
