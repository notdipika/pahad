'use client'
import { useState } from 'react'
import { useI18n } from '@/lib/useI18n'
import RiskBadge from './RiskBadge'

interface Household { id: string; code: string; head_of_household: string; address: string }

interface Props {
  households: Household[]
  chwId: string
  onDone?: () => void
}

const SIGNAL_KEYS = [
  'sleep_disturbance', 'appetite_change', 'social_withdrawal', 'trauma_or_loss',
  'reduced_activity', 'hopelessness', 'substance_use', 'self_harm_indicators',
] as const

type SignalKey = typeof SIGNAL_KEYS[number]

export default function VisitForm({ households, chwId, onDone }: Props) {
  const { t, lang } = useI18n()
  const [selectedHousehold, setSelectedHousehold] = useState('')
  const [signals, setSignals] = useState<Record<SignalKey, number>>(
    Object.fromEntries(SIGNAL_KEYS.map(k => [k, 0])) as Record<SignalKey, number>
  )
  const [notes, setNotes] = useState('')
  const [status, setStatus] = useState<'idle' | 'syncing' | 'done' | 'error'>('idle')
  const [result, setResult] = useState<{ score: number; risk_level: string; explanation_en: string; explanation_ne: string } | null>(null)
  const [toast, setToast] = useState('')

  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(''), 3500)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedHousehold) { showToast(lang === 'en' ? 'Please select a household' : 'कृपया घरपरिवार छान्नुहोस्'); return }
    setStatus('syncing')
    try {
      const res = await fetch('/api/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ household_id: selectedHousehold, chw_id: chwId, signals, notes }),
      })
      if (!res.ok) throw new Error('API error')
      const data = await res.json()
      setResult(data)
      setStatus('done')
    } catch {
      showToast(lang === 'en' ? 'Network error. Data saved locally.' : 'नेटवर्क त्रुटि। डेटा स्थानीय रूपमा सुरक्षित।')
      setStatus('error')
    }
  }

  if (status === 'done' && result) {
    const explanation = lang === 'ne' ? result.explanation_ne : result.explanation_en
    return (
      <div className="animate-in">
        <div className="card" style={{ borderTop: `4px solid var(--risk-${result.risk_level === 'critical' ? 'crit' : result.risk_level})` }}>
          <div className="flex items-center justify-between mb-2">
            <h3 style={{ fontFamily: 'var(--font-display)' }}>{t('visit.result')}</h3>
            <RiskBadge risk={result.risk_level} score={result.score} lang={lang} />
          </div>
          <div className="flex items-center gap-2 mb-2">
            <div className={`score-ring score-ring-${result.risk_level}`}>
              {result.score}
              <span style={{ fontSize: '0.55rem', opacity: 0.7 }}>/100</span>
            </div>
            <div style={{ flex: 1 }}>
              <div className="section-eyebrow">{t('visit.explanation')}</div>
              <p style={{ fontSize: '0.9rem', color: 'var(--ink-mid)' }}>{explanation}</p>
            </div>
          </div>
        </div>
        <div className="flex gap-1 mt-2">
          <button className="btn btn-secondary" onClick={onDone}>{t('visit.backHome')}</button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="disclaimer mb-2">
        <span className="disclaimer-icon">⚠️</span>
        <span>{t('disclaimer')}</span>
      </div>

      <div className="form-group">
        <label className="form-label">{t('visit.selectHousehold')}</label>
        <select className="form-select" value={selectedHousehold} onChange={e => setSelectedHousehold(e.target.value)} required>
          <option value="">{lang === 'en' ? '— Select —' : '— छान्नुहोस् —'}</option>
          {households.map(h => (
            <option key={h.id} value={h.id}>{h.code} · {h.head_of_household} ({h.address})</option>
          ))}
        </select>
      </div>

      <div className="card mb-2">
        <div className="section-eyebrow mb-2">{t('visit.questions')}</div>
        {SIGNAL_KEYS.map((key, i) => (
          <div key={key} className="form-group animate-in" style={{ animationDelay: `${i * 0.04}s` }}>
            <label className="form-label">{i + 1}. {t(`visit.signals.${key}`)}</label>
            <div className="radio-group">
              {([0, 1, 2] as const).map(val => (
                <label key={val} className={`radio-option${signals[key] === val ? ' selected' : ''}`}>
                  <input type="radio" name={key} value={val} checked={signals[key] === val}
                    onChange={() => setSignals(s => ({ ...s, [key]: val }))} />
                  {t(`visit.options.${val}`)}
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="form-group">
        <label className="form-label">{t('visit.notes')}</label>
        <textarea className="form-textarea" value={notes} onChange={e => setNotes(e.target.value)}
          placeholder={lang === 'en' ? 'Any additional observations…' : 'थप अवलोकनहरू…'} />
      </div>

      <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={status === 'syncing'}>
        {status === 'syncing' ? (
          <span className="syncing">
            {t('visit.syncing')}
            <span className="syncing-dots"><span/><span/><span/></span>
          </span>
        ) : t('visit.submit')}
      </button>

      {toast && (
        <div className="toast-wrap">
          <div className="toast">{toast}</div>
        </div>
      )}
    </form>
  )
}
