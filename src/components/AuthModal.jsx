import { useEffect, useId, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import AuthPanel from './AuthPanel'

export default function AuthModal() {
  const { authModalOpen, authModalMode, closeAuthModal, user, recovery } = useAuth()
  const dialogRef = useRef(null)
  const headingId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (authModalOpen && !dialog.open) dialog.showModal()
    if (!authModalOpen && dialog.open) dialog.close()
  }, [authModalOpen])

  useEffect(() => {
    if (authModalOpen && user && !recovery) closeAuthModal()
  }, [authModalOpen, user, recovery, closeAuthModal])

  return <dialog ref={dialogRef} className="auth-modal" aria-labelledby={headingId}
    onCancel={event => { event.preventDefault(); closeAuthModal() }}
    onClick={event => { if (event.target === dialogRef.current) closeAuthModal() }}>
    {authModalOpen && <AuthPanel initialMode={authModalMode} modal onClose={closeAuthModal}
      onAuthenticated={closeAuthModal} headingId={headingId} />}
  </dialog>
}
