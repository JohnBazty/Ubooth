import { Camera, Sparkles } from 'lucide-react'
import { Component, lazy, Suspense, useEffect, useLayoutEffect, useRef } from 'react'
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

function BoothNavLink() {
  const { session, reset } = useSession()
  return <Link className="button button-outline nav-button" to="/layouts" aria-label="Photo booth"
    onClick={() => { if (session.mode === 'upload') reset() }}>
    <span className="nav-label-wide">Photo booth</span><span className="nav-label-small">Booth</span><Sparkles size={15} aria-hidden="true" />
  </Link>
}

function AccountNavigation() {
  const { user, configured, loading } = useAuth()
  const { reset } = useSession()
  const previousUser = useRef(null)
  const userId = user?.id ?? null

  useLayoutEffect(() => {
    if (loading) return
    if (previousUser.current && previousUser.current !== userId) reset()
    previousUser.current = userId
  }, [userId, loading, reset])

  if (!configured) return null
  return <Link className="button button-outline nav-button" to={user ? '/saved' : '/sign-in'} aria-label={user ? 'Saved strips' : 'Sign in'}>
    {user ? <><span className="nav-label-wide">Saved strips</span><span className="nav-label-small">Saved</span></> : 'Sign in'}
  </Link>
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
      document.title = pathname !== '/' ? heading.textContent + ' | Little Moments' : 'Little Moments | Online Photobooth'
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
        <Link className="brand" to="/" aria-label="Little Moments home">
          <span><Camera size={20} strokeWidth={2} aria-hidden="true" /></span>little moments<span className="brand-period">.</span>
        </Link>
        <nav aria-label="Main navigation">
          <Link className="desktop-nav" to="/#frames">Frames</Link>
          <Link className="desktop-nav" to="/#how-it-works">How it works</Link>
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
    <footer className="site-footer"><div className="wrap footer-content">
      <Link to="/" className="footer-brand">little moments.</Link><Link to="/#how-it-works">How it works</Link>
    </div></footer>
  </PhotoBoothProvider></AuthProvider>
}
