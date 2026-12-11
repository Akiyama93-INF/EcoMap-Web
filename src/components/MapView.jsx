import { surfaceTint } from "../utils/surfaceTint"
import PropTypes from 'prop-types'
// MapView — Fase 3
// Añadido sobre Fase 2:
//   - approximateLocation(): desplaza el marcador para categorías con applyPrivacy
//   - <Circle> de privacidad con radio variable según categoría
//   - Botón "Confirmar" en el popup del mapa (reportes colaborativos)
//   - Materiales aceptados visibles en popup de Punto ecológico
//   - Props nuevas: currentUserId, onConfirmReport
// Fix aplicado:
//   - mapRef + invalidateSize() al cambiar showReportForm (bug resolución mapa)
//   - externalLocation: pin azul sincronizado con selectedLocation de Home
// Actualizado:
//   - useTheme() directo: tiles oscuros sin depender de prop isDark
//   - CATEGORY_ICONS incluye CONTAMINATED_RIVER

import React, { useState, useCallback, useEffect, useRef } from 'react'
import {
  MapContainer, TileLayer, Marker, Popup,
  Circle, useMap, useMapEvents,
} from 'react-leaflet'
import L from 'leaflet'
import MapViewport from './map/MapViewport'
import useGeolocation from '../hooks/useGeolocation'
import useTheme from '../hooks/useTheme'
import MapControls from './map/MapControls'
import UserLocationMarker from './map/UserLocationMarker'
import MapFlyTo from './map/MapFlyTo'
import { getCategoryByName, CATEGORIES } from '../utils/categories'
import { approximateLocation, getPrivacyRadius } from '../utils/privacy'
import '../styles/components/MapView.css'

const EL_SALVADOR_CENTER = [13.7942, -88.8965]
const EL_SALVADOR_BOUNDS = [[12.8, -90.1], [14.8, -87.6]]

const INSA_CENTER = [13.9942, -89.5598]

// OSM sin API key — funciona en web y en APK (sin restricción de referer)
// Modo oscuro: misma URL + filtro CSS en .tiles-dark (ver MapView.css)
const OSM_URL         = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

const TILE_LIGHT = { url: OSM_URL, attribution: OSM_ATTRIBUTION }
const TILE_DARK  = { url: OSM_URL, attribution: OSM_ATTRIBUTION }

function createCategoryIcon(color, symbol) {
  return L.divIcon({
    className: '',
    html: `<div class="cat-marker" style="--marker-color:${color}">
      <span class="cat-marker-symbol">${symbol}</span>
      <div class="cat-marker-tail"></div>
    </div>`,
    iconSize: [36, 44],
    iconAnchor: [18, 44],
    popupAnchor: [0, -46],
  })
}

const CATEGORY_ICONS = Object.fromEntries(Object.values(CATEGORIES).map((cat) => [cat.id, createCategoryIcon(cat.mapColor || cat.color, cat.icon)]))
const DEFAULT_ICON  = createCategoryIcon('var(--category-unknown)', '📍')
const CLICKED_ICON  = createCategoryIcon('var(--location-color)', '📍')

function getIconForMarker(marker) {
  const cat = getCategoryByName(marker.category)
  return (cat && CATEGORY_ICONS[cat.id]) ? CATEGORY_ICONS[cat.id] : DEFAULT_ICON
}

function MapBounds({ onOutOfBounds }) {
  const map = useMap()

  useEffect(() => {
    map.setMaxBounds(EL_SALVADOR_BOUNDS)
    map.setMinZoom(8)
    map.setMaxZoom(18)
  }, [map])

  useMapEvents({
    drag() {
      const center = map.getCenter()
      const b = { minLat: 12.8, maxLat: 14.8, minLng: -90.1, maxLng: -87.6 }
      if (
        center.lat < b.minLat || center.lat > b.maxLat ||
        center.lng < b.minLng || center.lng > b.maxLng
      ) {
        onOutOfBounds?.()
      }
    }
  })

  return null
}

function MapClickHandler({ onMapClick }) {
  useMapEvents({
    click(e) { if (onMapClick) onMapClick({ lat: e.latlng.lat, lng: e.latlng.lng }) },
  })
  return null
}

function MarkerOpener({ markerId, markerRefs }) {
  const map = useMap()
  useEffect(() => {
    if (!markerId) return
    const inst = markerRefs.current[markerId]
    if (!inst) return
    const timer = setTimeout(() => inst.openPopup(), 700)
    return () => clearTimeout(timer)
  }, [markerId, markerRefs, map])
  return null
}

