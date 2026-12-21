'use client'

import { useState } from 'react'
import { signInWithGoogle } from '@/lib/auth-actions'
import { Button } from '@/components/ui/button'
import { AlertCircle } from 'lucide-react'
import { GoogleIcon } from '@/components/auth/google-icon'

export function GoogleButton({ mode }: { mode: 'login' | 'signup' }) {
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleClick() {
    setLoading(true)
    setError(null)
    // On success the server action redirects to Google, so we only land
    // here when it fails.
    const result = await signInWithGoogle()
    if (result?.error) {
      setError(result.error)
      setLoading(false)
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="flex-1 border-t border-muted" />
        <span className="text-xs text-muted-foreground">أو</span>
        <div className="flex-1 border-t border-muted" />
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 text-sm text-destructive bg-destructive/10 rounded-lg">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <Button
        type="button"
        variant="outline"
        className="w-full flex items-center justify-center gap-2"
        onClick={handleClick}
        disabled={loading}
      >
        {loading ? (
          <span className="w-4 h-4 border-2 border-muted-foreground/20 border-t-muted-foreground rounded-full animate-spin" />
        ) : (
          <>
            <GoogleIcon />
            {mode === 'login' ? 'تسجيل الدخول باستخدام Google' : 'إنشاء حساب باستخدام Google'}
          </>
        )}
      </Button>
    </div>
  )
}
