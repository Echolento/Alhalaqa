'use client'

// PROTOTYPE — throwaway (branch: prototype/try-flow, issue #40).
// Step 3 orchestrator: contacts import is the primary path; paste-list and
// single add stay available. Review sits first once a batch is picked, with
// the import card moving under it.

import { useEffect, useState } from 'react'
import { ArrowLeft, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  ContactPickerError,
  isContactPickerAvailable,
  pickContacts,
  type PickedContact,
} from '@/lib/contacts'
import { chromeIntentUrl, type DeviceEnv } from '@/lib/prototype/device'
import { ClaimBanner } from './claim-banner'
import { BLOCKED_COPY, ContactsImportCard } from './contact-import-card'
import { ContactReviewCard } from './contact-review-card'
import { ContactsSimulationSheet } from './contact-simulation-sheet'
import { PasteFallbackCard, SingleAddCard } from './students-add-forms'
import type { DemoState } from './demo-state'
import {
  buildContactReview,
  renameReviewItem,
  studentsFromPaste,
  studentsFromReview,
  toggleReviewItem,
  type ParsedRow,
  type ReviewItem,
} from './importing'

export function StudentsStep(props: {
  env: DeviceEnv | null
  state: DemoState
  price: number
  patch: (p: Partial<DemoState>) => void
  onAddStudent: (name: string, phone: string) => { error?: string }
  onRemoveStudent: (id: string) => void
  onOpenClaim: () => void
  onBack: () => void
  onNext: () => void
}) {
  const { state, env } = props
  const inAppAndroid = !!(env?.inApp && env.isAndroid)
  const isIOS = !!env?.isIOS

  const [sheetOpen, setSheetOpen] = useState(false)
  const [review, setReview] = useState<ReviewItem[] | null>(null)
  const [pickerError, setPickerError] = useState<string | null>(null)
  const [chromeUrl, setChromeUrl] = useState<string | null>(null)
  const [pasteOpen, setPasteOpen] = useState(false)

  useEffect(() => {
    if (env?.isAndroid) setChromeUrl(chromeIntentUrl(window.location.href))
    // Manual entry / paste is the primary path where contacts cannot work.
    if (env && (env.isIOS || (env.inApp && env.isAndroid))) setPasteOpen(true)
  }, [env])

  const applyPicked = (picked: PickedContact[]) => {
    if (!picked.length) return
    setPickerError(null)
    setReview(buildContactReview(picked, state.students))
  }

  async function handlePickContacts() {
    if (!isContactPickerAvailable()) {
      if (env?.isAndroid) {
        // Real Android browser without the API (Samsung Internet etc.): only
        // Chrome can open the native picker — no simulation on a device.
        setPickerError('استيراد جهات الاتصال بيشتغل في Chrome على الأندرويد.')
        return
      }
      // Desktop / headless: run the prototype simulation so the flow is testable.
      setSheetOpen(true)
      return
    }
    setPickerError(null)
    try {
      const picked = await pickContacts()
      if (!picked.length) return
      applyPicked(picked)
    } catch (err) {
      const blocked = err instanceof ContactPickerError && err.reason === 'blocked'
      setPickerError(blocked ? BLOCKED_COPY : 'تعذر الوصول إلى جهات الاتصال')
    }
  }

  const saveStudents = (added: DemoState['students']) => {
    if (!added.length) return
    props.patch({ students: [...state.students, ...added], step: 'progress' })
  }

  const handleSaveContacts = () => {
    if (!review) return
    saveStudents(
      studentsFromReview(review, {
        price: props.price,
        frequency: state.frequency,
        weekday: state.weekday,
      }),
    )
  }

  const handleSavePaste = (validRows: ParsedRow[]) => {
    saveStudents(
      studentsFromPaste(validRows, {
        price: props.price,
        frequency: state.frequency,
        weekday: state.weekday,
      }),
    )
  }

  const contactsImportCard = (
    <ContactsImportCard
      env={env}
      chromeUrl={chromeUrl}
      pickerError={pickerError}
      onPick={handlePickContacts}
      onSimulate={() => setSheetOpen(true)}
    />
  )

  return (
    <section className="container mx-auto px-4 md:px-6 py-8 md:py-12">
      <div className="max-w-2xl mx-auto space-y-5">
        <ClaimBanner
          onOpenClaim={props.onOpenClaim}
          text="الطلاب اللي ضفتهم هيتنقلوا زي ما هم — التجربة دلوقتي على الجهاز ده بس."
        />

        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold tracking-tight">ضيف طلابك</h1>
          <p className="text-sm text-muted-foreground leading-6">
            {inAppAndroid
              ? 'افتح الرابط في Chrome للاستيراد من جهات الاتصال — أو ضيفهم من هنا بالاسم أو القائمة.'
              : isIOS
                ? 'ضيف طلابك بالاسم أو الصق قائمة — الاستيراد المباشر من جهات الاتصال متاح على أندرويد.'
                : 'أغلب المعلمين أسماء طلابهم محفوظة على الموبايل — استوردهم من جهات الاتصال.'}
          </p>
        </div>

        {!review ? contactsImportCard : null}

        {review ? (
          <ContactReviewCard
            review={review}
            onToggle={(id) =>
              setReview((prev) => (prev ? toggleReviewItem(prev, id) : prev))
            }
            onRename={(id, value) =>
              setReview((prev) =>
                prev ? renameReviewItem(prev, id, value, state.students) : prev,
              )
            }
            onSave={handleSaveContacts}
          />
        ) : null}

        {/* Contact import sits under the review once there is a batch to revise */}
        {review ? contactsImportCard : null}

        {/* Single add — stays available */}
        <SingleAddCard onAdd={props.onAddStudent} />

        {/* Fallback: paste a list */}
        <PasteFallbackCard
          existing={state.students}
          open={pasteOpen}
          onToggle={() => setPasteOpen((v) => !v)}
          onSave={handleSavePaste}
        />

        {/* Already added in this demo session */}
        {state.students.length > 0 ? (
          <Card>
            <CardContent className="p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-sm">طلابك دلوقتي ({state.students.length})</p>
                <Button
                  type="button"
                  data-testid="go-progress"
                  onClick={props.onNext}
                  className="min-h-[44px] font-bold"
                >
                  روح لحلقتك
                  <ArrowLeft className="w-4 h-4" />
                </Button>
              </div>
              <ul className="divide-y divide-border/70 rounded-lg bg-muted/40 max-h-64 overflow-auto">
                {state.students.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-2 px-3 py-2">
                    <div className="min-w-0">
                      <p className="font-bold text-sm truncate">{s.name}</p>
                      {s.phone ? (
                        <p dir="ltr" className="text-xs text-muted-foreground w-fit">
                          {s.phone}
                        </p>
                      ) : null}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`حذف ${s.name}`}
                      onClick={() => props.onRemoveStudent(s.id)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ) : null}

        <button
          type="button"
          onClick={props.onBack}
          className="mx-auto flex items-center gap-1 rounded-md px-2 py-1 text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          رجوع للإعداد
        </button>
      </div>

      <ContactsSimulationSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        onConfirm={applyPicked}
      />
    </section>
  )
}
