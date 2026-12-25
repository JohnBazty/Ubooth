import { frameById } from '../data/frames'
import { photoFilter } from '../data/filters'

const fontFamilies = {
  'DM Sans': '"DM Sans Variable", sans-serif',
  'Playfair Display': '"Playfair Display Variable", Georgia, serif',
}

export function Photo({ shot, adjustments, alt = '', className = '', loading, fetchPriority }) {
  const zoom = Math.max(1, Number(shot.zoom ?? 1))
  const posX = shot.posX ?? 50
  const posY = shot.posY ?? 46
  const scaleX = (shot.mirrored ? -1 : 1) * zoom
  return <img className={'photo ' + className} src={shot.src} alt={alt} draggable="false"
    loading={loading} decoding="async" fetchPriority={fetchPriority}
    data-filter={shot.filter} data-intensity={shot.intensity ?? 100} data-zoom={zoom}
    style={{
      filter: photoFilter(shot, adjustments),
      scale: scaleX !== 1 || zoom !== 1 ? scaleX + ' ' + zoom : undefined,
      transformOrigin: posX + '% ' + posY + '%',
      objectPosition: posX + '% ' + posY + '%',
    }} />
}

export default function PhotoStrip({ layout, shots, frameId, colors, text, date, stickers = [], adjustments, onStickerDown, selectedSticker, onPhotoDown, selectedPhoto, imageLoading, priorityFirst }) {
  const frame = frameById(frameId)
  const style = {
    '--frame': colors?.background || frame.background,
    '--frame-accent': frame.accent,
    '--frame-ink': text?.color || frame.ink,
    '--photo-gap': (adjustments?.spacing ?? 7) + 'px',
    '--photo-radius': frame.radius + 'px',
    '--photo-border': Math.max(adjustments?.border ?? 0, frame.border) + 'px',
    '--photo-border-color': colors?.border || frame.accent,
    '--columns': layout.columns,
    '--shot-ratio': layout.ratio,
    '--strip-font': fontFamilies[text?.font ?? 'DM Sans'] ?? '"' + text.font + '"',
    '--strip-text-size': (text?.size ?? 13) + 'px',
  }

  return <div className={'strip pattern-' + frame.pattern + ' strip-' + layout.id} style={style}>
    <div className="strip-photos">
      {shots.slice(0, layout.count).map((shot, index) => {
        const disposable = shot.filter === 'disposable-camera'
        const movable = Boolean(onPhotoDown && shot.uploaded)
        return <div className={'strip-window' + (movable ? ' is-movable' : '') + (movable && selectedPhoto === index ? ' is-selected-photo' : '')}
          key={index} data-film={disposable ? 'disposable' : undefined}
          onPointerDown={movable ? event => onPhotoDown(event, index, shot) : undefined}
          style={disposable ? { '--film-strength': (shot.intensity ?? 100) / 100 } : undefined}>
          <Photo shot={shot} adjustments={adjustments} alt={'Photo ' + (index + 1)}
            loading={imageLoading} fetchPriority={priorityFirst && index === 0 ? 'high' : undefined} />
        </div>
      })}
    </div>
    <div className="strip-footer">
      <span className="strip-ornament" aria-hidden="true">{frame.ornament}</span>
      <span className="strip-title">{text?.title ?? 'little moments.'}</span>
      {text?.message && <small>{text.message}</small>}
      {text?.date && <small>{date}</small>}
    </div>
    {stickers.map(sticker => {
      const Sticker = onStickerDown ? 'button' : 'span'
      return <Sticker key={sticker.id} className={'placed-sticker' + (onStickerDown && selectedSticker === sticker.id ? ' selected' : '')}
        type={onStickerDown ? 'button' : undefined} aria-label={onStickerDown ? sticker.name : undefined}
        aria-hidden={onStickerDown ? undefined : true}
        onPointerDown={onStickerDown ? event => onStickerDown(event, sticker) : undefined}
        onClick={onStickerDown ? event => { if (event.detail === 0) onStickerDown(event, sticker) } : undefined}
        style={{
          left: sticker.x + '%',
          top: sticker.y + '%',
          fontSize: sticker.size,
          rotate: sticker.rotation + 'deg',
          color: sticker.color || undefined,
        }}>
        {sticker.symbol}
      </Sticker>
    })}
  </div>
}
