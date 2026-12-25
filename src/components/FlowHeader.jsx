import { ArrowLeft, Check } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function FlowHeader({ step, upload, back, backLabel, title, description }) {
  const steps = upload ? ['Layout', 'Edit', 'Preview'] : ['Layout', 'Capture', 'Edit', 'Preview']
  const current = steps.indexOf(step)

  return <header className="flow-header">
    <div className="flow-meta">
      {back && <Link className="text-link flow-back" to={back}><ArrowLeft size={17} aria-hidden="true" /> {backLabel}</Link>}
      <ol className="flow-steps" aria-label="Photobooth progress">
        {steps.map((name, index) => <li key={name} aria-current={index === current ? 'step' : undefined}
          className={index < current ? 'step-complete' : undefined}>
          {index < current && <Check size={13} aria-hidden="true" />}<span>{name}</span>
        </li>)}
      </ol>
    </div>
    <div className="page-heading"><h1>{title}</h1>{description && <p>{description}</p>}</div>
  </header>
}
