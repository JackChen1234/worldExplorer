import maplibregl from 'maplibre-gl';
import { isDarkBaseStyle, type MapSyncState } from './layers/shared';
import { syncBoundariesAnd3D } from './layers/boundaries';
import { syncFlagsRegionsAndCities } from './layers/flagsAndRegions';
import {
  syncEntitiesAndMatchup,
  syncSavedPlacesAndRoute,
} from './layers/entities';
import { syncGeoAndWeather } from './layers/geoAndWeather';
import { syncLocationAndMeasure } from './layers/measureAndLocation';

export type { MapSyncState };
export {
  isDarkBaseStyle,
  syncBoundariesAnd3D,
  syncFlagsRegionsAndCities,
  syncEntitiesAndMatchup,
  syncSavedPlacesAndRoute,
  syncGeoAndWeather,
  syncLocationAndMeasure,
};

/**
 * 幂等全量重建所有自定义业务图层（用于初次加载及 map.setStyle 底图切换后的 style.load 回调）
 */
export async function syncAllMapLayers(
  map: maplibregl.Map,
  state: MapSyncState
): Promise<void> {
  if (!map.getStyle()) return;

  const isDark = isDarkBaseStyle(state.baseStyle);

  syncBoundariesAnd3D(
    map,
    state.baseStyle,
    state.overlays,
    isDark,
    state.selectedStateName
  );
  syncFlagsRegionsAndCities(map, state.overlays, isDark, state.networkMode);
  syncEntitiesAndMatchup(
    map,
    state.overlays,
    state.entities,
    state.selectedEntity,
    state.matchupOpponent,
    isDark
  );
  syncSavedPlacesAndRoute(map, state.savedPlaces, state.showFavoritesRoute, isDark);
  syncLocationAndMeasure(
    map,
    state.userLocation,
    state.measureMode,
    state.measurePoints
  );
  await syncGeoAndWeather(map, state.overlays, isDark);
}
