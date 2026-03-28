'use client'
import { useI18n } from '@/lib/useI18n'
import { signOut } from '@/lib/auth'

interface Props {
  role?: 'chw' | 'supervisor'
  userName?: string
}

export default function Topbar({ role, userName }: Props) {
  const { t, lang, toggleLang } = useI18n()

  return (
    <>
      <div className="prayer-strip" />
      <nav className="topbar">
        <div className="topbar-brand">
          <span className="brand-dot" />
          {t('brand')}
          <span style={{ fontSize: '0.7rem', opacity: 0.5, fontFamily: 'var(--font-body)', fontWeight: 400, marginLeft: '0.25rem' }}>
            {t('tagline')}
          </span>
        </div>
        <div className="topbar-actions">
          {userName && (
            <span style={{ fontSize: '0.82rem', color: 'rgba(250,245,238,0.6)', display: 'none' }}
              className="hide-xs">
              {userName}
            </span>
          )}
          <div className="lang-toggle">
            <button className={lang === 'en' ? 'active' : ''} onClick={() => lang !== 'en' && toggleLang()}>EN</button>
            <button className={lang === 'ne' ? 'active' : ''} onClick={() => lang !== 'ne' && toggleLang()}>नेपाली</button>
          </div>
          <button className="btn btn-ghost" style={{ color: 'rgba(250,245,238,0.7)', fontSize: '0.82rem', padding: '0.3rem 0.6rem' }}
            onClick={signOut}>
            ↩ {t('nav.signOut')}
          </button>
        </div>
      </nav>
    </>
  )
}
