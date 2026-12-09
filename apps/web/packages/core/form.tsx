'use client'
import { createFormHook, createFormHookContexts } from '@tanstack/react-form'
import { Input, FieldError, Button } from './controls'
import type { ComponentProps } from 'react'

const { fieldContext, formContext, useFieldContext, useFormContext } = createFormHookContexts()
function TextField({
  label,
  ...props
}: Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'onBlur'> & { label: string }) {
  const field = useFieldContext<string>()
  const errors = field.state.meta.isTouched ? field.state.meta.errors : []
  const errorId = `${field.name}-error`
  return (
    <label>
      {label}
      <Input
        {...props}
        name={props.name ?? field.name}
        value={field.state.value}
        onBlur={field.handleBlur}
        onChange={(e) => field.handleChange(e.target.value)}
        aria-invalid={errors.length > 0 || undefined}
        aria-describedby={errors.length ? errorId : undefined}
      />
      <FieldError id={errorId}>
        {errors.map((error) => (typeof error === 'string' ? error : error?.message)).join('. ')}
      </FieldError>
    </label>
  )
}
function SubmitButton({ children, ...props }: ComponentProps<typeof Button>) {
  const form = useFormContext()
  return (
    <form.Subscribe selector={(state) => state.isSubmitting}>
      {(busy) => (
        <Button type="submit" disabled={busy} {...props}>
          {children}
        </Button>
      )}
    </form.Subscribe>
  )
}
export const { useAppForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { TextField },
  formComponents: { SubmitButton },
})
