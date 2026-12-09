import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Button, Select, Checkbox, ConfirmDialog, Input } from './index'
import { DateInput } from './date-input'
const meta = {
  title: 'EventHub/Button',
  component: Button,
  args: { children: 'Найти событие', variant: 'dark' },
} satisfies Meta<typeof Button>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
export const Disabled: Story = { args: { disabled: true } }
export const Variants: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
      <Button variant="dark">Найти</Button>
      <Button variant="accent">Записаться</Button>
      <Button variant="outline">Отмена</Button>
    </div>
  ),
}
export const Fields: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 16, maxWidth: 360 }}>
      <label htmlFor="story-name">
        Имя
        <Input id="story-name" placeholder="Ваше имя" />
      </label>
      <Select
        label="Город"
        options={[
          { value: '', label: 'Все города' },
          { value: 'Москва', label: 'Москва' },
          { value: 'Санкт-Петербург', label: 'Санкт-Петербург' },
        ]}
        defaultValue=""
      />
      <label htmlFor="story-available" style={{ display: 'flex', gap: 12 }}>
        <Checkbox id="story-available" />
        Только свободные места
      </label>
    </div>
  ),
}
export const Confirmation: Story = {
  render: () => (
    <ConfirmDialog
      title="Отменить запись?"
      description="Запись будет отменена для всех участников заказа."
      confirmLabel="Да, отменить"
      cancelLabel="Сохранить запись"
      onConfirm={() => {}}
    >
      Отменить запись
    </ConfirmDialog>
  ),
}
export const Dates: Story = {
  render: () => <DateInput name="from" label="С даты" lang="ru" defaultValue="2026-11-16" />,
}
