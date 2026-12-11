import { useLayoutEffect } from 'react'
import { useMap } from 'react-leaflet'
import { observeElementSizes } from '../../utils/observeElementSizes'

// Mount inside MapContainer so the Leaflet instance exists before observing it.
export default function MapViewport() {
  const map = useMap()
  useLayoutEffect(() => {
    const container = map.getContainer()
    let frame
    let popup
    const updatePopup = () => {
      const compact = container.closest('.home')?.dataset.compactHeight === 'true'
      const top = container.getBoundingClientRect().top
      const controls = container.parentElement.querySelector('.map-controls')
      const zoom = container.querySelector('.leaflet-control-zoom')
      const search = container.parentElement.querySelector('.searchbar-input-row')
      const controlBottom = Math.max(controls?.getBoundingClientRect().bottom ?? top, zoom?.getBoundingClientRect().bottom ?? top) - top
      const padding = Math.max(compact ? 72 : 120, Math.ceil(controlBottom) + 12)
      container.parentElement.style.setProperty('--map-popup-reserve', `${padding + 64}px`)
      if (search) container.parentElement.style.setProperty('--map-search-reserve', `${Math.ceil(search.getBoundingClientRect().bottom - top) + 16}px`)
      if (popup?.isOpen()) {
        popup.options.autoPanPaddingTopLeft = [12, padding]
        popup.update()
      }
    }
    const onOpen = (event) => { popup = event.popup; updatePopup() }
    const onClose = () => { popup = null }
    map.on('popupopen', onOpen)
    map.on('popupclose', onClose)
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        container.parentElement.style.setProperty('--map-visible-height', `${container.clientHeight}px`)
        map.invalidateSize({ animate: false })
        updatePopup()
      })
    }
    const stopObserving = observeElementSizes([container], update)
    update()
    return () => {
      stopObserving()
      cancelAnimationFrame(frame)
      map.off('popupopen', onOpen)
      map.off('popupclose', onClose)
    }
  }, [map])
  return null
}
