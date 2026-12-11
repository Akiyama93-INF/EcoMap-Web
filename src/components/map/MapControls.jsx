import PropTypes from 'prop-types'
// Contenedor de controles del mapa: SearchBar y LocationButton
// Se renderiza sobre el mapa como overlay

import React from 'react'
import SearchBar from './SearchBar'
import LocationButton from './LocationButton'
import '../../styles/components/MapControls.css'

function MapControls({ onLocationSelect, onMyLocation, geoLoading, geoError, onSearchFocus }) {
  return (
    <div className="map-controls eco-map-search">
      <SearchBar onLocationSelect={onLocationSelect} onSearchFocus={onSearchFocus} />
      <LocationButton
        onClick={onMyLocation}
        loading={geoLoading}
        error={geoError}
      />
    </div>
  )
}

export default MapControls

MapControls.propTypes = {
  onLocationSelect: PropTypes.func,
  onSearchFocus: PropTypes.func,
  onMyLocation: PropTypes.func,
  geoLoading: PropTypes.bool,
  geoError: PropTypes.string,
}
