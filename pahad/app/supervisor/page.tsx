'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { useI18n } from '@/lib/useI18n'
import Topbar from '@/components/Topbar'
import RiskBadge from '@/components/RiskBadge'
import Link from 'next/link'
import dynamic from 'next/dynamic'

const AreaMap = dynamic(() => import('@/components/AreaMap'), { ssr: false })

interface Household {
  id: string; code: string; head_of_household: string; address: string
  risk_level: string; latest_score: number | null; status: string
  lat: number | null; lng: number | null; areas?: { name: string }
}
interface Visit {
  id: string; created_at: string; score: number; risk_level: string
  profiles?: { full_name: string }
  households?: { code: string; head_of_household: string }
}

export default function SupervisorDashboard() {
  const { t, lang } = useI18n()
  const supabase = createClient()
  const [households, setHouseholds] = useState<Household[]>([])
  const [recentVisits, setRecentVisits] = useState<Visit[]>([])
  const [profile, setProfile] = useState<{ full_name: string } | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data: prof } = await supabase.from('profiles').select('full_name').eq('id', user.id).single()
      setProfile(prof)
      const { data: hh } = await supabase
        .from('households')
        .select('id, code, head_of_household, address, risk_level, latest_score, status, lat, lng, areas(name)')
      setHouseholds((hh as unknown as Household[]) ?? [])
      const { data: visits } = await supabase
        .from('visits')
        .select('id, created_at, score, risk_level, profiles(full_name), households(code, head_of_household)')
        .order('created_at', { ascending: false })
        .limit(10)
      setRecentVisits((visits as unknown as Visit[]) ?? [])
      setLoading(false)
    }
    load()
  }, [])

  const total = households.length
  const highCrit = households.filter(h => h.risk_level === 'high' || h.risk_level === 'critical').length
  const avgScore = total > 0
    ? Math.round(households.reduce((a, h) => a + (h.latest_score ?? 0), 0) / total)
    : 0
  const today = new Date().toDateString()
  const screeningsToday = recentVisits.filter(v => new Date(v.created_at).toDateString() === today).length

  return (
    <div className="page" style={{ paddingBottom: '5rem' }}>
      <Topbar role="supervisor" userName={profile?.full_name} />

      <div className="container" style={{ paddingTop: '1.5rem' }}>
        {/* Header */}
        <div className="animate-in mb-2" style={{
          background: 'linear-gradient(135deg, var(--forest) 0%, #1B4A33 100%)',
          borderRadius: 'var(--radius-lg)', padding: '1.5rem', position: 'relative', overflow: 'hidden'
        }}>
          <div style={{ position: 'absolute', top: '-30px', right: '-30px', width: '140px', height: '140px', borderRadius: '50%', background: 'rgba(255,255,255,0.06)' }} />
          <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '0.3rem' }}>
            Pahad · Supervisor
          </p>
          <h2 style={{ color: 'white', fontFamily: 'var(--font-display)', fontSize: '1.5rem', marginBottom: '0.2rem' }}>
            {t('supervisor.title')}
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.82rem' }}>
            {profile?.full_name} · {lang === 'en' ? 'All Areas' : 'सबै क्षेत्रहरू'}
          </p>
        </div>

        {/* Stats */}
        <div className="stats-grid mb-2 animate-in delay-1">
          <div className="stat-card">
            <div className="stat-num">{total}</div>
            <div className="stat-label">{t('supervisor.totalHouseholds')}</div>
          </div>
          <div className="stat-card">
            <div className="stat-num" style={{ color: 'var(--risk-high)' }}>{highCrit}</div>
            <div className="stat-label">{t('supervisor.highRisk')}</div>
          </div>
          <div className="stat-card">
            <div className="stat-num" style={{ color: 'var(--saffron)' }}>{avgScore}</div>
            <div className="stat-label">{t('supervisor.avgScore')}</div>
          </div>
          <div className="stat-card">
            <div className="stat-num" style={{ color: 'var(--forest)' }}>{screeningsToday}</div>
            <div className="stat-label">{t('supervisor.screeningsToday')}</div>
          </div>
        </div>

        {/* Quick links */}
        <div className="grid-2 mb-2 animate-in delay-2">
          <Link href="/supervisor/flagged" style={{ textDecoration: 'none' }}>
            <div className="card" style={{ borderLeft: '4px solid var(--crimson)', cursor: 'pointer' }}>
              <div style={{ fontWeight: 700, color: 'var(--crimson)', fontFamily: 'var(--font-display)' }}>🚨 {t('nav.flagged')}</div>
              <div className="text-sm text-muted mt-1">{highCrit} {lang === 'en' ? 'cases require review' : 'केसहरूको समीक्षा आवश्यक'}</div>
            </div>
          </Link>
          <Link href="/supervisor/households" style={{ textDecoration: 'none' }}>
            <div className="card" style={{ borderLeft: '4px solid var(--forest)', cursor: 'pointer' }}>
              <div style={{ fontWeight: 700, color: 'var(--forest)', fontFamily: 'var(--font-display)' }}>🏠 {t('nav.households')}</div>
              <div className="text-sm text-muted mt-1">{total} {lang === 'en' ? 'total households' : 'कुल घरपरिवार'}</div>
            </div>
          </Link>
        </div>

        {/* Map */}
        <div className="animate-in delay-2 mb-2">
          <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '0.75rem' }}>{t('supervisor.areaMap')}</h3>
          {!loading && <AreaMap households={households} />}
        </div>

        {/* Disclaimer */}
        <div className="disclaimer mb-2 animate-in delay-3">
          <span className="disclaimer-icon">⚠️</span>
          <span style={{ fontSize: '0.8rem' }}>{t('disclaimer')}</span>
        </div>

        {/* Recent activity */}
        <div className="animate-in delay-3">
          <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '0.75rem' }}>{t('supervisor.recentActivity')}</h3>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <span className="syncing"><span className="syncing-dots"><span/><span/><span/></span></span>
            </div>
          ) : recentVisits.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📊</div>
              <p>{t('supervisor.empty')}</p>
            </div>
          ) : (
            <div className="card" style={{ padding: 0 }}>
              {recentVisits.map((v, i) => (
                <div key={v.id} style={{
                  padding: '0.75rem 1rem',
                  borderBottom: i < recentVisits.length - 1 ? '1px solid var(--parchment-dark)' : 'none',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between'
                }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--ink)' }}>
                      {v.households?.head_of_household ?? '—'}
                      <span style={{ color: 'var(--ink-soft)', fontWeight: 400 }}> · {v.households?.code}</span>
                    </div>
                    <div className="text-xs text-muted">
                      👤 {v.profiles?.full_name ?? 'CHW'} ·{' '}
                      {new Date(v.created_at).toLocaleString('en-NP', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                  <RiskBadge risk={v.risk_level} score={v.score} lang={lang} size="sm" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Supervisor bottom nav */}
      <nav className="mobile-nav">
        <Link href="/supervisor" className="active">
          <svg fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg>
          {t('nav.dashboard')}
        </Link>
        <Link href="/supervisor/flagged">
          <svg fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9"/></svg>
          {t('nav.flagged')}
        </Link>
        <Link href="/supervisor/households">
          <svg fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
          {t('nav.households')}
        </Link>
      </nav>
    </div>
  )
}
