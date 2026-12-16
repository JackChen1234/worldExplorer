import maplibregl from 'maplibre-gl';
import type { BaseMapStyleId, MapNetworkMode } from '../types/map';
import { BASE_MAP_OPTIONS } from '../data/categories';

function tileToQuadKey(x: number, y: number, z: number): string {
  let quad = '';
  for (let i = z; i > 0; i--) {
    let digit = 0;
    const mask = 1 << (i - 1);
    if ((x & mask) !== 0) digit += 1;
    if ((y & mask) !== 0) digit += 2;
    quad += digit.toString();
  }
  return quad;
}

let bingProtocolRegistered = false;

export function ensureBingProtocol() {
  if (bingProtocolRegistered) return;
  bingProtocolRegistered = true;

  maplibregl.addProtocol('bing', async (params, abortController) => {
    const match = params.url.match(/^bing:\/\/aerial\/(\d+)\/(\d+)\/(\d+)$/);
    if (!match) {
      throw new Error(`Invalid bing tile URL: ${params.url}`);
    }
    const z = Number(match[1]);
    const x = Number(match[2]);
    const y = Number(match[3]);
    const quad = tileToQuadKey(x, y, z);
    const subdomain = (x + y) % 4;
    const url = `https://ecn.t${subdomain}.tiles.virtualearth.net/tiles/a${quad}.jpeg?g=14275`;

    const res = await fetch(url, { signal: abortController.signal });
    if (!res.ok) {
      throw new Error(`Bing tile error: ${res.status}`);
    }
    const data = await res.arrayBuffer();
    return { data };
  });
}

function buildChinaBaseStyleSpec(
  styleId: BaseMapStyleId
): maplibregl.StyleSpecification {
  if (styleId === 'satellite') {
    return {
      version: 8,
      sources: {
        'amap-satellite': {
          type: 'raster',
          tiles: [
            'https://webst01.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}',
            'https://webst02.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}',
            'https://webst03.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}',
            'https://webst04.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}',
          ],
          tileSize: 256,
          maxzoom: 18,
          attribution: '© 高德地图 AutoNavi',
        },
        'amap-roadnet': {
          type: 'raster',
          tiles: [
            'https://webst01.is.autonavi.com/appmaptile?style=8&x={x}&y={y}&z={z}',
            'https://webst02.is.autonavi.com/appmaptile?style=8&x={x}&y={y}&z={z}',
            'https://webst03.is.autonavi.com/appmaptile?style=8&x={x}&y={y}&z={z}',
            'https://webst04.is.autonavi.com/appmaptile?style=8&x={x}&y={y}&z={z}',
          ],
          tileSize: 256,
          maxzoom: 18,
        },
      },
      layers: [
        {
          id: 'amap-satellite-layer',
          type: 'raster',
          source: 'amap-satellite',
          minzoom: 0,
          maxzoom: 22,
          paint: {
            'raster-contrast': 0.06,
            'raster-saturation': -0.04,
          },
        },
        {
          id: 'amap-roadnet-layer',
          type: 'raster',
          source: 'amap-roadnet',
          minzoom: 3,
          maxzoom: 22,
          paint: { 'raster-opacity': 0.88 },
        },
      ],
    };
  }

  if (styleId === 'dark') {
    return {
      version: 8,
      sources: {
        'amap-dark': {
          type: 'raster',
          tiles: [
            'https://webrd01.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=2&style=8&x={x}&y={y}&z={z}',
            'https://webrd02.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=2&style=8&x={x}&y={y}&z={z}',
          ],
          tileSize: 256,
          maxzoom: 18,
          attribution: '© 高德地图 AutoNavi',
        },
      },
      layers: [
        {
          id: 'amap-dark-layer',
          type: 'raster',
          source: 'amap-dark',
          minzoom: 0,
          maxzoom: 22,
          paint: {
            'raster-brightness-max': 0.38,
            'raster-brightness-min': 0.04,
            'raster-saturation': -0.82,
            'raster-contrast': 0.25,
          },
        },
      ],
    };
  }

  // 3d-city & street 使用高德高清中文底图（国内秒开，含完整省市县与街道中文名）
  const styleParam = styleId === 'street' ? 8 : 7;
  return {
    version: 8,
    sources: {
      'amap-base': {
        type: 'raster',
        tiles: [
          `https://webrd01.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=2&style=${styleParam}&x={x}&y={y}&z={z}`,
          `https://webrd02.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=2&style=${styleParam}&x={x}&y={y}&z={z}`,
          `https://webrd03.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=2&style=${styleParam}&x={x}&y={y}&z={z}`,
          `https://webrd04.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=2&style=${styleParam}&x={x}&y={y}&z={z}`,
        ],
        tileSize: 256,
        maxzoom: 18,
        attribution: '© 高德地图 AutoNavi',
      },
    },
    layers: [
      {
        id: 'amap-base-layer',
        type: 'raster',
        source: 'amap-base',
        minzoom: 0,
        maxzoom: 22,
      },
    ],
  };
}

export function buildBaseStyleSpec(
  styleId: BaseMapStyleId,
  networkMode: MapNetworkMode = 'global'
): maplibregl.StyleSpecification {
  if (networkMode === 'cn') {
    return buildChinaBaseStyleSpec(styleId);
  }

  const opt =
    BASE_MAP_OPTIONS.find((item) => item.id === styleId) ?? BASE_MAP_OPTIONS[0];

  if (styleId === 'satellite') {
    ensureBingProtocol();
  }

  return {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {
      'raster-basemap': {
        type: 'raster',
        tiles: [
          styleId === 'satellite' ? 'bing://aerial/{z}/{x}/{y}' : opt.tileUrl,
        ],
        tileSize: 256,
        maxzoom: styleId === 'satellite' ? 19 : opt.maxzoom,
        attribution:
          styleId === 'satellite'
            ? '© Microsoft Bing Maps / Maxar · © OpenFreeMap'
            : '© Esri / ArcGIS Online · © OpenFreeMap',
      },
      openfreemap: {
        type: 'vector',
        url: 'https://tiles.openfreemap.org/planet',
      },
    },
    layers: [
      {
        id: 'raster-basemap-layer',
        type: 'raster',
        source: 'raster-basemap',
        minzoom: 0,
        maxzoom: 22,
        paint:
          styleId === 'satellite'
            ? {
                'raster-contrast': 0.08,
                'raster-saturation': -0.06,
              }
            : {},
      },
    ],
  };
}
