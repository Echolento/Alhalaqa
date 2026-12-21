'use client'

// PROTOTYPE — throwaway (branch: prototype/try-flow, issue #40).
// Contacts-import card with its three arrival variants: iOS (no picker),
// Android in-app browser (bounce to Chrome), and normal (native/simulated picker).

import { Contact, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import type { DeviceEnv } from '@/lib/prototype/device'

export const BLOCKED_COPY =
  'هذا المتصفح لا يستطيع فتح جهات الاتصال. ثبّت «الحلقة» من Chrome مرة واحدة، وبعدها يعمل الزر من أيقونة التطبيق.'

export function ContactsImportCard(props: {
  env: DeviceEnv | null
  chromeUrl: string | null
  pickerError: string | null
  onPick: () => void
  onSimulate: () => void
}) {
  const { env, chromeUrl, pickerError } = props
  const isIOS = !!env?.isIOS

  if (isIOS) {
    return (
      <Card>
        <CardContent className="p-5">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-lg bg-muted text-muted-foreground flex items-center justify-center shrink-0">
              <Contact className="w-5 h-5" />
            </span>
            <div className="space-y-0.5">
              <p className="font-bold">استيراد جهات الاتصال على الآيفون</p>
              <p className="text-sm text-muted-foreground leading-6">
                الاستيراد المباشر من جهات الاتصال متاح على أندرويد (Chrome) بس. هنا ضيف
                الطالب بالاسم أو الصق قائمة جاهزة — الاتنين شغالين تحت.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (env?.inApp && env.isAndroid) {
    return (
      <Card>
        <CardContent className="p-5 space-y-4">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-lg bg-muted text-muted-foreground flex items-center justify-center shrink-0">
              <Contact className="w-5 h-5" />
            </span>
            <div className="space-y-0.5">
              <p className="font-bold">استورد من جهات الاتصال</p>
              <p className="text-sm text-muted-foreground leading-6">
                إحنا جوّه متصفح واتساب، ومش بنقدر نوصل لجهات الاتصال من هنا. افتح الرابط
                في Chrome واستوردهم كلهم مرة واحدة — أو كمّل من هنا بالاسم أو القائمة.
              </p>
            </div>
          </div>
          {chromeUrl ? (
            <Button asChild className="w-full min-h-[48px] font-bold text-base">
              <a href={chromeUrl} data-testid="open-chrome">
                افتح في Chrome
                <ExternalLink className="w-4 h-4" />
              </a>
            </Button>
          ) : null}
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardContent className="p-5 space-y-4">
        <div className="flex items-start gap-3">
          <span className="w-10 h-10 rounded-lg bg-muted text-muted-foreground flex items-center justify-center shrink-0">
            <Contact className="w-5 h-5" />
          </span>
          <div className="space-y-0.5">
            <p className="font-bold">استورد من جهات الاتصال</p>
            <p className="text-sm text-muted-foreground leading-6">
              الاسم والرقم زي ما هم محفوظين على موبايلك — اختار كذا طالب مرة واحدة.
            </p>
          </div>
        </div>

        <Button
          type="button"
          data-testid="pick-contacts"
          onClick={props.onPick}
          className="w-full min-h-[48px] font-bold text-base"
        >
          <Contact className="w-5 h-5" />
          اختار من جهات الاتصال
        </Button>

        {pickerError ? (
          <div className="rounded-lg border border-dashed p-3 text-xs leading-5 text-muted-foreground space-y-2">
            <p>{pickerError}</p>
            {chromeUrl ? (
              <a
                href={chromeUrl}
                className="inline-flex items-center gap-1 font-bold text-primary underline underline-offset-2 rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                افتح في Chrome
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            ) : (
              <button
                type="button"
                onClick={props.onSimulate}
                className="font-bold text-primary underline underline-offset-2 rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                جرّب المحاكاة بدلها
              </button>
            )}
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
