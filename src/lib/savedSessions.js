import { loadSupabase } from './supabase.js'
import { layoutById } from '../data/layouts.js'

const table = 'photobooth_sessions'
const pageSize = 24
const extensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
const maxOriginalBytes = 6 * 1024 * 1024

async function requireSupabase() {
  const client = await loadSupabase()
  if (!client) throw new Error('Account features are unavailable in this build.')
  return client
}

async function preparePhoto(src) {
  const response = await fetch(src)
  if (!response.ok) throw new Error('A photo could not be read. Reopen the strip and try again.')
  const original = await response.blob()
  if (extensions[original.type] && original.size <= maxOriginalBytes) return original

  const photo = new Image()
  const objectUrl = URL.createObjectURL(original)
  try {
    photo.src = objectUrl
    await photo.decode()
    const scale = Math.min(1, 1800 / Math.max(photo.naturalWidth, photo.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(photo.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(photo.naturalHeight * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('This browser could not prepare a photo for storage.')
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(photo, 0, 0, canvas.width, canvas.height)
    return await new Promise((resolve, reject) => canvas.toBlob(blob => {
      if (blob?.type === 'image/jpeg') resolve(blob)
      else reject(new Error('A photo could not be converted for storage.'))
    }, 'image/jpeg', .91))
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

export function validateSavedSessionRow(userId, row) {
  if (!row || typeof row !== 'object') return false
  const { editor_state: state, layout_key: layoutId } = row
  const layout = layoutById(layoutId)
  const prefix = userId + '/' + row.id + '/'
  return Boolean(
    layout &&
    state?.version === 1 &&
    Array.isArray(state.photos) &&
    state.photos.length === layout.count &&
    state.text && typeof state.text === 'object' &&
    state.colors && typeof state.colors === 'object' &&
    state.adjustments && typeof state.adjustments === 'object' &&
    Array.isArray(state.stickers) &&
    state.photos.every(photo => typeof photo?.path === 'string' && photo.path.startsWith(prefix) && !photo.path.includes('..')),
  )
}

export async function savePhotoSession(userId, draftId, session) {
  const supabase = await requireSupabase()
  const { data: existing, error: lookupError } = await supabase.from(table)
    .select('id').eq('user_id', userId).eq('id', draftId).maybeSingle()
  if (lookupError) throw lookupError
  if (existing) return existing.id

  const layout = layoutById(session.layoutId)
  if (!layout || session.shots.length !== layout.count) throw new Error('Finish the strip before saving it.')
  const storage = supabase.storage.from('photobooth-photos')
  const uploadId = crypto.randomUUID()
  const photos = []
  const uploaded = []
  try {
    for (const [index, shot] of session.shots.entries()) {
      const blob = await preparePhoto(shot.src)
      const path = userId + '/' + draftId + '/' + uploadId + '/shot-' + (index + 1) + '.' + extensions[blob.type]
      uploaded.push(path)
      const { error } = await storage.upload(path, blob, { contentType: blob.type })
      if (error) throw error
      photos.push({
        path,
        filter: shot.filter,
        intensity: shot.intensity,
        mirrored: shot.mirrored,
        uploaded: Boolean(shot.uploaded),
        posX: shot.posX ?? 50,
        posY: shot.posY ?? 46,
        zoom: shot.zoom ?? 1,
      })
    }
  } catch (error) {
    if (uploaded.length) await storage.remove(uploaded).catch(() => {})
    throw error
  }

  const { frameId, colors, stickers, text, adjustments, date } = session
  const { data, error } = await supabase.from(table).upsert({
    id: draftId,
    user_id: userId,
    layout_key: layout.id,
    editor_state: { version: 1, frameId, colors, stickers, text, adjustments, date, photos },
  }, { onConflict: 'id', ignoreDuplicates: true }).select('id')
  // If the response was lost after commit, a retry looks up the same ID before uploading again.
  // Keep the images after a database error because the insert may already have succeeded.
  if (error) throw error
  // A concurrent retry can publish its own upload set first. Only delete this attempt's unused files.
  if (!data?.length) await storage.remove(uploaded).catch(() => {})
  return draftId
}

export async function listPhotoSessions(userId, offset = 0, signal) {
  const supabase = await requireSupabase()
  const query = supabase.from(table).select('id, layout_key, editor_state, created_at')
    .eq('user_id', userId).order('created_at', { ascending: false }).order('id', { ascending: false })
    .range(offset, offset + pageSize)
  const { data, error } = await (signal ? query.abortSignal(signal) : query)
  if (error) throw error
  return { rows: data.slice(0, pageSize), hasMore: data.length > pageSize }
}

export async function readPhotoSession(userId, row) {
  if (!validateSavedSessionRow(userId, row)) {
    throw new Error('This saved strip is incomplete or uses an unsupported format.')
  }

  const supabase = await requireSupabase()
  const storage = supabase.storage.from('photobooth-photos')
  const { editor_state: state, layout_key: layoutId } = row
  const photos = await Promise.all(state.photos.map(async ({ path, ...settings }) => {
    const { data, error } = await storage.download(path)
    if (error || !data) throw new Error('A saved photo could not be loaded. Try again.')
    return { ...settings, blob: data }
  }))

  const { frameId, colors, stickers, text, adjustments, date } = state
  return { savedId: row.id, layoutId, frameId, colors, stickers, text, adjustments, date, photos }
}

export async function deletePhotoSession(userId, row) {
  const supabase = await requireSupabase()
  const { data, error } = await supabase.from(table)
    .delete().eq('user_id', userId).eq('id', row.id).select('id')
  if (error) throw error
  if (!data?.length) throw new Error('This strip could not be found. Refresh your library and try again.')

  const prefix = userId + '/' + row.id + '/'
  const paths = Array.isArray(row.editor_state?.photos)
    ? row.editor_state.photos
      .map(photo => photo?.path)
      .filter(path => typeof path === 'string' && path.startsWith(prefix) && !path.includes('..'))
    : []
  if (paths.length) {
    await supabase.storage.from('photobooth-photos').remove(paths).catch(() => {})
  }
}
