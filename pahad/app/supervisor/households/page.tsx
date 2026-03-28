'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { useI18n } from '@/lib/useI18n'
import Topbar from '@/components/Topbar'
import RiskBadge from '@/components/RiskBadge'
import Link from 'next/link'

interface Household {
  id: string; code: string; head_of_household: string; address: string
  risk_level: string; latest_score: number | null; status: string
  last_visit_at: string | null; areas?: { name: string }
  profiles?: { full_name: string }
}

export default function HouseholdsPage() {
  const { t, lang } = useI18n()
  const supabase = createClient()
  const [households, setHouseholds] = useState<Household[]>([])
  const [filtered, setFiltered] = useState<Household[]>([])
  const [search, setSearch] = useState('')
  const [riskFilter, setRiskFilter] = useState('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('households')
        .select('id, code, head_of_household, address, risk_level, latest_score, status, last_visit_at, areas(name), profiles!assigned_chw_id(full_name)')
        .order('latest_score', { ascending: false })
      setHouseholds((data as unknown as Household[]) ?? [])
      setFiltered((data as unknown as Household[]) ?? [])
      setLoading(false)
    }
    load()
  }, [])

  useEffect(() => {
    let result = households
    if (search) {
      const q = search.toLowerCase()
      result = result.filter(h =>
        h.head_of_household.toLowerCase().includes(q) ||
        h.code.toLowerCase().includes(q) ||
        h.address.toLowerCase().includes(q)
      )
    }
    if (riskFilter !== 'all') result = result.filter(h => h.risk_level === riskFilter)
    setFiltered(result)
  }, [search, riskFilter, households])

  const statusColor: Record<string, string> = {
    active: 'var(--crimson)', referred: 'var(--saffron)', resolved: 'var(--forest)'
  }
  const statusLabel: Record<string, string> = {
    active: lang === 'en' ? 'Active' : 'सक्रिय',
    referred: lang === 'en' ? 'Referred' : 'रेफर',
    resolved: lang === 'en' ? 'Resolved' : 'समाधान',
  }

  return (
    <div className="page" style={{ paddingBottom: '5rem' }}>
      <Topbar role="supervisor" />
      <div className="container" style={{ paddingTop: '1.5rem' }}>
        <div className="flex items-center gap-1 mb-2">
          <Link href="/supervisor" className="btn btn-ghost" style={{ padding: '0.3rem 0.6rem' }}>←</Link>
          <h2 style={{ fontFamily: 'var(--font-display)' }}>{t('households.title')}</h2>
          <span className="text-muted text-sm" style={{ marginLeft: 'auto' }}>{filtered.length} / {households.length}</span>
        </div>

        {/* Filters */}
        <div style={{ display: 'flex', gap: '0.6rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
          <input
            className="form-input" style={{ flex: 1, minWidth: '180px' }}
            placeholder={t('households.search')}
            value={search} onChange={e => setSearch(e.target.value)}
          />
          <select className="form-select" style={{ width: 'auto' }} value={riskFilter} onChange={e => setRiskFilter(e.target.value)}>
            <option value="all">{lang === 'en' ? 'All Risks' : 'सबै जोखिम'}</option>
            <option value="low">{t('risk.low')}</option>
            <option value="moderate">{t('risk.moderate')}</option>
            <option value="high">{t('risk.high')}</option>
            <option value="critical">{t('risk.critical')}</option>
          </select>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem' }}>
            <span className="syncing"><span className="syncing-dots"><span/><span/><span/></span></span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🏠</div>
            <p>{lang === 'en' ? 'No households match your search.' : 'कुनै घरपरिवार मेल खाएन।'}</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {filtered.map((h, i) => (
              <div key={h.id} className="card animate-in" style={{ animationDelay: `${i * 0.03}s` }}>
                <div className="flex items-center justify-between">
                  <div style={{ flex: 1 }}>
                    <div className="flex items-center gap-1" style={{ flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 700, fontFamily: 'var(--font-display)', color: 'var(--ink)' }}>
                        {h.head_of_household}
                      </span>
                      <RiskBadge risk={h.risk_level} score={h.latest_score ?? undefined} lang={lang} size="sm" />
                    </div>
                    <div className="text-xs text-muted mt-1">
                      {h.code} · {h.address} · {h.areas?.name}
                    </div>
                    <div className="text-xs mt-1" style={{ display: 'flex', gap: '1rem' }}>
                      <span style={{ color: statusColor[h.status] ?? 'var(--ink-soft)', fontWeight: 600 }}>
                        {statusLabel[h.status] ?? h.status}
                      </span>
                      {h.last_visit_at && (
                        <span className="text-muted">
                          🗓 {new Date(h.last_visit_at).toLocaleDateString()}
                        </span>
                      )}
                      {h.profiles?.full_name && (
                        <span className="text-muted">👤 {h.profiles.full_name}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <nav className="mobile-nav">
        <Link href="/supervisor">
          <svg fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg>
          {t('nav.dashboard')}
        </Link>
        <Link href="/supervisor/flagged">
          <svg fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9"/></svg>
          {t('nav.flagged')}
        </Link>
        <Link href="/supervisor/households" className="active">
          <svg fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
          {t('nav.households')}
        </Link>
      </nav>
    </div>
  )
}