function MapView({
  scope = 'nacional',
  onMarkerPlace,
  onSearchFocus,
  markers,
  flyTarget,
  selectedMarkerId,
  currentUserId,
  onConfirmReport,
  showReportForm,
  isDark,
  // Nueva prop: ubicación actual del formulario (selectedLocation de Home)
  // Mantiene el pin azul sincronizado aunque la ubicación venga del GPS
  externalLocation,
}) {
  const { isDark: themeIsDark } = useTheme()
  const isDarkActive = themeIsDark ?? isDark

  const [clickedLocation, setClickedLocation]     = useState(null)
  const [internalFlyTarget, setInternalFlyTarget] = useState(null)
  const [outOfBoundsMsg, setOutOfBoundsMsg]       = useState(false)
  const activeFlyTarget = flyTarget || internalFlyTarget

  const {
    position: userPosition,
    loading: geoLoading,
    error: geoError,
    getCurrentPosition,
  } = useGeolocation()

  const markerRefs = useRef({})


  // Sincronizar pin azul con externalLocation (viene de Home.selectedLocation)
  // Esto cubre el caso donde la ubicación se actualiza por GPS desde el formulario
  useEffect(() => {
    if (externalLocation) {
      setClickedLocation(externalLocation)
    }
  }, [externalLocation])

  // Limpiar pin azul cuando se cierra el formulario
  useEffect(() => {
    if (!showReportForm) {
      setClickedLocation(null)
    }
  }, [showReportForm])

  const handleMapClick = useCallback((loc) => {
    if (!onMarkerPlace) return
    setClickedLocation(loc)
    if (onMarkerPlace) onMarkerPlace(loc)
  }, [onMarkerPlace])

  useEffect(() => {
    if (userPosition) setInternalFlyTarget({ lat: userPosition.lat, lng: userPosition.lng })
  }, [userPosition])

  const handleSearchSelect = useCallback(({ lat, lng }) => {
    setInternalFlyTarget({ lat, lng })
  }, [])

  const handleOutOfBounds = useCallback(() => {
    setOutOfBoundsMsg(true)
    setTimeout(() => setOutOfBoundsMsg(false), 2500)
  }, [])

  const tiles = isDarkActive ? TILE_DARK : TILE_LIGHT

  return (
    <div className="mapview-container">
      <MapControls
        onLocationSelect={handleSearchSelect}
        onSearchFocus={onSearchFocus}
        onMyLocation={getCurrentPosition}
        geoLoading={geoLoading}
        geoError={geoError}
        showReportForm={showReportForm}
      />

      {outOfBoundsMsg && (
        <div className="map-out-of-bounds">
          EcoMap solo opera en El Salvador.
        </div>
      )}

      <MapContainer
        center={scope === 'insa' ? INSA_CENTER : EL_SALVADOR_CENTER}
        zoom={scope === 'insa' ? 15 : 9}
        className="mapview"
        zoomControl={false}
      >
        {/* key fuerza remount del TileLayer al cambiar tema.
            crossOrigin="anonymous" es necesario en WebView de Android
            para que las imágenes de OSM carguen sin bloqueo CORS. */}
        <TileLayer
          key={isDarkActive ? 'dark' : 'light'}
          url={tiles.url}
          attribution={tiles.attribution}
          className={isDarkActive ? 'tiles-dark' : ''}
          crossOrigin="anonymous"
          maxZoom={18}
          minZoom={8}
          tileSize={256}
          keepBuffer={2}
        />

        <MapViewport />
        <MapBounds onOutOfBounds={handleOutOfBounds} />
        <MapFlyTo position={activeFlyTarget} zoom={14} />
        <MapClickHandler onMapClick={handleMapClick} />
        <UserLocationMarker position={userPosition} />
        <MarkerOpener markerId={selectedMarkerId} markerRefs={markerRefs} />

        {/* Pin azul — siempre refleja la ubicación real del reporte */}
        {clickedLocation && (
          <Marker position={[clickedLocation.lat, clickedLocation.lng]} icon={CLICKED_ICON}>
            <Popup>
              <div className="popup-content">
                <p className="popup-label">Ubicación seleccionada</p>
                <p>{clickedLocation.lat.toFixed(5)}, {clickedLocation.lng.toFixed(5)}</p>
              </div>
            </Popup>
          </Marker>
        )}

        {markers.map((marker) => {
          const cat         = getCategoryByName(marker.category)
          const displayPos  = cat?.applyPrivacy
            ? approximateLocation(marker)
            : { lat: marker.lat, lng: marker.lng }
          const circleRadiusM = getPrivacyRadius(marker)

          return (
            <React.Fragment key={marker.id}>
              {circleRadiusM > 0 && (
                <Circle
                  center={[displayPos.lat, displayPos.lng]}
                  radius={circleRadiusM}
                  pathOptions={{
                    color:       cat?.color ?? 'var(--category-unknown)',
                    fillColor:   cat?.color ?? 'var(--category-unknown)',
                    fillOpacity: 0.07,
                    weight:      1.5,
                    dashArray:   '5 5',
                  }}
                />
              )}

              <Marker
                position={[displayPos.lat, displayPos.lng]}
                icon={getIconForMarker(marker)}
                ref={(r) => { if (r) markerRefs.current[marker.id] = r }}
              >
                <Popup minWidth={230} autoPanPaddingTopLeft={[12, 120]} autoPanPaddingBottomRight={[12, 12]}>
                  <ReportPopupLeaflet
                    marker={marker}
                    cat={cat}
                    currentUserId={currentUserId}
                    onConfirmReport={onConfirmReport}
                  />
                </Popup>
              </Marker>
            </React.Fragment>
          )
        })}
      </MapContainer>

    </div>
  )
}

