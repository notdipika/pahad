'use client'
import Link from 'next/link'
import RiskBadge from './RiskBadge'

interface Props {
  household: {
    id: string
    code: string
    address: string
    head_of_household: string
    risk_level: string
    latest_score: number | null
    last_visit_at: string | null
  }
  href: string
  lang?: 'en' | 'ne'
}

export default function HouseholdCard({ household: h, href, lang = 'en' }: Props) {
  const lastVisit = h.last_visit_at
    ? new Date(h.last_visit_at).toLocaleDateString('en-NP', { day: '2-digit', month: 'short', year: 'numeric' })
    : lang === 'en' ? 'Not visited yet' : 'अहिलेसम्म भ्रमण भएको छैन'

  return (
    <Link href={href} style={{ textDecoration: 'none' }}>
      <div className="card" style={{ cursor: 'pointer' }}>
        <div className="flex items-center justify-between mb-1">
          <div>
            <div style={{ fontWeight: 700, color: 'var(--ink)', fontFamily: 'var(--font-display)' }}>
              {h.head_of_household}
            </div>
            <div className="text-sm text-muted">{h.code} · {h.address}</div>
          </div>
          <RiskBadge risk={h.risk_level} score={h.latest_score ?? undefined} lang={lang} />
        </div>
        <div className="text-xs text-muted mt-1">
          {lang === 'en' ? 'Last visit: ' : 'अन्तिम भ्रमण: '}{lastVisit}
        </div>
      </div>
    </Link>
  )
}
