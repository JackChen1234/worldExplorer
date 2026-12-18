import maplibregl from 'maplibre-gl';
import type {
  BaseMapStyleId,
  MapEntity,
  MapNetworkMode,
  MeasureMode,
  OverlayLayersState,
  SavedPlace,
  UserLocation,
} from '../../types/map';
import { BASE_MAP_OPTIONS } from '../../data/categories';

export interface MapSyncState {
  baseStyle: BaseMapStyleId;
  networkMode: MapNetworkMode;
  overlays: OverlayLayersState;
  entities: MapEntity[];
  selectedEntity: MapEntity | null;
  selectedStateName: string | null;
  matchupOpponent: MapEntity | null;
  savedPlaces: SavedPlace[];
  showFavoritesRoute: boolean;
  userLocation: UserLocation | null;
  measureMode: MeasureMode;
  measurePoints: Array<[number, number]>;
}

/** 根据底图 ID 判断当前是否为深色底图 */
export function isDarkBaseStyle(baseStyle: BaseMapStyleId): boolean {
  return BASE_MAP_OPTIONS.find((b) => b.id === baseStyle)?.isDark ?? false;
}

/** 幂等切换指定 MapLibre 图层的可见性 */
export function setVisibility(
  map: maplibregl.Map,
  layerId: string,
  visible: boolean
) {
  if (map.getLayer(layerId)) {
    map.setLayoutProperty(layerId, 'visibility', visible ? 'visible' : 'none');
  }
}
