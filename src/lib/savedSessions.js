import { supabase } from './supabase'
import { layoutById } from '../data/layouts'

const table = 'photobooth_sessions'
const pageSize = 24
const extensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
const maxOriginalBytes = 6 * 1024 * 1024
const bucket = () => supabase.storage.from('photobooth-photos')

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

export async function savePhotoSession(userId, draftId, session) {
  const { data: existing, error: lookupError } = await supabase.from(table)
    .select('id').eq('user_id', userId).eq('id', draftId).maybeSingle()
  if (lookupError) throw lookupError
  if (existing) return existing.id

  const layout = layoutById(session.layoutId)
  if (!layout || session.shots.length !== layout.count) throw new Error('Finish the strip before saving it.')
  const storage = bucket()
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
      photos.push({ path, filter: shot.filter, intensity: shot.intensity, mirrored: shot.mirrored })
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
  const query = supabase.from(table).select('id, layout_key, editor_state, created_at')
    .eq('user_id', userId).order('created_at', { ascending: false }).order('id', { ascending: false })
    .range(offset, offset + pageSize)
  const { data, error } = await (signal ? query.abortSignal(signal) : query)
  if (error) throw error
  return { rows: data.slice(0, pageSize), hasMore: data.length > pageSize }
}

export async function readPhotoSession(userId, row) {
  const { editor_state: state, layout_key: layoutId } = row
  const layout = layoutById(layoutId)
  const prefix = userId + '/' + row.id + '/'
  if (!layout || state?.version !== 1 || !Array.isArray(state.photos) || state.photos.length !== layout.count ||
      !state.text || !state.colors || !state.adjustments || !Array.isArray(state.stickers) ||
      state.photos.some(photo => typeof photo?.path !== 'string' || !photo.path.startsWith(prefix))) {
    throw new Error('This saved strip is incomplete or uses an unsupported format.')
  }

  const storage = bucket()
  const photos = await Promise.all(state.photos.map(async ({ path, ...settings }) => {
    const { data, error } = await storage.download(path)
    if (error || !data) throw new Error('A saved photo could not be loaded. Try again.')
    return { ...settings, blob: data }
  }))

  const { frameId, colors, stickers, text, adjustments, date } = state
  return { savedId: row.id, layoutId, frameId, colors, stickers, text, adjustments, date, photos }
}
