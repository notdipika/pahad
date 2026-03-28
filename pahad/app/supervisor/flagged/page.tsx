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
}

const STATUSES = ['active', 'referred', 'resolved']

export default function FlaggedPage() {
  const { t, lang } = useI18n()
  const supabase = createClient()
  const [households, setHouseholds] = useState<Household[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)
  const [toast, setToast] = useState('')

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('households')
        .select('id, code, head_of_household, address, risk_level, latest_score, status, last_visit_at, areas(name)')
        .in('risk_level', ['high', 'critical'])
        .order('latest_score', { ascending: false })
      setHouseholds((data as unknown as Household[]) ?? [])
      setLoading(false)
    }
    load()
  }, [])

  async function updateStatus(id: string, status: string) {
    setUpdating(id)
    const { error } = await supabase.from('households').update({ status }).eq('id', id)
    if (!error) {
      setHouseholds(prev => prev.map(h => h.id === id ? { ...h, status } : h))
      setToast(lang === 'en' ? 'Status updated' : 'स्थिति अद्यावधिक भयो')
      setTimeout(() => setToast(''), 2500)
    }
    setUpdating(null)
  }

  const statusLabel: Record<string, string> = {
    active: lang === 'en' ? 'Active' : 'सक्रिय',
    referred: lang === 'en' ? 'Referred' : 'रेफर गरिएको',
    resolved: lang === 'en' ? 'Resolved' : 'समाधान भयो',
  }
  const statusColor: Record<string, string> = {
    active: 'var(--crimson)', referred: 'var(--saffron)', resolved: 'var(--forest)'
  }

  return (
    <div className="page" style={{ paddingBottom: '5rem' }}>
      <Topbar role="supervisor" />
      <div className="container" style={{ paddingTop: '1.5rem' }}>
        <div className="flex items-center gap-1 mb-2">
          <Link href="/supervisor" className="btn btn-ghost" style={{ padding: '0.3rem 0.6rem' }}>←</Link>
          <h2 style={{ fontFamily: 'var(--font-display)' }}>{t('flagged.title')}</h2>
          {!loading && households.length > 0 && (
            <span className="badge badge-high" style={{ marginLeft: 'auto' }}>{households.length}</span>
          )}
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem' }}>
            <span className="syncing"><span className="syncing-dots"><span/><span/><span/></span></span>
          </div>
        ) : households.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">✅</div>
            <p style={{ color: 'var(--forest)', fontWeight: 600 }}>{t('flagged.empty')}</p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="table-wrap" style={{ display: 'none' }} id="flagged-table">
              <table>
                <thead>
                  <tr>
                    <th>{t('flagged.household')}</th>
                    <th>{t('flagged.area')}</th>
                    <th>{t('flagged.risk')}</th>
                    <th>{t('flagged.lastVisit')}</th>
                    <th>{t('flagged.status')}</th>
                    <th>{t('flagged.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {households.map(h => (
                    <tr key={h.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{h.head_of_household}</div>
                        <div className="text-xs text-muted">{h.code} · {h.address}</div>
                      </td>
                      <td className="text-sm">{h.areas?.name ?? '—'}</td>
                      <td><RiskBadge risk={h.risk_level} score={h.latest_score ?? undefined} lang={lang} size="sm" /></td>
                      <td className="text-sm text-muted">{h.last_visit_at ? new Date(h.last_visit_at).toLocaleDateString() : '—'}</td>
                      <td>
                        <span style={{ fontWeight: 700, color: statusColor[h.status] ?? 'var(--ink-soft)', fontSize: '0.85rem' }}>
                          {statusLabel[h.status] ?? h.status}
                        </span>
                      </td>
                      <td>
                        <select
                          value={h.status}
                          onChange={e => updateStatus(h.id, e.target.value)}
                          disabled={updating === h.id}
                          style={{ padding: '0.3rem 0.5rem', borderRadius: '6px', border: '1.5px solid var(--parchment-dark)', fontSize: '0.82rem', cursor: 'pointer' }}
                        >
                          {STATUSES.map(s => <option key={s} value={s}>{statusLabel[s]}</option>)}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {households.map((h, i) => (
                <div key={h.id} className="card animate-in" style={{
                  animationDelay: `${i * 0.04}s`,
                  borderLeft: `4px solid ${h.risk_level === 'critical' ? 'var(--risk-crit, #6B0F1A)' : 'var(--risk-high)'}`
                }}>
                  <div className="flex items-center justify-between mb-1">
                    <div>
                      <div style={{ fontWeight: 700, fontFamily: 'var(--font-display)', color: 'var(--ink)' }}>
                        {h.head_of_household}
                      </div>
                      <div className="text-xs text-muted">{h.code} · {h.address} · {h.areas?.name}</div>
                    </div>
                    <RiskBadge risk={h.risk_level} score={h.latest_score ?? undefined} lang={lang} size="sm" />
                  </div>
                  <div className="flex items-center justify-between mt-1" style={{ gap: '0.5rem', flexWrap: 'wrap' }}>
                    <div className="text-xs text-muted">
                      🗓 {h.last_visit_at ? new Date(h.last_visit_at).toLocaleDateString() : '—'}
                      &nbsp;·&nbsp;
                      <span style={{ fontWeight: 700, color: statusColor[h.status] }}>{statusLabel[h.status] ?? h.status}</span>
                    </div>
                    <select
                      value={h.status}
                      onChange={e => updateStatus(h.id, e.target.value)}
                      disabled={updating === h.id}
                      style={{
                        padding: '0.3rem 0.6rem', borderRadius: '6px',
                        border: '1.5px solid var(--parchment-dark)',
                        fontSize: '0.82rem', cursor: 'pointer', background: 'var(--parchment)'
                      }}
                    >
                      {STATUSES.map(s => <option key={s} value={s}>{statusLabel[s]}</option>)}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {toast && (
        <div className="toast-wrap">
          <div className="toast success">{toast}</div>
        </div>
      )}

      <nav className="mobile-nav">
        <Link href="/supervisor">
          <svg fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg>
          {t('nav.dashboard')}
        </Link>
        <Link href="/supervisor/flagged" className="active">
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
