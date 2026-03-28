'use client'
import { useEffect, useState, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { useI18n } from '@/lib/useI18n'
import Topbar from '@/components/Topbar'
import VisitForm from '@/components/VisitForm'
import Link from 'next/link'

interface Household {
  id: string; code: string; address: string; head_of_household: string;
  risk_level: string; latest_score: number | null; last_visit_at: string | null
}

function VisitPageInner() {
  const { t, lang } = useI18n()
  const router = useRouter()
  const params = useSearchParams()
  const preselect = params.get('household') ?? ''
  const supabase = createClient()
  const [households, setHouseholds] = useState<Household[]>([])
  const [chwId, setChwId] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }
      setChwId(user.id)
      const { data: hh } = await supabase
        .from('households')
        .select('id, code, address, head_of_household, risk_level, latest_score, last_visit_at')
        .eq('assigned_chw_id', user.id)
      setHouseholds(hh ?? [])
      setLoading(false)
    }
    load()
  }, [])

  return (
    <div className="page" style={{ paddingBottom: '5rem' }}>
      <Topbar role="chw" />
      <div className="container" style={{ paddingTop: '1.5rem', maxWidth: '640px' }}>
        <div className="flex items-center gap-1 mb-2">
          <Link href="/chw" className="btn btn-ghost" style={{ padding: '0.3rem 0.6rem' }}>←</Link>
          <h2 style={{ fontFamily: 'var(--font-display)' }}>{t('visit.title')}</h2>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--ink-soft)' }}>
            <span className="syncing"><span className="syncing-dots"><span/><span/><span/></span></span>
          </div>
        ) : (
          <VisitForm
            households={households}
            chwId={chwId}
            onDone={() => router.push('/chw')}
          />
        )}
      </div>

      <nav className="mobile-nav">
        <Link href="/chw">
          <svg fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
          {t('nav.home')}
        </Link>
        <Link href="/chw/visit" className="active">
          <svg fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"/></svg>
          {t('nav.newVisit')}
        </Link>
        <Link href="/chw/history">
          <svg fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>
          {t('nav.history')}
        </Link>
      </nav>
    </div>
  )
}

export default function VisitPage() {
  return (
    <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center' }}>Loading…</div>}>
      <VisitPageInner />
    </Suspense>
  )
}
