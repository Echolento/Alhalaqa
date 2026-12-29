import React from "react"
import type { Metadata, Viewport } from 'next'
import { Noto_Sans_Arabic } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import Script from 'next/script'
import './globals.css'
import { Toaster } from "@/components/ui/toaster"
import { ServiceWorkerBootstrap } from "@/components/pwa/service-worker-bootstrap"
import { JsonLd } from "@/components/seo/json-ld"
import { siteGraph } from "@/lib/structured-data"
import {
  DEFAULT_KEYWORDS,
  HOME_DESCRIPTION,
  HOME_TITLE,
  OG_IMAGE,
  SITE_NAME,
  SITE_NAME_AR,
  SITE_URL,
  canonicalUrl,
} from "@/lib/seo"

const notoArabic = Noto_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-arabic"
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    // Fallback for routes without their own metadata (including the 404 page).
    default: 'Alhalaqa - الحلقة',
    template: `%s | ${SITE_NAME_AR}`,
  },
  description: HOME_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: DEFAULT_KEYWORDS,
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Alhalaqa',
  },
  icons: {
    // Real Alhalaqa wordmark everywhere (favicon + PWA + iOS).
    icon: [
      {
        url: '/favicon-32x32.png',
        sizes: '32x32',
        type: 'image/png',
      },
      {
        url: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
    ],
    apple: '/icon-192.png',
  },
  openGraph: {
    type: 'website',
    locale: 'ar_EG',
    url: canonicalUrl('/'),
    siteName: SITE_NAME,
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: [OG_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: [OG_IMAGE],
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#4d938b',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
  <script
    defer
    src="https://cloud.umami.is/script.js"
    data-website-id="006f002e-d769-4c0b-9d93-29ff655b5f64"
  />
</head>
      <body className={`${notoArabic.className} antialiased`} suppressHydrationWarning>
        {children}
        <JsonLd data={siteGraph()} />
        <ServiceWorkerBootstrap />
        <Toaster />
        <Analytics />
        {/* Capture beforeinstallprompt before hydration so the install coach
            can never miss it (the event is only dispatched once per load). */}
        <Script id="bip-capture" strategy="beforeInteractive">
          {`window.addEventListener('beforeinstallprompt', function (e) {
            e.preventDefault();
            window.__deferredInstallPrompt = e;
            window.dispatchEvent(new Event('bip-available'));
          });`}
        </Script>
        <Script src="https://www.googletagmanager.com/gtag/js?id=G-TERD2EK651" strategy="afterInteractive" />
        <Script id="google-analytics" strategy="afterInteractive">
          {`window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', 'G-TERD2EK651');`}
        </Script>
        {process.env.NODE_ENV === 'development' && (
          <>
            {/* impeccable-live-start */}
            <script src="http://localhost:8400/live.js"></script>
            {/* impeccable-live-end */}
          </>
        )}
      </body>
    </html>
  )
}
