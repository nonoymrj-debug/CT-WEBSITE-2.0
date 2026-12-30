import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { isThemeId, readThemePreference, saveThemePreference, THEMES, type ThemeId } from './theme'
import './App.css'

type SectionId = 'overview' | 'learning' | 'arcade' | 'classroom' | 'marketplace'

const sections: Array<{ id: SectionId; label: string; description: string }> = [
  { id: 'overview', label: 'Overview', description: 'Your Faraday Tech workspace' },
  { id: 'learning', label: 'Learning', description: 'Lessons and classroom quizzes' },
  { id: 'arcade', label: 'Arcade', description: 'Games, practice, and leaderboards' },
  { id: 'classroom', label: 'Classroom', description: 'Class activities and announcements' },
  { id: 'marketplace', label: 'Marketplace', description: 'School store and item listings' },
]

const featureCards: Array<{ id: Exclude<SectionId, 'overview'>; eyebrow: string; title: string; body: string; mark: string }> = [
  {
    id: 'learning',
    eyebrow: 'LEARN',
    title: 'Lessons that move with you',
    body: 'Find class lessons, videos, and quizzes in one place.',
    mark: '01',
  },
  {
    id: 'arcade',
    eyebrow: 'PLAY',
    title: 'Build skill through play',
    body: 'Explore coding challenges and classroom game modes.',
    mark: '02',
  },
  {
    id: 'classroom',
    eyebrow: 'CONNECT',
    title: 'Keep your class in sync',
    body: 'See announcements, activities, and progress tools.',
    mark: '03',
  },
  {
    id: 'marketplace',
    eyebrow: 'COLLECT',
    title: 'Make progress count',
    body: 'Visit the school store, auctions, and player rankings.',
    mark: '04',
  },
]

const sectionIcons: Record<SectionId, string> = {
  overview: 'M3 10.8 12 3l9 7.8V21h-6v-6H9v6H3z',
  learning: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21zm0 0V21m4-13h8m-8 4h8',
  arcade: 'M7 8h10a5 5 0 0 1 4.7 6.7l-.8 2.2a2.4 2.4 0 0 1-3.8 1l-2-1.7h-6l-2 1.7a2.4 2.4 0 0 1-3.8-1l-.8-2.2A5 5 0 0 1 7 8zm1 4v4m-2-2h4m6-1h.01M17 15h.01',
  classroom: 'M4 5h16v12H4zm4 16h8m-4-4v4m-5-12 5 3 5-3',
  marketplace: 'M4 8h16l-1.2 12H5.2zM3 8l2-5h14l2 5m-13 0a3 3 0 0 0 6 0m0 0a3 3 0 0 0 6 0',
}

function Icon({ section, className = '' }: { section: SectionId; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={sectionIcons[section]} />
    </svg>
  )
}

function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 44 44" role="img" aria-label="Faraday Tech">
      <path d="M22 2.5 39 12.25v19.5L22 41.5 5 31.75v-19.5L22 2.5Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M28.8 11.5H16.2l-5.1 9 5.1 9h12.6l5.1-9-5.1-9Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M24.7 14.4 18.5 22h4.2l-3.4 7.5 7.4-9h-4.5l2.5-6.1Z" fill="currentColor" />
    </svg>
  )
}

