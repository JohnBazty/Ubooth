const url = import.meta.env?.VITE_SUPABASE_URL
const key = import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY

export const supabaseConfigured = Boolean(url && key?.startsWith('sb_publishable_'))

function projectRef() {
  try {
    return new URL(url).hostname.split('.')[0]
  } catch {
    return ''
  }
}

export function hasStoredAuthSession() {
  if (!supabaseConfigured || typeof window === 'undefined') return false
  const callbackText = window.location.search + window.location.hash
  if (/(?:access_token|refresh_token|code|error|type=recovery)=/.test(callbackText)) return true
  const ref = projectRef()
  if (!ref) return false
  try {
    return Boolean(window.localStorage.getItem('sb-' + ref + '-auth-token'))
  } catch {
    return false
  }
}

let clientPromise = null

export function loadSupabase() {
  if (!supabaseConfigured) return Promise.resolve(null)
  clientPromise ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(url, key))
  return clientPromise
}
