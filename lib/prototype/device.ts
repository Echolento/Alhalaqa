// Prototype-only helper (branch: prototype/try-flow, issue #40).
// Client-side arrival-context detection for the contacts import path.
// The Contact Picker is a Chrome-Android UI: in-app WebViews (WhatsApp,
// Instagram, Facebook) expose the API and then refuse to open it, and iOS
// never has it. The first tap on a shared link is almost always in WhatsApp,
// so the entry has to route Android users to Chrome BEFORE they type anything.

export type DeviceEnv = {
  /** WhatsApp / Instagram / Facebook / generic Android WebView in-app browser */
  inApp: boolean
  isAndroid: boolean
  isIOS: boolean
}

export function detectDeviceEnv(): DeviceEnv {
  const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent
  const inApp =
    /WhatsApp|FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger/i.test(ua) ||
    /;\s*wv\)/i.test(ua)
  const isAndroid = /Android/i.test(ua)
  const isIOS =
    /iPhone|iPad|iPod/i.test(ua) ||
    (/Macintosh/i.test(ua) && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1)
  return { inApp, isAndroid, isIOS }
}

/**
 * Hands the same URL to the Chrome app on Android. A plain https link stays
 * inside the in-app WebView (that is the whole problem); the intent URL is the
 * only thing that crosses over. Falls back to the default browser URL when
 * Chrome is not installed.
 */
export function chromeIntentUrl(url: string): string | null {
  try {
    const u = new URL(url)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null
    const scheme = u.protocol.replace(':', '')
    const path = `${u.pathname}${u.search}`
    return `intent://${u.host}${path}#Intent;scheme=${scheme};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(u.toString())};end`
  } catch {
    return null
  }
}
