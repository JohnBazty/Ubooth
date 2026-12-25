import { ArrowDown, ArrowRight, Camera, Images, ScanLine, Sparkles, WandSparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import PhotoStrip, { Photo } from '../components/PhotoStrip'
import UploadButton from '../components/UploadButton'
import { filters } from '../data/filters'
import { frameById } from '../data/frames'
import { layoutById, samples } from '../data/layouts'
import { useSession } from '../context/PhotoBoothContext'

const featured = ['blue-checkered', 'pink-ribbon', 'analog-film', 'flower-garden']
const instructions = [
  [Camera, 'Strike a pose', 'Pick a layout and make a few faces, or add photos you already love.'],
  [WandSparkles, 'Make it yours', 'Set the mood with a frame, a film look, and a little decoration.'],
  [Images, 'See your strip', 'Preview your finished keepsake and go back to tweak the little things.'],
]

export default function HomePage() {
  const { reset } = useSession()
  const reduced = useReducedMotion()
  return <main id="main">
    <section className="hero wrap">
      <div className="hero-copy">
        <p className="eyebrow"><span className="eyebrow-dot" /> The little photo studio</p>
        <h1>Little moments,<br /><em>lasting memories.</em></h1>
        <p className="hero-description">A cozy online photobooth for silly faces, good friends, and the moments in between.</p>
        <div className="actions hero-actions">
          <Link to="/layouts" className="button button-primary" onClick={reset}><Camera size={19} /> Start Photobooth <ArrowRight size={17} /></Link>
          <UploadButton />
        </div>
        <a className="text-link hero-link" href="#how-it-works"><ArrowDown size={16} /> How it works</a>
      </div>
      <motion.div className="hero-art" initial={reduced ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .4 }}>
        <div className="art-grid" aria-hidden="true" />
        <div className="hero-strip hero-strip-back" aria-hidden="true">
          <PhotoStrip layout={layoutById('triple')} shots={[samples[4], samples[2], samples[5]]} frameId="analog-film" />
        </div>
        <div className="hero-strip hero-strip-front" aria-hidden="true">
          <PhotoStrip layout={layoutById('four')} shots={samples} frameId="classic-white" text={{ title: 'little moments.', size: 12 }} />
        </div>
        <Sparkles className="art-stars" size={52} strokeWidth={1.4} aria-hidden="true" />
        <span className="art-small-star" aria-hidden="true">✦</span>
        <div className="art-label"><ScanLine size={16} /> The four-cut</div>
      </motion.div>
    </section>
    <section className="section frame-section" id="frames">
      <div className="wrap">
        <div className="section-intro">
          <div><h2>Find your frame.</h2><p>From vintage film to a little scrapbook charm.</p></div>
          <Link className="text-link" to="/layouts">Try the frames <ArrowRight size={17} /></Link>
        </div>
        <div className="frame-showcase">
          {featured.map(id => {
            const frame = frameById(id)
            return <article className="feature-card" key={id}>
              <div className="feature-art"><PhotoStrip layout={layoutById('duo')} shots={samples} frameId={id} /></div>
              <div className="feature-label"><strong>{frame.name}</strong><span>{frame.category}</span></div>
            </article>
          })}
        </div>
      </div>
    </section>
    <section className="section wrap" id="filters">
      <div className="section-intro"><div><h2>A little film magic.</h2><p>One shot, a few different moods.</p></div></div>
      <div className="filter-showcase">
        {[filters[0], filters[1], filters[3], filters[11]].map(filter =>
          <figure key={filter.id}><Photo shot={{ ...samples[0], filter: filter.id }} alt={filter.name + ' photo preview'} /><figcaption>{filter.name}</figcaption></figure>
        )}
      </div>
    </section>
    <section className="section how-section" id="how-it-works">
      <div className="wrap"><h2>How it works.</h2><div className="steps">
        {instructions.map(([Icon, title, copy]) => <article key={title}><div className="step-icon"><Icon size={24} /></div><h3>{title}</h3><p>{copy}</p></article>)}
      </div></div>
    </section>
  </main>
}
