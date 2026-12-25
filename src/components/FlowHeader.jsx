import { ArrowLeft, Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSession } from '../context/PhotoBoothContext'
import { layoutById } from '../data/layouts'

const routes = {
  Layout: '/layouts',
  Capture: '/booth',
  Edit: '/editor',
  Preview: '/result',
}

export default function FlowHeader({ step, upload, back, backLabel, title, description }) {
  const { session } = useSession()
  const layout = layoutById(session.layoutId)
  const hasShots = Boolean(layout) && session.shots.length >= layout.count
  const steps = upload ? ['Layout', 'Edit', 'Preview'] : ['Layout', 'Capture', 'Edit', 'Preview']
  const current = steps.indexOf(step)

  function canVisit(name) {
    if (name === 'Layout') return true
    if (name === 'Capture') return Boolean(layout) && !upload
    return hasShots
  }

  return <header className="flow-header">
    <div className="flow-meta">
      {back && <Link className="text-link flow-back" to={back}><ArrowLeft size={17} aria-hidden="true" /> {backLabel}</Link>}
      <ol className="flow-steps" aria-label="Photobooth progress">
        {steps.map((name, index) => {
          const isCurrent = index === current
          const isComplete = index < current
          const reachable = !isCurrent && canVisit(name)
          const content = <>{isComplete && <Check size={13} strokeWidth={2.4} aria-hidden="true" />}<span>{name}</span></>
          return <li key={name} className={isComplete ? 'step-complete' : isCurrent ? 'step-current' : undefined}
            aria-current={isCurrent ? 'step' : undefined}>
            {reachable
              ? <Link to={routes[name]} className="flow-step-link">{content}</Link>
              : <span className="flow-step-label">{content}</span>}
          </li>
        })}
      </ol>
    </div>
    <div className="page-heading"><h1>{title}</h1>{description && <p>{description}</p>}</div>
  </header>
}