function ReportPopupLeaflet({ marker, cat, currentUserId, onConfirmReport }) {
  const color = cat?.color ?? 'var(--category-unknown)'

  const [localCount, setLocalCount]   = useState(marker.confirmationCount ?? 0)
  const [confirmed,  setConfirmed]    = useState(false)
  const [confirming, setConfirming]   = useState(false)
  const [confirmErr, setConfirmErr]   = useState(null)

  const alreadyConfirmed =
    confirmed ||
    (currentUserId && (marker.confirmations ?? []).includes(currentUserId))

  const isOwner = currentUserId && currentUserId === marker.userId

  const fecha = marker.createdAt?.toDate
    ? marker.createdAt.toDate().toLocaleDateString('es-SV', {
        day: '2-digit', month: 'short', year: 'numeric',
      })
    : 'Sin fecha'

  const handleConfirm = async () => {
    if (!currentUserId || alreadyConfirmed || confirming || isOwner) return
    setConfirming(true)
    setConfirmErr(null)
    try {
      await onConfirmReport(marker.id)
      setConfirmed(true)
      setLocalCount((c) => c + 1)
    } catch (err) {
      setConfirmErr('No se pudo confirmar')
    } finally {
      setConfirming(false)
    }
  }

  const descTruncada = marker.description && marker.description.length > 80
    ? marker.description.slice(0, 80).trimEnd() + '…'
    : marker.description

  return (
    <div className="popup-content popup-content--compact">
      {/* Encabezado: icono + categoría + imagen thumbnail */}
      <div className="popup-compact-header">
        <div className="popup-category-badge" style={{ backgroundColor: surfaceTint(color, 14, `var(--category-${cat?.id ?? "unknown"}-container, var(--surface-container))`), color }}>
          <span>{cat?.icon ?? '📍'}</span>
          <span>{marker.category}</span>
        </div>
        {marker.imageUrl && (
          <img src={marker.imageUrl} alt="" className="popup-thumb" />
        )}
      </div>

      {/* Descripción truncada */}
      {descTruncada && (
        <p className="popup-description popup-description--compact">{descTruncada}</p>
      )}

      {/* Meta en línea */}
      <div className="popup-meta popup-meta--compact">
        <span>👤 {marker.userName ?? 'Anónimo'}</span>
        <span>📅 {fecha}</span>
        {localCount > 0 && (
          <span className="popup-confirmations">✅ {localCount}</span>
        )}
      </div>

      {confirmErr && <p className="popup-confirm-err">{confirmErr}</p>}

      <div className="popup-actions">
        {currentUserId && !isOwner && (
          <button
            className={`popup-confirm-btn${alreadyConfirmed ? ' confirmed' : ''}`}
            onClick={handleConfirm}
            disabled={alreadyConfirmed || confirming}
            title={alreadyConfirmed ? 'Ya confirmaste este reporte' : 'Confirmar que sigue siendo válido'}
          >
            {confirming ? '...' : alreadyConfirmed ? '✅ Confirmado' : '👍 Confirmar'}
          </button>
        )}

        <button
          className="popup-details-btn"
          onClick={() =>
            window.dispatchEvent(new CustomEvent('ecomap:openReport', { detail: marker }))
          }
        >
          Ver detalles
        </button>
      </div>
    </div>
  )
}

export default MapView
MapBounds.propTypes = {
  onOutOfBounds: PropTypes.func,
}

MapClickHandler.propTypes = {
  onMapClick: PropTypes.func,
}

MarkerOpener.propTypes = {
  markerId: PropTypes.string,
  markerRefs: PropTypes.shape({ current: PropTypes.object }),
}

MapView.propTypes = {
  scope: PropTypes.oneOf(['nacional', 'insa']),
  onMarkerPlace: PropTypes.func,
  onSearchFocus: PropTypes.func,
  markers: PropTypes.arrayOf(PropTypes.object),
  flyTarget: PropTypes.shape({ lat: PropTypes.number, lng: PropTypes.number }),
  selectedMarkerId: PropTypes.string,
  currentUserId: PropTypes.string,
  onConfirmReport: PropTypes.func,
  showReportForm: PropTypes.bool,
  isDark: PropTypes.bool,
  externalLocation: PropTypes.shape({ lat: PropTypes.number, lng: PropTypes.number }),
}

ReportPopupLeaflet.propTypes = {
  marker: PropTypes.object,
  cat: PropTypes.object,
  currentUserId: PropTypes.string,
  onConfirmReport: PropTypes.func,
}
