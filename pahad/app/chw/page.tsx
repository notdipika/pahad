'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { useI18n } from '@/lib/useI18n'
import Topbar from '@/components/Topbar'
import HouseholdCard from '@/components/HouseholdCard'
import Link from 'next/link'

interface Profile { id: string; full_name: string; area_id: string; areas?: { name: string } }
interface Household {
  id: string; code: string; address: string; head_of_household: string;
  risk_level: string; latest_score: number | null; last_visit_at: string | null
}
interface Visit {
  id: string; created_at: string; risk_level: string; score: number;
  households?: { code: string; head_of_household: string }
}

export default function CHWHome() {
  const { t, lang } = useI18n()
  const supabase = createClient()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [households, setHouseholds] = useState<Household[]>([])
  const [recentVisits, setRecentVisits] = useState<Visit[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: prof } = await supabase
        .from('profiles').select('*, areas(name)').eq('id', user.id).single()
      setProfile(prof)

      const { data: hh } = await supabase
        .from('households')
        .select('id, code, address, head_of_household, risk_level, latest_score, last_visit_at')
        .eq('assigned_chw_id', user.id)
        .order('risk_level', { ascending: false })
      setHouseholds(hh ?? [])

      const { data: visits } = await supabase
        .from('visits')
        .select('id, created_at, risk_level, score, households(code, head_of_household)')
        .eq('chw_id', user.id)
        .order('created_at', { ascending: false })
        .limit(5)
      setRecentVisits(visits ?? [])
      setLoading(false)
    }
    load()
  }, [])

  const riskCounts = {
    high: households.filter(h => h.risk_level === 'high' || h.risk_level === 'critical').length,
    moderate: households.filter(h => h.risk_level === 'moderate').length,
    low: households.filter(h => h.risk_level === 'low').length,
  }

  return (
    <div className="page" style={{ paddingBottom: '5rem' }}>
      <Topbar role="chw" userName={profile?.full_name} />

      <div className="container" style={{ paddingTop: '1.5rem' }}>
        {/* Welcome */}
        <div className="animate-in mb-2" style={{
          background: 'linear-gradient(135deg, var(--ink) 0%, #2D1A10 100%)',
          borderRadius: 'var(--radius-lg)', padding: '1.5rem',
          position: 'relative', overflow: 'hidden'
        }}>
          <div style={{
            position: 'absolute', top: '-20px', right: '-20px',
            width: '120px', height: '120px', borderRadius: '50%',
            background: 'rgba(192,57,43,0.15)'
          }} />
          <div style={{ position: 'relative' }}>
            <p style={{ color: 'rgba(250,245,238,0.5)', fontSize: '0.8rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '0.25rem' }}>
              {t('chw.welcome')}
            </p>
            <h2 style={{ color: 'var(--parchment)', fontFamily: 'var(--font-display)', fontSize: '1.5rem', marginBottom: '0.25rem' }}>
              {profile?.full_name ?? '…'}
            </h2>
            <p style={{ color: 'rgba(250,245,238,0.4)', fontSize: '0.85rem' }}>
              📍 {profile?.areas?.name ?? '…'}
            </p>
          </div>
          {riskCounts.high > 0 && (
            <div style={{
              marginTop: '1rem', background: 'rgba(192,57,43,0.25)', border: '1px solid rgba(192,57,43,0.4)',
              borderRadius: 'var(--radius-sm)', padding: '0.5rem 0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem'
            }}>
              <span style={{ color: '#FFB3B3', fontWeight: 700, fontSize: '0.85rem' }}>
                🔴 {riskCounts.high} {lang === 'en' ? 'household(s) need attention' : 'घरपरिवारलाई ध्यान चाहिन्छ'}
              </span>
            </div>
          )}
        </div>

        {/* Quick stats */}
        {!loading && (
          <div className="stats-grid mb-2 animate-in delay-1">
            <div className="stat-card">
              <div className="stat-num" style={{ color: 'var(--ink)' }}>{households.length}</div>
              <div className="stat-label">{t('chw.assignedHouseholds')}</div>
            </div>
            <div className="stat-card">
              <div className="stat-num" style={{ color: 'var(--risk-high)' }}>{riskCounts.high}</div>
              <div className="stat-label">{lang === 'en' ? 'High / Critical' : 'उच्च / अत्यावश्यक'}</div>
            </div>
            <div className="stat-card">
              <div className="stat-num" style={{ color: 'var(--saffron)' }}>{riskCounts.moderate}</div>
              <div className="stat-label">{lang === 'en' ? 'Moderate' : 'मध्यम'}</div>
            </div>
            <div className="stat-card">
              <div className="stat-num" style={{ color: 'var(--forest)' }}>{riskCounts.low}</div>
              <div className="stat-label">{lang === 'en' ? 'Low Risk' : 'न्यून जोखिम'}</div>
            </div>
          </div>
        )}

        {/* Start visit CTA */}
        <Link href="/chw/visit" className="btn btn-primary btn-lg btn-block mb-2 animate-in delay-1"
          style={{ textDecoration: 'none', display: 'flex' }}>
          ＋ {t('chw.startVisit')}
        </Link>

        {/* Households */}
        <div className="animate-in delay-2">
          <div className="flex items-center justify-between mb-1">
            <h3 style={{ fontFamily: 'var(--font-display)' }}>{t('chw.assignedHouseholds')}</h3>
          </div>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--ink-soft)' }}>
              <span className="syncing"><span className="syncing-dots"><span/><span/><span/></span></span>
            </div>
          ) : households.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">🏠</div>
              <p>{t('chw.noHouseholds')}</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {households.map(h => (
                <HouseholdCard key={h.id} household={h} href={`/chw/visit?household=${h.id}`} lang={lang} />
              ))}
            </div>
          )}
        </div>

        {/* Recent visits */}
        {recentVisits.length > 0 && (
          <div className="animate-in delay-3 mt-3">
            <div className="flex items-center justify-between mb-1">
              <h3 style={{ fontFamily: 'var(--font-display)' }}>{t('chw.recentVisits')}</h3>
              <Link href="/chw/history" className="text-sm" style={{ color: 'var(--crimson)' }}>{t('chw.viewAll')}</Link>
            </div>
            <div className="card" style={{ padding: 0 }}>
              {recentVisits.map((v, i) => (
                <div key={v.id} style={{
                  padding: '0.75rem 1rem', borderBottom: i < recentVisits.length - 1 ? '1px solid var(--parchment-dark)' : 'none',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between'
                }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--ink)' }}>
                      {v.households?.head_of_household} · <span style={{ color: 'var(--ink-soft)', fontWeight: 400 }}>{v.households?.code}</span>
                    </div>
                    <div className="text-xs text-muted">{new Date(v.created_at).toLocaleDateString()}</div>
                  </div>
                  <span className={`badge badge-${v.risk_level}`} style={{ fontSize: '0.72rem' }}>
                    {v.score}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Mobile nav */}
      <nav className="mobile-nav">
        <Link href="/chw" className="active">
          <svg fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
          {t('nav.home')}
        </Link>
        <Link href="/chw/visit">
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
