'use client'

import { useId, type ComponentProps, type ReactNode } from 'react'
import { Button as BaseButton } from '@base-ui/react/button'
import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox'
import { Select as BaseSelect } from '@base-ui/react/select'
import { Dialog } from '@base-ui/react/dialog'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from './cn'
import { Check, ChevronDown } from 'lucide-react'

const buttonVariants = cva('button', {
  variants: {
    variant: {
      dark: 'button-dark',
      outline: 'button-outline',
      accent: 'button-accent',
      text: 'text-link',
    },
    size: { default: '', small: 'button-small' },
  },
})
export function Button({
  className,
  variant,
  size,
  ...props
}: BaseButton.Props & VariantProps<typeof buttonVariants>) {
  return (
    <BaseButton
      className={cn(variant || size ? buttonVariants({ variant, size }) : undefined, className)}
      {...props}
    />
  )
}
export function Input(props: ComponentProps<'input'>) {
  return <input {...props} />
}
export function Disclosure({
  heading,
  children,
  ...props
}: ComponentProps<'details'> & { heading: ReactNode }) {
  return (
    <details {...props}>
      <summary>{heading}</summary>
      {children}
    </details>
  )
}
export function FieldError({ children, id }: { children?: ReactNode; id?: string }) {
  return children ? (
    <p id={id} className="field-error" role="alert">
      {children}
    </p>
  ) : null
}
export function Checkbox({ className, ...props }: BaseCheckbox.Root.Props) {
  return (
    <BaseCheckbox.Root className={cn('ds-checkbox', className)} {...props}>
      <BaseCheckbox.Indicator>
        <Check size={16} aria-hidden="true" />
      </BaseCheckbox.Indicator>
    </BaseCheckbox.Root>
  )
}
type Option = { value: string; label: string }
export function Select({
  options,
  label,
  className,
  ...props
}: Omit<BaseSelect.Root.Props<string, false>, 'items' | 'children'> & {
  options: Option[]
  label: string
  className?: string
}) {
  const id = useId()
  return (
    <BaseSelect.Root items={options} {...props}>
      <BaseSelect.Trigger id={id} className={cn('ds-select', className)} aria-label={label}>
        <BaseSelect.Value />
        <BaseSelect.Icon className="ds-select-arrow">
          <ChevronDown size={16} aria-hidden="true" />
        </BaseSelect.Icon>
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner sideOffset={6} className="ds-select-positioner">
          <BaseSelect.Popup className="ds-select-popup">
            <BaseSelect.List>
              {options.map((option) => (
                <BaseSelect.Item
                  key={option.value}
                  value={option.value}
                  className="ds-select-option"
                >
                  <BaseSelect.ItemText>{option.label}</BaseSelect.ItemText>
                  <BaseSelect.ItemIndicator>
                    <Check size={16} aria-hidden="true" />
                  </BaseSelect.ItemIndicator>
                </BaseSelect.Item>
              ))}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  )
}
export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
  children,
  disabled = false,
}: {
  title: string
  description: string
  confirmLabel: string
  cancelLabel: string
  onConfirm: () => void
  children: ReactNode
  disabled?: boolean
}) {
  return (
    <Dialog.Root>
      <Dialog.Trigger disabled={disabled} render={<Button className="button button-outline" />}>
        {children}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="ds-dialog-backdrop" />
        <Dialog.Popup className="ds-dialog-popup">
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Description>{description}</Dialog.Description>
          <div className="ds-dialog-actions">
            <Dialog.Close render={<Button variant="outline" />}>{cancelLabel}</Dialog.Close>
            <Dialog.Close render={<Button variant="dark" />} onClick={onConfirm}>
              {confirmLabel}
            </Dialog.Close>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
