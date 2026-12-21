// Client-side arrival-context detection for the contacts import path.
// The Contact Picker is a Chrome-Android UI: in-app WebViews (WhatsApp,
// Instagram, Facebook) expose the API and then refuse to open it, and iOS
// never has it. A shared link is almost always opened in WhatsApp first, so
// the Try CTA routes Android users to Chrome before they type anything.

export type DeviceEnv = {
  /** WhatsApp / Instagram / Facebook / generic Android WebView in-app browser */
  inApp: boolean
  isAndroid: boolean
  isIOS: boolean
  /** Native Contact Picker API present (Chrome Android). */
  canPickContacts: boolean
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
  const canPickContacts =
    typeof navigator !== 'undefined' &&
    'contacts' in navigator &&
    typeof (navigator as { contacts?: { select?: unknown } }).contacts?.select === 'function'
  return { inApp, isAndroid, isIOS, canPickContacts }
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
