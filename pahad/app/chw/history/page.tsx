'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { useI18n } from '@/lib/useI18n'
import Topbar from '@/components/Topbar'
import RiskBadge from '@/components/RiskBadge'
import Link from 'next/link'

interface Visit {
  id: string
  created_at: string
  score: number
  risk_level: string
  notes: string | null
  explanation_en: string | null
  explanation_ne: string | null
  households: { code: string; head_of_household: string; address: string } | null
}

export default function HistoryPage() {
  const { t, lang } = useI18n()
  const supabase = createClient()
  const [visits, setVisits] = useState<Visit[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase
        .from('visits')
        .select('id, created_at, score, risk_level, notes, explanation_en, explanation_ne, households(code, head_of_household, address)')
        .eq('chw_id', user.id)
        .order('created_at', { ascending: false })
      setVisits((data as unknown as Visit[]) ?? [])
      setLoading(false)
    }
    load()
  }, [])

  return (
    <div className="page" style={{ paddingBottom: '5rem' }}>
      <Topbar role="chw" />
      <div className="container" style={{ paddingTop: '1.5rem' }}>
        <div className="flex items-center gap-1 mb-2">
          <Link href="/chw" className="btn btn-ghost" style={{ padding: '0.3rem 0.6rem' }}>←</Link>
          <h2 style={{ fontFamily: 'var(--font-display)' }}>{t('history.title')}</h2>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem' }}>
            <span className="syncing"><span className="syncing-dots"><span/><span/><span/></span></span>
          </div>
        ) : visits.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <p>{t('history.empty')}</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {visits.map((v, i) => (
              <div key={v.id} className="card animate-in" style={{ animationDelay: `${i * 0.04}s` }}>
                <div className="flex items-center justify-between mb-1">
                  <div>
                    <div style={{ fontWeight: 700, fontFamily: 'var(--font-display)', color: 'var(--ink)' }}>
                      {v.households?.head_of_household ?? '—'}
                    </div>
                    <div className="text-xs text-muted">
                      {v.households?.code} · {v.households?.address}
                    </div>
                  </div>
                  <RiskBadge risk={v.risk_level} score={v.score} lang={lang} />
                </div>

                <div className="text-xs text-muted mb-1">
                  🗓 {new Date(v.created_at).toLocaleString('en-NP', {
                    day: '2-digit', month: 'short', year: 'numeric',
                    hour: '2-digit', minute: '2-digit'
                  })}
                </div>

                {(lang === 'ne' ? v.explanation_ne : v.explanation_en) && (
                  <div style={{
                    background: 'var(--parchment)', borderRadius: 'var(--radius-sm)',
                    padding: '0.6rem 0.75rem', fontSize: '0.85rem', color: 'var(--ink-mid)', marginTop: '0.5rem'
                  }}>
                    {lang === 'ne' ? v.explanation_ne : v.explanation_en}
                  </div>
                )}

                {v.notes && (
                  <div style={{ fontSize: '0.8rem', color: 'var(--ink-soft)', marginTop: '0.4rem', fontStyle: 'italic' }}>
                    💬 {v.notes}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <nav className="mobile-nav">
        <Link href="/chw">
          <svg fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
          {t('nav.home')}
        </Link>
        <Link href="/chw/visit">
          <svg fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"/></svg>
          {t('nav.newVisit')}
        </Link>
        <Link href="/chw/history" className="active">
          <svg fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>
          {t('nav.history')}
        </Link>
      </nav>
    </div>
  )
}
