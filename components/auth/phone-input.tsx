'use client'

import * as React from 'react'
import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AlertCircle, CheckCircle2, Phone } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  PHONE_COUNTRY_CODES,
  PHONE_NSN_DIGITS,
  splitPhone,
  type PhoneCountry,
} from '@/lib/phone-utils'

interface PhoneInputProps {
  id?: string
  name?: string
  defaultValue?: string
  value?: string
  onChange?: (value: string) => void
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void
  required?: boolean
  label?: string
  className?: string
  placeholder?: string
}

/** Mobile country is inferred from the national digits: Saudi starts with 5, Egyptian with 1. */
function countryForDigits(digits: string): PhoneCountry {
  return digits.startsWith('5') ? 'SA' : 'EG'
}

function nationalFromExternal(value: string | undefined): string {
  // Accepts '+201234567890' / '+966512345678' / local legacy values.
  return splitPhone(value || '').national
}

export function PhoneInput({
  id = 'phone',
  name = 'phone',
  defaultValue = '',
  value: controlledValue,
  onChange,
  onBlur,
  required = false,
  label = 'رقم الهاتف',
  className,
  placeholder,
}: PhoneInputProps) {
  // Handle both controlled and uncontrolled
  const initialValue = controlledValue !== undefined ? controlledValue : defaultValue
  const cleanInitialValue = nationalFromExternal(initialValue)

  const [internalValue, setInternalValue] = useState(cleanInitialValue)
  const [error, setError] = useState<string | null>(null)
  const [isFocused, setIsFocused] = useState(false)

  const displayValue =
    controlledValue !== undefined ? nationalFromExternal(controlledValue) : internalValue

  const country = countryForDigits(displayValue)
  const countryCode = PHONE_COUNTRY_CODES[country]
  const requiredDigits = PHONE_NSN_DIGITS[country]
  const resolvedPlaceholder = placeholder ?? (country === 'SA' ? '5xxxxxxxx' : '1xxxxxxxxx')

  const validate = (val: string) => {
    const digits = val.replace(/\D/g, '')
    const expected = PHONE_NSN_DIGITS[countryForDigits(digits)]
    if (digits.length === 0 && !required) {
      setError(null)
    } else if (digits.length < expected) {
      setError('الرقم قصير جداً')
    } else if (digits.length > expected) {
      setError('الرقم طويل جداً')
    } else {
      setError(null)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Only allow digits
    let newValue = e.target.value.replace(/\D/g, '')

    // Normalise pasted international forms to national digits
    if (newValue.startsWith('00')) newValue = newValue.slice(2)
    if (newValue.startsWith('966') && newValue.length > 9) {
      newValue = newValue.slice(3)
    } else if (newValue.startsWith('20') && newValue.length > 10) {
      newValue = newValue.slice(2)
    }

    // Auto-strip leading 0 if they type it (010 -> 10, 051 -> 51)
    if (newValue.startsWith('0')) {
      newValue = newValue.slice(1)
    }

    const maxDigits = PHONE_NSN_DIGITS[countryForDigits(newValue)]
    newValue = newValue.slice(0, maxDigits)

    if (controlledValue === undefined) {
      setInternalValue(newValue)
    }

    validate(newValue)

    if (onChange) {
      // Pass back the raw national digits (the server adds +20 / +966)
      onChange(newValue)
    }
  }

  const isComplete = displayValue.length === requiredDigits && !error

  return (
    <div className={cn('space-y-1.5', className)}>
      {label && <Label htmlFor={id}>{label}</Label>}

      <div className="relative group">
        <div
          className={cn(
            'absolute left-0 top-0 bottom-0 flex items-center pl-3 pr-2 border-r bg-muted/50 rounded-l-md text-muted-foreground font-medium transition-colors tabular-nums',
            isFocused && 'border-primary/50 text-foreground',
          )}
        >
          {countryCode}
        </div>

        <Input
          id={id}
          name={name}
          type="tel"
          value={displayValue}
          onChange={handleChange}
          onFocus={() => setIsFocused(true)}
          onBlur={(e) => {
            setIsFocused(false)
            validate(displayValue)
            onBlur?.(e)
          }}
          required={required}
          className={cn(
            'pl-16 text-left font-mono tracking-wider',
            error && 'border-destructive focus-visible:ring-destructive/20',
          )}
          placeholder={resolvedPlaceholder}
          dir="ltr"
        />

        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
          {isComplete ? (
            <CheckCircle2 className="w-4 h-4 text-success animate-in zoom-in duration-300" />
          ) : (
            <Phone
              className={cn(
                'w-4 h-4 transition-colors',
                isFocused ? 'text-primary' : 'text-muted-foreground',
              )}
            />
          )}
        </div>
      </div>

      <div className="flex flex-col gap-1">
        {error ? (
          <p className="text-[10px] sm:text-xs text-destructive flex items-center gap-1 animate-in fade-in slide-in-from-top-1">
            <AlertCircle className="w-3 h-3" />
            {error}
          </p>
        ) : (
          <p className="text-[10px] sm:text-xs text-muted-foreground flex items-center gap-1 italic opacity-80">
            <CheckCircle2 className="w-3 h-3 opacity-50" />
            يرجى التأكد من صحة الرقم
          </p>
        )}
      </div>
    </div>
  )
}
