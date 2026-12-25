import { Camera, Sparkles } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { PhotoBoothProvider } from './context/PhotoBoothContext'
import HomePage from './pages/HomePage'
import LayoutPage from './pages/LayoutPage'
import BoothPage from './pages/BoothPage'
import EditorPage from './pages/EditorPage'
import ResultPage from './pages/ResultPage'

function PageScroll() {
  const { pathname, hash } = useLocation()
  const previousPath = useRef(null)
  useEffect(() => {
    const changedPage = previousPath.current !== null && pathname !== previousPath.current
    previousPath.current = pathname
    const heading = document.querySelector('main h1')
    document.title = heading && pathname !== '/' ? heading.textContent + ' | Little Moments' : 'Little Moments | Online Photobooth'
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
      if (heading && changedPage) {
        heading.tabIndex = -1
        heading.focus({ preventScroll: true })
      }
    }
  }, [pathname, hash])
  return null
}

export default function App() {
  return <PhotoBoothProvider>
    <PageScroll />
    <a className="skip-link" href="#main">Skip to content</a>
    <header className="site-header">
      <div className="wrap header-content">
        <Link className="brand" to="/" aria-label="Little Moments home"><span><Camera size={20} strokeWidth={2} /></span>little moments<span className="brand-period">.</span></Link>
        <nav aria-label="Main navigation">
          <Link className="desktop-nav" to="/#frames">Frames</Link>
          <Link className="desktop-nav" to="/#how-it-works">How it works</Link>
          <Link className="button button-outline nav-button" to="/layouts">Photo booth <Sparkles size={15} /></Link>
        </nav>
      </div>
    </header>
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/layouts" element={<LayoutPage />} />
      <Route path="/booth" element={<BoothPage />} />
      <Route path="/editor" element={<EditorPage />} />
      <Route path="/result" element={<ResultPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    <footer className="site-footer"><div className="wrap footer-content">
      <Link to="/" className="footer-brand">little moments.</Link><Link to="/#how-it-works">How it works</Link>
    </div></footer>
  </PhotoBoothProvider>
}
