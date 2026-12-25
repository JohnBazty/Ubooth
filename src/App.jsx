import { Aperture, Bookmark, LogIn, Moon, Sun } from 'lucide-react'
import BrandMark from './components/BrandMark'
import AuthModal from './components/AuthModal'
import { Component, lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { PhotoBoothProvider, useSession } from './context/PhotoBoothContext'
import { AuthProvider, useAuth } from './context/AuthContext'
import HomePage from './pages/HomePage'
const LayoutPage = lazy(() => import('./pages/LayoutPage'))
const BoothPage = lazy(() => import('./pages/BoothPage'))
const EditorPage = lazy(() => import('./pages/EditorPage'))
const ResultPage = lazy(() => import('./pages/ResultPage'))
const SignInPage = lazy(() => import('./pages/SignInPage'))
const SavedPage = lazy(() => import('./pages/SavedPage'))

class RouteErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return <main id="main" className="wrap flow-page">
      <header className="page-heading"><h1>This page couldn’t load.</h1></header>
      <a className="button button-primary" href={window.location.href}>Reload page</a>
    </main>
  }
}

function ThemeToggle() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')

  function toggle() {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    document.documentElement.dataset.theme = next
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', next === 'dark' ? '#0E1920' : '#F1F6F4')
    try { localStorage.setItem('pose-cons-theme', next) } catch {}
  }

  return <button type="button" className="button button-outline theme-toggle"
    aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
    title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
    aria-pressed={theme === 'dark'}
    onClick={toggle}>
    {theme === 'dark'
      ? <Sun size={17} strokeWidth={1.9} aria-hidden="true" />
      : <Moon size={17} strokeWidth={1.9} aria-hidden="true" />}
  </button>
}

function BoothNavLink() {
  const { session, reset } = useSession()
  return <Link className="button button-outline nav-button" to="/layouts" aria-label="Open booth"
    onClick={() => { if (session.mode === 'upload') reset() }}>
    <Aperture size={16} strokeWidth={1.85} aria-hidden="true" /><span className="nav-label-wide">Open booth</span><span className="nav-label-small">Booth</span>
  </Link>
}

function AccountNavigation() {
  const { user, configured, loading, openAuthModal } = useAuth()
  const { reset } = useSession()
  const previousUser = useRef(null)
  const userId = user?.id ?? null

  useLayoutEffect(() => {
    if (loading) return
    if (previousUser.current && previousUser.current !== userId) reset()
    previousUser.current = userId
  }, [userId, loading, reset])

  if (!configured) return null
  if (user) {
    return <Link className="button button-outline nav-button" to="/saved" aria-label="Saved strips">
      <Bookmark size={16} strokeWidth={1.85} aria-hidden="true" /><span className="nav-label-wide">Saved strips</span><span className="nav-label-small">Saved</span>
    </Link>
  }
  return <button type="button" className="button button-outline nav-button" onClick={() => openAuthModal('sign-in')}>
    <LogIn size={16} strokeWidth={1.85} aria-hidden="true" /><span>Sign in</span>
  </button>
}

function PageScroll() {
  const { pathname, hash } = useLocation()
  const previousPath = useRef(null)
  useEffect(() => {
    const changedPage = previousPath.current !== null && pathname !== previousPath.current
    previousPath.current = pathname

    function syncHeading() {
      const heading = document.querySelector('main h1')
      if (!heading) return false
      document.title = pathname !== '/' ? heading.textContent + ' | Pose & Cons' : 'Pose & Cons | Online Photobooth'
      if (hash) {
        const target = document.getElementById(hash.slice(1))
        const focusTarget = target?.querySelector('h2') ?? target
        if (focusTarget) {
          focusTarget.tabIndex = -1
          focusTarget.focus({ preventScroll: true })
          target.scrollIntoView()
        }
      } else {
        window.scrollTo({ top: 0, behavior: 'instant' })
        if (changedPage) {
          heading.tabIndex = -1
          heading.focus({ preventScroll: true })
        }
      }
      return true
    }

    if (syncHeading()) return
    const root = document.getElementById('root')
    if (!root) return
    const observer = new MutationObserver(() => {
      if (syncHeading()) observer.disconnect()
    })
    observer.observe(root, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [pathname, hash])
  return null
}

export default function App() {
  const { pathname } = useLocation()
  return <AuthProvider><PhotoBoothProvider>
    <a className="skip-link" href="#main">Skip to content</a>
    <header className="site-header">
      <div className="wrap header-content">
        <Link className="brand" to="/" aria-label="Pose & Cons home">
          <BrandMark size={34} /><span>Pose <span className="brand-amp">&amp;</span> Cons</span>
        </Link>
        <nav aria-label="Main navigation">
          <Link className="desktop-nav" to="/#frames">Frames</Link>
          <Link className="desktop-nav" to="/#how-it-works">How it works</Link>
          <ThemeToggle />
          <BoothNavLink />
          <AccountNavigation />
        </nav>
      </div>
    </header>
    <PageScroll />
    <Suspense fallback={<main id="main" className="wrap flow-page"><p role="status">Loading…</p></main>}>
      <RouteErrorBoundary key={pathname}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/layouts" element={<LayoutPage />} />
          <Route path="/booth" element={<BoothPage />} />
          <Route path="/editor" element={<EditorPage />} />
          <Route path="/result" element={<ResultPage />} />
          <Route path="/sign-in" element={<SignInPage />} />
          <Route path="/saved" element={<SavedPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </RouteErrorBoundary>
    </Suspense>
    <AuthModal />
  </PhotoBoothProvider></AuthProvider>
}
