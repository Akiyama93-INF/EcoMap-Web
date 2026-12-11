import React, { useLayoutEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { clamp, getSheetStops, getNextPosition, resolveSheetPosition, SHEET_POSITIONS } from '../utils/bottomSheet'
import '../styles/components/BottomSheet.css'
import { observeElementSizes } from '../utils/observeElementSizes'

const POSITION_LABELS = { minimized: 'minimizado', medium: 'intermedio', expanded: 'expandido' }

// Non-modal. Only the handle owns a pointer gesture; content retains native scrolling.
export default function BottomSheet({ position, onPositionChange, count, title = 'Reportes del mapa', children }) {
  const sheetRef = useRef(null)
  const handleRef = useRef(null)
  const gesture = useRef(null)
  const suppressClick = useRef(false)
  const [stops, setStops] = useState(() => getSheetStops(600))
  const [dragHeight, setDragHeight] = useState(null)
  const [resizing, setResizing] = useState(true)

  useLayoutEffect(() => {
    const sheet = sheetRef.current
    const parent = sheet.parentElement
    let frame
    const measure = () => {
      const compactHeight = parent.closest('.home')?.dataset.compactHeight === 'true'
      const fontScale = Math.max(1, parseFloat(getComputedStyle(document.documentElement).fontSize) / 16)
      const next = getSheetStops(parent.clientHeight, Math.max(72, handleRef.current.offsetHeight), (compactHeight ? 84 : 144) * fontScale)
      // Resizing/orientation changes cancel capture and return to a stable position.
      const active = gesture.current
      gesture.current = null
      if (active) suppressClick.current = true
      if (active && handleRef.current.hasPointerCapture(active.id)) handleRef.current.releasePointerCapture(active.id)
      setDragHeight(null)
      setStops(next)
      setResizing(true)
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => setResizing(false))
    }
    const stopObserving = observeElementSizes([parent, handleRef.current], measure)
    measure()
    return () => { stopObserving(); cancelAnimationFrame(frame) }
  }, [])

  useLayoutEffect(() => {
    const parent = sheetRef.current.parentElement
    // The map uses the settled height only: no Leaflet relayout on each pointermove.
    parent.style.setProperty('--sheet-visible-height', `${stops[position]}px`)
    return () => parent.style.removeProperty('--sheet-visible-height')
  }, [position, stops])

  const start = (event) => {
    if (gesture.current || !event.isPrimary || event.button !== 0) return
    suppressClick.current = false
    gesture.current = {
      id: event.pointerId, startY: event.clientY, startHeight: stops[position],
      previousY: event.clientY, previousTime: event.timeStamp, velocity: 0,
      moved: false, position, height: stops[position],
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const move = (event) => {
    const drag = gesture.current
    if (!drag || drag.id !== event.pointerId) return
    const delta = drag.startY - event.clientY
    if (Math.abs(delta) > 6) drag.moved = true
    if (!drag.moved) return
    const elapsed = event.timeStamp - drag.previousTime
    if (elapsed > 0) drag.velocity = (drag.previousY - event.clientY) / elapsed
    drag.previousTime = event.timeStamp
    drag.previousY = event.clientY
    drag.height = clamp(drag.startHeight + delta, stops.minimized, stops.expanded)
    setDragHeight(drag.height)
  }

  const finish = (event, cancelled = false) => {
    const drag = gesture.current
    if (!drag || drag.id !== event.pointerId) return
    gesture.current = null
    suppressClick.current = drag.moved || cancelled
    const velocity = event.timeStamp - drag.previousTime > 100 ? 0 : drag.velocity
    if (drag.moved || cancelled) onPositionChange(resolveSheetPosition(drag.height, velocity, stops, cancelled ? drag.position : undefined))
    setDragHeight(null)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
  }

  const hidden = position === 'minimized' && dragHeight === null
  return (
    <aside ref={sheetRef} className={`eco-map-panel bottom-sheet${dragHeight !== null ? ' bottom-sheet--dragging' : ''}${resizing ? ' bottom-sheet--resizing' : ''}`}
      data-position={position} aria-label="Reportes y detalles" id="explore-sidebar"
      style={{ '--sheet-height': `${dragHeight ?? stops[position]}px`, '--sheet-max': `${stops.expanded}px`, '--sheet-header': `${stops.minimized}px` }}>
      <button ref={handleRef} type="button" className="bottom-sheet-handle"
        aria-label={`${title}, panel ${POSITION_LABELS[position]}. Desliza o pulsa para cambiar altura`}
        aria-expanded={!hidden} aria-controls="report-list-panel"
        onPointerDown={start} onPointerMove={move} onPointerUp={finish}
        onPointerCancel={(event) => finish(event, true)} onLostPointerCapture={(event) => finish(event, true)}
        onClick={(event) => {
          if (suppressClick.current && event.detail !== 0) { suppressClick.current = false; return }
          onPositionChange(position === 'expanded' ? 'minimized' : getNextPosition(position))
        }}
        onKeyDown={(event) => {
          const next = { ArrowUp: getNextPosition(position), ArrowDown: getNextPosition(position, -1), Home: 'minimized', End: 'expanded' }[event.key]
          if (next) { event.preventDefault(); onPositionChange(next) }
        }}>
        <span className="panel-grip" aria-hidden="true" />
        <span className="bottom-sheet-title">{title} {count != null && <span className="bottom-sheet-count">{count}</span>}</span>
        <span className="bottom-sheet-hint" aria-hidden="true">{hidden ? 'Desliza hacia arriba' : 'Desliza para ajustar'}</span>
      </button>
      <span className="sr-only" role="status">Panel {POSITION_LABELS[position]}</span>
      <div id="report-list-panel" className="sidebar-content" aria-hidden={hidden || undefined} inert={hidden ? '' : undefined}>
        {children}
      </div>
    </aside>
  )
}

BottomSheet.propTypes = {
  position: PropTypes.oneOf(SHEET_POSITIONS).isRequired,
  onPositionChange: PropTypes.func.isRequired,
  count: PropTypes.number,
  title: PropTypes.string,
  children: PropTypes.node,
}
