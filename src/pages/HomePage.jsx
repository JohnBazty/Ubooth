import { ArrowDown, ArrowRight, Camera, Images, Sparkles, WandSparkles } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import PhotoStrip, { Photo } from '../components/PhotoStrip'
import UploadButton from '../components/UploadButton'
import { filters } from '../data/filters'
import { frameById } from '../data/frames'
import { layoutById, samples } from '../data/layouts'
import { useSession } from '../context/PhotoBoothContext'
import './home.css'

const featured = ['blue-checkered', 'pink-ribbon', 'analog-film', 'flower-garden']
const filmLooks = filters.filter(({ id }) => ['original', 'black-and-white', 'warm-film', '2000s-digicam'].includes(id))
const instructions = [
  [Camera, 'Strike a pose', 'Pick a layout and take a few shots, or upload photos you already love.'],
  [WandSparkles, 'Make it yours', 'Add a frame, a film look, and a little decoration.'],
  [Images, 'See your strip', 'Preview your keepsake and go back to tweak the little things.'],
]

function FilmPreview() {
  const [look, setLook] = useState(filmLooks[2])
  return <section className="wrap film-section" id="filters" aria-labelledby="film-title">
    <div className="film-copy">
      <h2 id="film-title">A little film magic.</h2>
      <p>Try a film filter on the same photo and see how the mood changes.</p>
      <div className="film-choices" role="group" aria-label="Preview a film filter">
        {filmLooks.map(filter => <button type="button" key={filter.id} aria-pressed={look.id === filter.id}
          onClick={() => setLook(filter)}>{filter.name}</button>)}
      </div>
    </div>
    <figure className="film-photo">
      <Photo shot={{ ...samples[2], filter: look.id }} alt="Two friends making a heart with their hands" />
      <figcaption aria-live="polite">{look.name}</figcaption>
    </figure>
  </section>
}

export default function HomePage() {
  const { reset } = useSession()
  const reduced = useReducedMotion()
  return <main id="main" className="landing">
    <section className="hero wrap" aria-labelledby="home-title">
      <div className="hero-copy">
        <h1 id="home-title">Little moments,<br /><em>lasting memories.</em></h1>
        <p className="hero-description">A cozy online photobooth for silly faces, good friends, and the moments in between.</p>
        <div className="actions hero-actions">
          <Link to="/layouts" className="button button-primary" onClick={reset}><Camera size={19} /> Start Photobooth <ArrowRight size={17} /></Link>
          <UploadButton startNew />
        </div>
        <Link className="text-link hero-link" to="/#how-it-works"><ArrowDown size={16} /> How it works</Link>
      </div>
      <motion.figure className="hero-art" initial={reduced ? false : { y: 8 }} animate={{ y: 0 }} transition={{ duration: .36, ease: 'easeOut' }}>
        <div className="hero-prints" aria-hidden="true">
          <div className="hero-strip hero-strip-back">
            <PhotoStrip layout={layoutById('triple')} shots={[samples[4], samples[2], samples[5]]} frameId="blue-checkered" />
          </div>
          <div className="hero-strip hero-strip-front">
            <PhotoStrip layout={layoutById('four')} shots={samples} frameId="classic-white" text={{ title: 'little moments.', size: 12 }} />
          </div>
          <Sparkles className="art-stars" size={44} strokeWidth={1.35} />
        </div>
        <figcaption className="art-label">Classic four-cut · Sample session</figcaption>
      </motion.figure>
    </section>

    <section className="how-section" id="how-it-works" aria-labelledby="how-title">
      <div className="wrap how-content">
        <h2 id="how-title">How it works.</h2>
        <ol className="landing-steps">
          {instructions.map(([Icon, title, copy]) => <li key={title}>
            <span className="step-icon"><Icon size={19} aria-hidden="true" /></span>
            <div><h3>{title}</h3><p>{copy}</p></div>
          </li>)}
        </ol>
      </div>
    </section>

    <section className="wrap frame-section" id="frames" aria-labelledby="frames-title">
      <div className="section-intro">
        <h2 id="frames-title">Find your frame.</h2>
        <p>From vintage film to a little scrapbook charm. Pick a frame to start your strip.</p>
      </div>
      <div className="frame-showcase">
        {featured.map((id, index) => {
          const frame = frameById(id)
          return <Link to={'/layouts?frame=' + id} className="feature-card" key={id} onClick={reset}>
            <div className="feature-art" aria-hidden="true">
              <PhotoStrip layout={layoutById('duo')} shots={[samples[index], samples[index + 2]]} frameId={id} />
            </div>
            <div className="feature-label">
              <span><strong>{frame.name}</strong><small>{frame.category}</small></span>
              <ArrowRight size={18} aria-hidden="true" />
            </div>
          </Link>
        })}
      </div>
    </section>

    <FilmPreview />
  </main>
}
