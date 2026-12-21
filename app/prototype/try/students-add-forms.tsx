'use client'

// PROTOTYPE — throwaway (branch: prototype/try-flow, issue #40).
// Students fallback entry forms: single add + paste-a-list.

import { useMemo, useState } from 'react'
import { ChevronDown, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { DemoStudent } from './demo-state'
import { parsePaste, type ParsedRow } from './importing'

export function SingleAddCard(props: {
  onAdd: (name: string, phone: string) => { error?: string }
}) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleAdd = () => {
    setError(null)
    const res = props.onAdd(name, phone)
    if (res.error) {
      setError(res.error)
      return
    }
    setName('')
    setPhone('')
  }

  return (
    <Card>
      <CardContent className="p-5 space-y-3">
        <p className="font-bold text-sm">أو ضيف طالب واحد</p>
        <div className="flex flex-col sm:flex-row gap-2">
          <Input
            data-testid="single-name"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setError(null)
            }}
            placeholder="اسم الطالب"
            className="min-h-[44px] flex-1"
          />
          <Input
            data-testid="single-phone"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value)
              setError(null)
            }}
            placeholder="الموبايل (اختياري)"
            inputMode="tel"
            dir="ltr"
            className="min-h-[44px] flex-1 sm:max-w-[190px]"
          />
          <Button
            type="button"
            variant="outline"
            data-testid="single-add"
            onClick={handleAdd}
            className="min-h-[44px] font-bold"
          >
            <Plus className="w-4 h-4" />
            ضيف
          </Button>
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </CardContent>
    </Card>
  )
}

export function PasteFallbackCard(props: {
  existing: DemoStudent[]
  open: boolean
  onToggle: () => void
  onSave: (validRows: ParsedRow[]) => void
}) {
  const [raw, setRaw] = useState('')
  const preview = useMemo(() => parsePaste(raw, props.existing), [raw, props.existing])
  const validRows = preview.rows.filter((r) => r.ok)
  const badRows = preview.rows.filter((r) => !r.ok)

  return (
    <Card>
      <CardContent className="p-0">
        <button
          type="button"
          data-testid="paste-toggle"
          onClick={props.onToggle}
          className="flex w-full items-center justify-between gap-3 px-5 py-4 text-start rounded-t-lg focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <span className="space-y-0.5">
            <span className="block font-bold text-sm text-balance">عندك قائمة أسماء جاهزة؟</span>
            <span className="block text-xs text-muted-foreground">
              الصقها هنا — اسم في كل سطر، أو اسم وبعده رقم الموبايل.
            </span>
          </span>
          <ChevronDown
            className={cn(
              'w-5 h-5 shrink-0 text-muted-foreground transition-transform',
              props.open && 'rotate-180',
            )}
          />
        </button>

        {props.open ? (
          <div className="px-5 pb-5 space-y-4 border-t pt-4">
            <div className="space-y-2">
              <Label htmlFor="proto_paste" className="font-bold">
                الصق قائمة الطلاب
              </Label>
              <Textarea
                id="proto_paste"
                data-testid="paste-textarea"
                value={raw}
                onChange={(e) => setRaw(e.target.value)}
                rows={6}
                dir="auto"
                placeholder={'أحمد محمد\nسارة علي، 01012345678\nيوسف حسن\t01198765432'}
                className="min-h-[140px] text-base leading-8"
              />
              <p className="text-xs text-muted-foreground leading-5">
                الموبايل اختياري. الأرقام المصرية والسعودية بتتحوّل تلقائياً لـ +20 / +966، والسطور الفاضية أو الغلط بتتخطى.
              </p>
            </div>

            {raw.trim() !== '' ? (
              <div className="space-y-3 rounded-lg bg-muted/40 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold">
                    {validRows.length > 0
                      ? `هيضاف ${validRows.length} طالب`
                      : 'مفيش طلاب جاهزين للإضافة'}
                  </p>
                  {preview.skippedBlank > 0 ? (
                    <span className="text-xs text-muted-foreground">
                      {preview.skippedBlank} سطر فاضي
                    </span>
                  ) : null}
                </div>

                {validRows.length > 0 ? (
                  <ul className="divide-y divide-border/60 max-h-56 overflow-auto">
                    {validRows.map((r) => (
                      <li
                        key={`${r.line}-${r.name}`}
                        className="flex items-center justify-between gap-2 px-1 py-2 text-sm"
                      >
                        <span className="font-bold truncate">{r.name}</span>
                        <span dir="ltr" className="text-xs shrink-0 text-muted-foreground tabular-nums">
                          {r.phone ?? 'بدون رقم'}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {badRows.length > 0 ? (
                  <ul className="space-y-1.5">
                    {badRows.map((r) => (
                      <li
                        key={`bad-${r.line}`}
                        className="flex items-start gap-2 text-xs text-amber-800 bg-amber-50 rounded-lg px-2.5 py-1.5"
                      >
                        <span className="font-bold shrink-0">سطر {r.line}:</span>
                        <span className="truncate">{r.raw}</span>
                        <span className="ms-auto shrink-0 font-bold">{r.reason}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}

            <Button
              type="button"
              data-testid="save-paste"
              onClick={() => props.onSave(validRows)}
              disabled={validRows.length === 0}
              className="w-full min-h-[44px] font-bold"
            >
              <Plus className="w-4 h-4" />
              {validRows.length > 0 ? `احفظ ${validRows.length} طالب وروح لحلقتك` : 'احفظ الطلاب'}
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
