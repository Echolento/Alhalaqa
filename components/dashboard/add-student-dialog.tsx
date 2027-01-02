'use client'

import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Plus, Contact, ClipboardPaste } from 'lucide-react'
import { addStudent, addMultipleStudents } from '@/lib/student-actions'
import { parsePaste } from '@/lib/try/importing'
import { useToast } from '@/hooks/use-toast'
import { PhoneInput } from '@/components/auth/phone-input'
import { Checkbox } from '@/components/ui/checkbox'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import {
  isContactPickerAvailable,
  pickContacts,
  findDuplicates,
  ContactPickerError,
} from '@/lib/contacts'
import { useRouter } from 'next/navigation'
import { REMIND_COPY } from '@/lib/remind-copy'
import type { StudentView } from '@/lib/types'

// A pasted roster is handled in one batch; beyond this a paste is almost
// always a spreadsheet export mistake (or a paste that will choke mobile).
const MAX_PASTE_LINES = 500

const CONTACTS_COPY = {
  // The API exists but the host refuses to open the native picker. That host
  // can never succeed: the picker IS Chrome's Android UI. Samsung Internet
  // (default on Samsung phones) is the common case — it exposes
  // `navigator.contacts` and then throws, and removes the API entirely in 22+.
  blocked:
    'هذا المتصفح لا يستطيع فتح جهات الاتصال. ثبّت «الحلقة» من Chrome مرة واحدة، وبعدها يعمل الزر من أيقونة التطبيق.',
  noPicker:
    'استيراد جهات الاتصال يعمل داخل تطبيق «الحلقة» المثبّت من Chrome.',
  failed: 'تعذر الوصول إلى جهات الاتصال',
  install: 'ثبّت الحلقة من Chrome',
} as const

function isAndroidHost(): boolean {
  if (typeof navigator === 'undefined') return false
  return /Android/i.test(navigator.userAgent)
}

/**
 * Hands the /install page to the Chrome app. A link to the same origin would
 * stay inside the current container (that is the whole problem), so the intent
 * URL is the only thing that actually crosses over. Returns null where there is
 * no Chrome app to hand off to.
 */
function installInChromeUrl(): string | null {
  if (typeof window === 'undefined') return null
  if (!isAndroidHost()) return null
  const { host } = window.location
  return `intent://${host}/install#Intent;scheme=https;package=com.android.chrome;end`
}

interface AddStudentDialogProps {
  students: StudentView[]
}