function App() {
  const [activeSection, setActiveSection] = useState<SectionId>('overview')
  const [activeTheme, setActiveTheme] = useState<ThemeId>(() => readThemePreference())
  const previousSection = useRef(activeSection)
  const activeSectionInfo = sections.find((section) => section.id === activeSection) ?? sections[0]
  const theme = THEMES[activeTheme]
  const legacyPortalUrl = new URL('../index.html', window.location.href).href
  const themeStyle = {
    '--color-background': theme.background,
    '--color-surface': theme.surface,
    '--color-raised': theme.raised,
    '--color-line': theme.line,
    '--color-text': theme.text,
    '--color-muted': theme.muted,
    '--color-primary': theme.primary,
    '--color-on-primary': theme.onPrimary,
    '--color-secondary': theme.secondary,
    '--color-glow': theme.glow,
  } as CSSProperties

  useEffect(() => {
    saveThemePreference(activeTheme)
  }, [activeTheme])

  useEffect(() => {
    if (previousSection.current !== activeSection) {
      const headingId = activeSection === 'overview' ? 'hero-title' : 'section-title'
      document.getElementById(headingId)?.focus()
    }
    previousSection.current = activeSection
  }, [activeSection])

  function handleThemeChange(value: string) {
    if (isThemeId(value)) setActiveTheme(value)
  }

  function openLegacyPortal() {
    window.open(legacyPortalUrl, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="app-shell" style={themeStyle} data-theme={activeTheme}>
      <aside className="sidebar" aria-label="Faraday Tech workspace">
        <a className="brand" href="#workspace-panel" onClick={() => setActiveSection('overview')} aria-label="Faraday Tech overview">
          <BrandMark />
          <span className="brand-copy">
            <strong>FARADAY</strong>
            <small>TECH · LEARN · PLAY</small>
          </span>
        </a>

        <div className="sidebar-caption">WORKSPACE</div>
        <nav className="section-nav" aria-label="Workspace sections">
          {sections.map((section) => (
            <button
              className={`nav-item${activeSection === section.id ? ' is-active' : ''}`}
              type="button"
              aria-current={activeSection === section.id ? 'page' : undefined}
              key={section.id}
              onClick={() => setActiveSection(section.id)}
            >
              <Icon section={section.id} className="nav-icon" />
              <span>{section.label}</span>
              {section.id === 'arcade' && <span className="nav-live-mark" aria-label="highlighted">●</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-spacer" />
        <div className="sidebar-status" aria-label="Migration preview status">
          <span className="status-led" />
          <span><strong>Preview mode</strong><small>No account data loaded</small></span>
        </div>
        <a className="legacy-link" href={legacyPortalUrl} target="_blank" rel="noopener noreferrer">
          <span className="legacy-link-mark" aria-hidden="true">↗</span>
          Open current portal
        </a>
        <div className="sidebar-footer">FARADAY TECH <span>·</span> PH</div>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <div className="breadcrumbs" aria-label="Breadcrumb">
            <span>FARADAY TECH</span><span className="breadcrumb-divider">/</span><strong>{activeSectionInfo.label}</strong>
          </div>
          <div className="topbar-actions">
            <label className="theme-control">
              <span className="theme-control-label">Interface theme</span>
              <span className="theme-select-wrap">
                <span className="theme-swatch" aria-hidden="true" />
                <select aria-label="Choose interface theme" value={activeTheme} onChange={(event) => handleThemeChange(event.currentTarget.value)}>
                  {Object.entries(THEMES).map(([id, option]) => <option key={id} value={id}>{option.name}</option>)}
                </select>
                <span className="select-chevron" aria-hidden="true">⌄</span>
              </span>
            </label>
            <span className="preview-pill"><span /> BUILD PREVIEW</span>
          </div>
        </header>

        <section
          className="page-content"
          id="workspace-panel"
          aria-labelledby={activeSection === 'overview' ? 'hero-title' : 'section-title'}
          tabIndex={0}
        >
          {activeSection === 'overview' ? (
            <>
              <div className="page-kicker"><span className="kicker-line" /> DIGITAL CLASSROOM <span className="kicker-dot">·</span> STUDENT WORKSPACE</div>
              <section className="hero-panel" aria-labelledby="hero-title">
                <div className="hero-copy">
                  <div className="hero-label"><span className="hero-label-icon">✦</span> YOUR LEARNING SPACE</div>
                  <h1 id="hero-title" tabIndex={-1}>Curiosity is your<br /><span>superpower.</span></h1>
                  <p>Learn something new, build a skill, and explore what you can create with Faraday Tech.</p>
                  <div className="hero-actions">
                    <button className="button button-primary" type="button" onClick={() => setActiveSection('arcade')}>
                      Explore the Arcade <span aria-hidden="true">→</span>
                    </button>
                    <button className="button button-quiet" type="button" onClick={openLegacyPortal}>
                      Open current portal <span aria-hidden="true">↗</span>
                    </button>
                  </div>
                </div>
                <div className="hero-orbit" aria-hidden="true">
                  <div className="orbit-ring orbit-ring-outer" />
                  <div className="orbit-ring orbit-ring-inner" />
                  <div className="orbit-core"><span>F</span><i /></div>
                  <span className="orbit-point orbit-point-a" />
                  <span className="orbit-point orbit-point-b" />
                  <span className="orbit-point orbit-point-c" />
                  <span className="orbit-label orbit-label-top">IDEAS IN MOTION</span>
                  <span className="orbit-label orbit-label-bottom">KEEP EXPLORING</span>
                </div>
                <div className="hero-grid" aria-hidden="true" />
              </section>

              <div className="section-heading">
                <div><div className="section-overline">YOUR WORKSPACE</div><h2>Where would you like to go?</h2></div>
                <span className="section-count">FOUR AREAS <span>·</span> ONE SPACE</span>
              </div>
              <div className="feature-grid">
                {featureCards.map((card) => (
                  <button className={`feature-card feature-card-${card.id}`} type="button" key={card.id} onClick={() => setActiveSection(card.id)}>
                    <span className="feature-topline"><span>{card.eyebrow}</span><span className="feature-mark">{card.mark}</span></span>
                    <span className="feature-icon"><Icon section={card.id} /></span>
                    <span className="feature-title">{card.title}</span>
                    <span className="feature-body">{card.body}</span>
                    <span className="feature-open">Open section <span aria-hidden="true">↗</span></span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <section className="migration-panel" aria-labelledby="section-title">
              <div className="page-kicker"><span className="kicker-line" /> FEATURE MIGRATION</div>
              <div className="migration-icon"><Icon section={activeSection} /></div>
              <div className="section-overline">{activeSectionInfo.label.toUpperCase()}</div>
              <h1 id="section-title" tabIndex={-1}>{activeSectionInfo.description}</h1>
              <p>This feature remains available in the current portal while its React version is prepared and checked against the existing behavior and account data.</p>
              <div className="migration-status"><span className="status-led" /><span>Current portal remains active</span></div>
              <button className="button button-primary" type="button" onClick={openLegacyPortal}>Continue in current portal <span aria-hidden="true">↗</span></button>
            </section>
          )}

          <footer className="page-footer">
            <span>DESIGNED TO HELP YOU LEARN, CREATE, AND PLAY.</span>
            <span><i className="footer-led" /> PREVIEW ONLY · NO LIVE ACCOUNT SESSION</span>
          </footer>
        </section>
      </main>
    </div>
  )
}

export default App
