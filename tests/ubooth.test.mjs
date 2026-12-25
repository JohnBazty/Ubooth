import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { defaultAdjustments, filters, photoFilter } from '../src/data/filters.js'
import { frameById, frames } from '../src/data/frames.js'
import { layoutById, layouts } from '../src/data/layouts.js'
import { applyPhotoFilters } from '../src/utils/canvasFilters.js'
import { validateSavedSessionRow } from '../src/lib/savedSessions.js'

describe('layouts and frames', () => {
  it('exposes the 7 expected layout IDs matching the database constraint', () => {
    assert.deepEqual(
      layouts.map(layout => layout.id),
      ['four', 'duo', 'triple', 'square', 'six', 'single', 'instant'],
    )
    for (const layout of layouts) {
      assert.ok(layout.count >= 1 && layout.count <= 6)
      assert.equal(layoutById(layout.id)?.id, layout.id)
    }
  })

  it('falls back to Classic White for unknown frame IDs and restricts Analog Film to vertical strips', () => {
    assert.equal(frameById('unknown-frame').id, 'classic-white')
    assert.deepEqual(frameById('analog-film').layouts, ['four', 'duo', 'triple'])
    assert.ok(frames.length >= 20)
  })
})

describe('filters and software canvas filter pipeline', () => {
  it('interpolates preset strength from neutral at 0% to full strength at 100%', () => {
    const bwZero = photoFilter({ filter: 'black-and-white', intensity: 0 }, defaultAdjustments)
    const bwHalf = photoFilter({ filter: 'black-and-white', intensity: 50 }, defaultAdjustments)
    const bwFull = photoFilter({ filter: 'black-and-white', intensity: 100 }, defaultAdjustments)
    assert.match(bwZero, /^grayscale\(0\)/)
    assert.match(bwHalf, /^grayscale\(0\.5\)/)
    assert.match(bwFull, /^grayscale\(1\)/)
    assert.ok(filters.some(filter => filter.id === 'disposable-camera'))
  })

  it('applies grayscale and brightness pixel transforms accurately', () => {
    const buffer = new Uint8ClampedArray([200, 100, 50, 255])
    const ctx = {
      getImageData: () => ({ data: buffer }),
      putImageData: () => {},
    }
    applyPhotoFilters(ctx, 1, 1, 'grayscale(1) brightness(100%) contrast(100%) saturate(100%) sepia(0%)')
    const expectedLuma = Math.round(0.2126 * 200 + 0.7152 * 100 + 0.0722 * 50)
    assert.equal(buffer[0], expectedLuma)
    assert.equal(buffer[1], expectedLuma)
    assert.equal(buffer[2], expectedLuma)
    assert.equal(buffer[3], 255)
  })
})

describe('saved session row validation', () => {
  const userId = 'user-123'
  const rowId = 'session-456'
  const validRow = {
    id: rowId,
    layout_key: 'duo',
    editor_state: {
      version: 1,
      frameId: 'classic-white',
      colors: { background: '', border: '#172b36' },
      stickers: [],
      text: { title: 'little moments.', message: '', date: false, font: 'DM Sans', size: 13, color: '' },
      adjustments: defaultAdjustments,
      date: 'Dec 25, 2026',
      photos: [
        { path: `${userId}/${rowId}/up-1/shot-1.jpg`, filter: 'original', intensity: 100, mirrored: false },
        { path: `${userId}/${rowId}/up-1/shot-2.jpg`, filter: 'warm-film', intensity: 80, mirrored: true },
      ],
    },
  }

  it('accepts a valid owner-scoped saved session row', () => {
    assert.equal(validateSavedSessionRow(userId, validRow), true)
  })

  it('rejects mismatched photo counts, unknown layouts, wrong owners, and path traversal', () => {
    assert.equal(validateSavedSessionRow(userId, { ...validRow, layout_key: 'four' }), false)
    assert.equal(validateSavedSessionRow(userId, { ...validRow, layout_key: 'invalid' }), false)
    assert.equal(validateSavedSessionRow('other-user', validRow), false)
    assert.equal(validateSavedSessionRow(userId, {
      ...validRow,
      editor_state: {
        ...validRow.editor_state,
        photos: [
          { path: `${userId}/${rowId}/../../other/shot-1.jpg`, filter: 'original', intensity: 100, mirrored: false },
          validRow.editor_state.photos[1],
        ],
      },
    }), false)
  })
})
