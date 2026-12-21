'use client'

// PROTOTYPE — throwaway (branch: prototype/try-flow, issue #40).
// Simulated phone contact sheet (stand-in for Chrome Android's native picker).

import { useEffect, useState } from 'react'
import type { PickedContact } from '@/lib/contacts'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

export const SIMULATED_CONTACTS: PickedContact[] = [
  { name: 'أحمد محمد عبد الرحمن', phone: '01012345678' },
  { name: 'سارة علي حسن', phone: '01098765432' },
  { name: 'يوسف حسن إبراهيم', phone: '01198765432' },
  { name: 'منى إبراهيم', phone: '01234567890' },
  { name: 'خالد محمود', phone: '01555512345' },
  { name: 'عمر عبد الرحمن', phone: '+20 111 234 5678' },
  { name: 'عبدالعزيز الشمري', phone: '+966 55 123 4567' },
  { name: 'نورة القحطاني', phone: '0559876543' },
  { name: 'فاطمة الزهراء', phone: '01012345678' }, // duplicate number
  { name: 'أستاذ محمود', phone: '' }, // saved without a number
  { name: '', phone: '01011112222' }, // saved without a name
]

export function ContactsSimulationSheet(props: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (picked: PickedContact[]) => void
}) {
  const [selected, setSelected] = useState<boolean[]>(() => SIMULATED_CONTACTS.map(() => true))

  useEffect(() => {
    if (props.open) setSelected(SIMULATED_CONTACTS.map(() => true))
  }, [props.open])

  const chosenCount = selected.filter(Boolean).length
  const allSelected = chosenCount === SIMULATED_CONTACTS.length

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-w-md p-0 gap-0">
        <DialogHeader className="px-5 pt-5 pb-3 border-b">
          <DialogTitle className="text-lg font-extrabold">جهات الاتصال</DialogTitle>
          <DialogDescription className="text-xs leading-5">
            نموذج تجريبي: دي جهات اتصال افتراضية عشان تجرب من غير موبايل. على Android
            Chrome الزر بيفتح قائمة جهات الاتصال الحقيقية.
          </DialogDescription>
        </DialogHeader>

        <div className="px-5 py-2 flex items-center justify-between border-b bg-muted/30">
          <span className="text-xs text-muted-foreground">اختار الطلاب</span>
          <button
            type="button"
            className="rounded-sm text-xs font-bold text-primary focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            onClick={() => setSelected(SIMULATED_CONTACTS.map(() => !allSelected))}
          >
            {allSelected ? 'إلغاء الكل' : 'تحديد الكل'}
          </button>
        </div>

        <ul className="max-h-80 overflow-auto divide-y">
          {SIMULATED_CONTACTS.map((c, i) => (
            <li key={`${c.name}-${c.phone}-${i}`}>
              <label className="flex items-center gap-3 px-5 py-3 cursor-pointer hover:bg-muted/40">
                <Checkbox
                  checked={selected[i]}
                  onCheckedChange={() =>
                    setSelected((prev) => prev.map((v, idx) => (idx === i ? !v : v)))
                  }
                  aria-label={c.name || c.phone || 'جهة اتصال'}
                />
                <span className="w-9 h-9 rounded-full bg-muted text-muted-foreground font-bold text-sm flex items-center justify-center shrink-0">
                  {(c.name || '؟').charAt(0)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold text-sm truncate">
                    {c.name || 'بدون اسم'}
                  </span>
                  {c.phone ? (
                    <span dir="ltr" className="block text-xs text-muted-foreground w-fit tabular-nums">
                      {c.phone}
                    </span>
                  ) : (
                    <span className="block text-xs text-muted-foreground">بدون رقم</span>
                  )}
                </span>
              </label>
            </li>
          ))}
        </ul>

        <DialogFooter className="px-5 py-4 border-t gap-2 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => props.onOpenChange(false)}
            className="min-h-[44px]"
          >
            إلغاء
          </Button>
          <Button
            type="button"
            data-testid="sim-confirm"
            onClick={() => {
              props.onOpenChange(false)
              props.onConfirm(SIMULATED_CONTACTS.filter((_, i) => selected[i]))
            }}
            disabled={chosenCount === 0}
            className="min-h-[44px] font-bold"
          >
            استورد المختارين ({chosenCount})
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
