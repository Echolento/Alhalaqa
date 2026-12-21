'use client'

// Contacts-import card variants: iOS (no picker), Android without Chrome/native
// picker (bounce to Chrome), desktop (manual only), and Android Chrome (native picker).

import { Contact, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import type { DeviceEnv } from '@/lib/try/device'

export const BLOCKED_COPY =
  'هذا المتصفح لا يستطيع فتح جهات الاتصال. افتح الرابط في Chrome على الأندرويد، وبعدها يعمل الزر من هناك.'

function NoteCard(props: { title: string; body: string; children?: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="p-5 space-y-4">
        <div className="flex items-start gap-3">
          <span className="w-10 h-10 rounded-lg bg-muted text-muted-foreground flex items-center justify-center shrink-0">
            <Contact className="w-5 h-5" />
          </span>
          <div className="space-y-0.5">
            <p className="font-bold">{props.title}</p>
            <p className="text-sm text-muted-foreground leading-6">{props.body}</p>
          </div>
        </div>
        {props.children}
      </CardContent>
    </Card>
  )
}

export function ContactsImportCard(props: {
  env: DeviceEnv | null
  chromeUrl: string | null
  pickerError: string | null
  onPick: () => void
}) {
  const { env, chromeUrl, pickerError } = props

  if (env?.isIOS) {
    return (
      <NoteCard
        title="استيراد جهات الاتصال على الآيفون"
        body="الاستيراد المباشر من جهات الاتصال متاح على أندرويد (Chrome) بس. هنا ضيف الطالب بالاسم أو الصق قائمة جاهزة — الاتنين شغالين تحت."
      />
    )
  }

  if (env && env.isAndroid && (env.inApp || !env.canPickContacts)) {
    return (
      <NoteCard
        title="استورد من جهات الاتصال"
        body={
          env.inApp
            ? 'إحنا جوّه متصفح واتساب، ومش بنقدر نوصل لجهات الاتصال من هنا. افتح الرابط في Chrome واستوردهم كلهم مرة واحدة — أو كمّل من هنا بالاسم أو القائمة.'
            : 'استيراد جهات الاتصال بيشتغل في Chrome على الأندرويد. افتح الرابط في Chrome واستوردهم كلهم مرة واحدة — أو كمّل من هنا بالاسم أو القائمة.'
        }
      >
        {chromeUrl ? (
          <Button asChild className="w-full min-h-[48px] font-bold text-base">
            <a href={chromeUrl} data-testid="open-chrome">
              افتح في Chrome
              <ExternalLink className="w-4 h-4" />
            </a>
          </Button>
        ) : null}
      </NoteCard>
    )
  }

  if (env && !env.isAndroid && !env.canPickContacts) {
    return (
      <NoteCard
        title="استيراد جهات الاتصال"
        body="الاستيراد المباشر من جهات الاتصال متاح من Chrome على أندرويد. على الجهاز ده ضيف الطالب بالاسم أو الصق قائمة جاهزة — الاتنين شغالين تحت."
      />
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
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
