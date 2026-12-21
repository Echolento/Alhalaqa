'use client'

// PROTOTYPE — throwaway (branch: prototype/try-flow, issue #40).
// Landing-page "جرّب بحلقتي" link. On Android in-app browsers (WhatsApp,
// Instagram, Facebook) the Contact Picker cannot open, so the href is swapped
// to a Chrome intent URL that sends the teacher straight to Chrome. Everywhere
// else it is a normal link to the try flow.

import { useEffect, useState } from 'react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { chromeIntentUrl, detectDeviceEnv } from '@/app/prototype/try/device'

const TRY_PATH = '/prototype/try'

export function TryCtaLink(props: { className?: string; children: ReactNode }) {
  const [href, setHref] = useState(TRY_PATH)

  useEffect(() => {
    const env = detectDeviceEnv()
    if (env.inApp && env.isAndroid) {
      const intent = chromeIntentUrl(new URL(TRY_PATH, window.location.origin).toString())
      if (intent) setHref(intent)
    }
  }, [])

  return (
    <Link href={href} className={props.className}>
      {props.children}
    </Link>
  )
}