export function AddStudentDialog({ students }: AddStudentDialogProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [phoneValue, setPhoneValue] = useState('')
  const [importMode, setImportMode] = useState(false)
  const [pasteMode, setPasteMode] = useState(false)
  const [pasteRaw, setPasteRaw] = useState('')
  const pasteParsed = useMemo(() => {
    const lines = pasteRaw.split(/\r?\n/)
    const overCap = Math.max(0, lines.length - MAX_PASTE_LINES)
    return {
      preview: parsePaste(
        overCap > 0 ? lines.slice(0, MAX_PASTE_LINES).join('\n') : pasteRaw,
        students,
      ),
      overCap: pasteRaw.trim() ? overCap : 0,
    }
  }, [pasteRaw, students])
  const pastePreview = pasteParsed.preview
  const pasteOverCap = pasteParsed.overCap
  const pasteValidRows = pastePreview.rows.filter((r) => r.ok)
  const pasteBadRows = pastePreview.rows.filter((r) => !r.ok)
  const [importItems, setImportItems] = useState<{
    id: string
    name: string
    phone: string
    checked: boolean
    isDuplicate: boolean
    nameMissing: boolean
  }[]>([])
  const [importLoading, setImportLoading] = useState(false)
  const [pickerBlocked, setPickerBlocked] = useState(false)
  // Computed after mount: the server render has no navigator, and branching on
  // it during render would make the markup disagree with the client.
  const [noPickerHost, setNoPickerHost] = useState(false)
  const contactPickerAvailable = typeof navigator !== 'undefined' && isContactPickerAvailable()
  const chromeInstallUrl = pickerBlocked || noPickerHost ? installInChromeUrl() : null
  const { toast } = useToast()
  const router = useRouter()

  useEffect(() => {
    // Android without the API (Samsung Internet 22+, in-app browsers) would
    // otherwise render no import affordance at all, with no explanation.
    setNoPickerHost(isAndroidHost() && !isContactPickerAvailable())
  }, [])

  const handleDialogOpen = (o: boolean) => {
    setOpen(o)
    if (o) {
      setPhoneValue('')
      setImportMode(false)
      setImportItems([])
      setPickerBlocked(false)
      setPasteMode(false)
      setPasteRaw('')
    }
  }

  const handleAddStudent = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    const form = e.currentTarget
    const formData = new FormData(form)
    const name = formData.get('name') as string
    const phone = phoneValue || undefined
    // Billing (price/frequency/first-bill date) is NOT collected here — the
    // server applies the teacher defaults; edits live in the student profile.
    const result = await addStudent(name, { phone })
    if (result.success) {
      toast({ title: 'تمت الإضافة', description: `تم إضافة ${name}` })
      setOpen(false)
      setPhoneValue('')
      router.refresh()
    } else {
      toast({ variant: 'destructive', title: 'خطأ', description: result.error })
    }
    setLoading(false)
  }

  const handlePickContacts = async () => {
    try {
      const contacts = await pickContacts()
      if (!contacts.length) return
      setPickerBlocked(false)
      const duplicates = findDuplicates(
        contacts,
        students.map((s) => ({ name: s.name ?? null, phone: s.phone ?? null })),
      )
      const items = contacts.map((c, i) => ({
        id: `import-${Date.now()}-${i}`,
        name: c.name,
        phone: c.phone,
        checked: true,
        isDuplicate: duplicates[i],
        nameMissing: !c.name,
      }))
      setImportItems(items)
      setImportMode(true)
    } catch (err) {
      // Never swallow the reason: the toast can only be as specific as the
      // error we keep, and the console is the only trace a teacher's device
      // leaves. A blocked picker is a host limitation, not a bug in the data.
      console.warn('[contacts] picker failed', err)
      const blocked = err instanceof ContactPickerError && err.reason === 'blocked'
      setPickerBlocked(blocked)
      toast({
        variant: 'destructive',
        title: 'خطأ',
        description: blocked ? CONTACTS_COPY.blocked : CONTACTS_COPY.failed,
      })
    }
  }

  const handlePasteSubmit = async () => {
    const selected = pastePreview.rows.filter((r) => r.ok)
    if (!selected.length) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'مفيش طلاب صالحين للإضافة' })
      return
    }
    setImportLoading(true)
    const result = await addMultipleStudents(
      selected.map((r) => ({ name: r.name, phone: r.phone ?? undefined })),
    )
    if (result.success) {
      toast({ title: 'تمت الإضافة', description: `تم إضافة ${selected.length} طالب` })
      setOpen(false)
      setPasteMode(false)
      setPasteRaw('')
      router.refresh()
    } else {
      toast({ variant: 'destructive', title: 'خطأ', description: result.error })
    }
    setImportLoading(false)
  }

  const handleImportSubmit = async () => {
    const selected = importItems.filter((i) => i.checked && !i.nameMissing)
    if (!selected.length) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'لم يتم اختيار أي طالب صالح' })
      return
    }
    setImportLoading(true)
    const result = await addMultipleStudents(
      selected.map((i) => ({ name: i.name, phone: i.phone || undefined }))
    )
    if (result.success) {
      toast({ title: 'تمت الإضافة', description: `تم إضافة ${selected.length} طالب` })
      setOpen(false)
      setImportMode(false)
      setImportItems([])
      router.refresh()
    } else {
      toast({ variant: 'destructive', title: 'خطأ', description: result.error })
    }
    setImportLoading(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleDialogOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 min-h-[44px]">
          <Plus className="w-4 h-4" />
          إضافة طالب
        </Button>
      </DialogTrigger>
      <DialogContent className={importMode || pasteMode ? 'max-w-lg' : ''} onOpenAutoFocus={(e) => e.preventDefault()}>
        {importMode ? (
          <>
            <DialogHeader>
              <DialogTitle>استيراد من جهات الاتصال</DialogTitle>
              <DialogDescription>
                تم اختيار {importItems.length} جهة اتصال. راجع وأزل ما لا ترغب فيه.
              </DialogDescription>
            </DialogHeader>
            <ScrollArea className="max-h-72">
              <div className="space-y-2">
                {importItems.map((item) => (
                  <div key={item.id} className="flex items-start gap-3 p-3 rounded-lg border">
                    <Checkbox
                      checked={item.checked}
                      onCheckedChange={() =>
                        setImportItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, checked: !i.checked } : i)))
                      }
                      className="mt-1"
                    />
                    <div className="flex-1 min-w-0 space-y-1">
                      <Input
                        value={item.name}
                        onChange={(e) =>
                          setImportItems((prev) =>
                            prev.map((i) => (i.id === item.id ? { ...i, name: e.target.value, nameMissing: !e.target.value.trim() } : i))
                          )
                        }
                        placeholder="الاسم مطلوب"
                        className={`h-8 text-sm ${item.nameMissing ? 'border-destructive' : ''}`}
                      />
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground font-mono truncate" dir="ltr">
                          {item.phone || '—'}
                        </span>
                        {item.isDuplicate && (
                          <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                            موجود
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
            <DialogFooter>
              <Button variant="outline" onClick={() => setImportMode(false)} disabled={importLoading}>
                رجوع
              </Button>
              <Button onClick={handleImportSubmit} disabled={importLoading}>
                {importLoading
                  ? 'جاري...'
                  : `إضافة المحدد (${importItems.filter((i) => i.checked && !i.nameMissing).length})`}
              </Button>
            </DialogFooter>
          </>
        ) : pasteMode ? (
          <>
            <DialogHeader>
              <DialogTitle>لصق قائمة الطلاب</DialogTitle>
              <DialogDescription>
                اسم في كل سطر، أو اسم وبعده رقم الموبايل. راجع القائمة قبل الإضافة.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor="dashboard-paste" className="font-bold">
                الصق قائمة الطلاب
              </Label>
              <Textarea
                id="dashboard-paste"
                data-testid="paste-textarea"
                value={pasteRaw}
                onChange={(e) => setPasteRaw(e.target.value)}
                rows={6}
                dir="auto"
                placeholder={'أحمد محمد\nسارة علي، 01012345678\nيوسف حسن\t01198765432'}
                className="min-h-[140px] text-base leading-8"
              />
              <p className="text-xs text-muted-foreground leading-5">
                الموبايل اختياري. الأرقام المصرية والسعودية بتتحوّل تلقائياً لـ +20 / +966، والسطور الفاضية أو الغلط بتتخطى.
              </p>
            </div>

            {pasteRaw.trim() !== '' ? (
              <div className="space-y-3 rounded-lg bg-muted/40 p-3">
                {pasteOverCap > 0 ? (
                  <p data-testid="paste-over-cap" className="text-xs font-medium text-amber-800">
                    هيتم اعتماد أول {MAX_PASTE_LINES} سطر بس — قسّم القائمة لو أكثر.
                  </p>
                ) : null}
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold" data-testid="paste-summary">
                    {pasteValidRows.length > 0
                      ? `هيضاف ${pasteValidRows.length} طالب`
                      : 'مفيش طلاب جاهزين للإضافة'}
                  </p>
                  {pastePreview.skippedBlank > 0 ? (
                    <span className="text-xs text-muted-foreground">
                      {pastePreview.skippedBlank} سطر فاضي
                    </span>
                  ) : null}
                </div>

                {pasteValidRows.length > 0 ? (
                  <ul className="divide-y divide-border/60 max-h-56 overflow-auto">
                    {pasteValidRows.map((r) => (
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

                {pasteBadRows.length > 0 ? (
                  <ul className="space-y-1.5">
                    {pasteBadRows.map((r) => (
                      <li
                        key={`bad-${r.line}`}
                        data-testid="paste-bad-row"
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

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={importLoading}
                onClick={() => {
                  setPasteMode(false)
                  setPasteRaw('')
                }}
              >
                رجوع
              </Button>
              <Button
                type="button"
                data-testid="save-paste"
                onClick={handlePasteSubmit}
                disabled={importLoading || pasteValidRows.length === 0}
                className="min-h-[44px] font-bold"
              >
                {importLoading
                  ? 'جاري...'
                  : pasteValidRows.length > 0
                    ? `إضافة ${pasteValidRows.length} طالب`
                    : 'إضافة الطلاب'}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>إضافة طالب جديد</DialogTitle>
              <DialogDescription>{REMIND_COPY.addStudentDescription}</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddStudent} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">الاسم <span className="text-destructive">*</span></Label>
                <Input id="name" name="name" required placeholder="أدخل اسم الطالب" />
              </div>
              <div className="space-y-1.5">
                <PhoneInput
                  id="phone"
                  name="phone"
                  value={phoneValue}
                  onChange={setPhoneValue}
                  required={false}
                  label={REMIND_COPY.payerPhoneLabel}
                />
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  {REMIND_COPY.payerPhoneHelper}
                </p>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>إلغاء</Button>
                <Button type="submit" disabled={loading}>{loading ? 'جاري...' : 'إضافة'}</Button>
              </DialogFooter>
            </form>
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">أو</span>
              </div>
            </div>
            <div className="space-y-2">
              <Button
                type="button"
                variant="secondary"
                data-testid="paste-open"
                className="w-full gap-2 min-h-[44px]"
                onClick={() => {
                  setPasteRaw('')
                  setPasteMode(true)
                }}
              >
                <ClipboardPaste className="w-4 h-4" />
                لصق قائمة طلاب
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                الصق أسماء وموبايلات دفعة واحدة — اسم في كل سطر.
              </p>
            </div>
            {contactPickerAvailable && (
              <>
                <Button type="button" variant="secondary" className="w-full gap-2 min-h-[44px]" onClick={handlePickContacts}>
                  <Contact className="w-4 h-4" />
                  إضافة من جهات الاتصال
                </Button>
                <p className="text-center text-xs text-muted-foreground -mt-1">يمكن اختيار أكثر من طالب</p>
                {pickerBlocked && (
                  <div className="rounded-lg border border-dashed p-3 text-xs leading-relaxed text-muted-foreground space-y-2">
                    <p>{CONTACTS_COPY.blocked}</p>
                    {chromeInstallUrl && (
                      <a
                        href={chromeInstallUrl}
                        className="inline-block font-medium text-primary underline underline-offset-2"
                      >
                        {CONTACTS_COPY.install}
                      </a>
                    )}
                  </div>
                )}
              </>
            )}

            {noPickerHost && !contactPickerAvailable && (
              <div className="rounded-lg border border-dashed p-3 text-xs leading-relaxed text-muted-foreground space-y-2">
                <p>{CONTACTS_COPY.noPicker}</p>
                {chromeInstallUrl && (
                  <a
                    href={chromeInstallUrl}
                    className="inline-block font-medium text-primary underline underline-offset-2"
                  >
                    {CONTACTS_COPY.install}
                  </a>
                )}
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
