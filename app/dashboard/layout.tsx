import React from "react"
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getRequestUser } from '@/lib/supabase/request-user'
import { DashboardSidebar } from '@/components/dashboard/sidebar'
import { DashboardHeader } from '@/components/dashboard/header'
import { TryClaimBridge } from '@/components/try/claim-bridge'

export const metadata: Metadata = {
  title: { absolute: 'لوحة المعلم | الحلقة' },
  robots: { index: false, follow: true },
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [supabase, user] = await Promise.all([createClient(), getRequestUser()])

  if (!user) {
    redirect('/auth/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (!profile) {
    // If user is authenticated but has no profile, show a setup message
    // preventing infinite redirect loop with the auth proxy
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-md w-full p-6 bg-card rounded-lg shadow-lg border text-center space-y-4">
          <h2 className="text-xl font-bold text-destructive">الملف الشخصي غير موجود</h2>
          <p className="text-muted-foreground">
            لم يتم العثور على ملف شخصي لحسابك. يرجى التواصل مع المشرف لإنشاء ملفك الشخصي.
          </p>
          <div className="text-xs text-muted-foreground bg-muted p-2 rounded">
            User ID: {user.id}
          </div>
          <form action="/auth/signout" method="post">
            <button className="text-sm text-primary hover:underline">
              تسجيل الخروج
            </button>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex">
      <DashboardSidebar profile={profile} />
      {/* min-w-0: without it a flex child refuses to shrink below its content
          width, overflowing the viewport (which also triggers Android font
          boosting / the "zoomed in" look). */}
      <div className="flex-1 min-w-0 flex flex-col md:mr-64">
        <DashboardHeader profile={profile} />
        <main className="flex-1 min-w-0 p-4 md:p-6 overflow-auto">
          {children}
        </main>
      </div>
      <TryClaimBridge />
    </div>
  )
}
