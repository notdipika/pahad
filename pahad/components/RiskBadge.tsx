'use client'

interface Props {
  risk: string
  score?: number
  lang?: 'en' | 'ne'
  size?: 'sm' | 'md'
}

const LABELS: Record<string, Record<string, string>> = {
  low:      { en: 'Low Risk',      ne: 'न्यून जोखिम' },
  moderate: { en: 'Moderate Risk', ne: 'मध्यम जोखिम' },
  high:     { en: 'High Risk',     ne: 'उच्च जोखिम' },
  critical: { en: 'Critical',      ne: 'अत्यावश्यक' },
}

const DOTS: Record<string, string> = {
  low: '🟢', moderate: '🟡', high: '🟠', critical: '🔴',
}

export default function RiskBadge({ risk, score, lang = 'en', size = 'md' }: Props) {
  const label = LABELS[risk]?.[lang] ?? risk
  const cls = `badge badge-${risk}${size === 'sm' ? ' text-xs' : ''}`
  return (
    <span className={cls}>
      {DOTS[risk]} {label}{score !== undefined ? ` (${score})` : ''}
    </span>
  )
}
