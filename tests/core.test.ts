import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createArcGeoJSON,
  getDayNightTerminatorGeoJSON,
  getDistanceKm,
  getNearbyEntities,
  getPolygonAreaKm2,
  getSharedVenueEntities,
} from '../src/utils/geo';
import {
  getStateLocalTime,
  getTimezoneDiffText,
  getTimezoneOffsetMinutes,
} from '../src/utils/timezone';
import { wmoCodeToZh } from '../src/services/weatherService';
import {
  formatSalaryUsd,
  resolveEspnLeaguePath,
  resolveEspnTeamAbbr,
  translateInjuryStatus,
} from '../src/services/sportsService';
import { buildExtratagsFallbackSummary } from '../src/services/geocodeService';
import { ENTITY_BY_ID, MAP_ENTITIES } from '../src/data/entities';
import type { MapEntity } from '../src/types/map';

const SAMPLE_ENTITIES: MapEntity[] = [
  {
    id: 'nba-lal',
    nameZh: '洛杉矶湖人',
    nameEn: 'Los Angeles Lakers',
    shortName: 'LAL',
    category: 'nba',
    subCategory: 'NBA',
    city: 'Los Angeles',
    state: 'California',
    stateCode: 'CA',
    lat: 34.043,
    lng: -118.2673,
    venueOrHQ: 'Crypto.com Arena',
    founded: 1947,
    highlight: '17 次总冠军',
    description: 'NBA 传统豪门',
    color: '#552583',
  },
  {
    id: 'nhl-lak',
    nameZh: '洛杉矶国王',
    nameEn: 'Los Angeles Kings',
    shortName: 'LAK',
    category: 'nhl',
    subCategory: 'NHL',
    city: 'Los Angeles',
    state: 'California',
    stateCode: 'CA',
    lat: 34.043,
    lng: -118.2673,
    venueOrHQ: 'Crypto.com Arena',
    founded: 1967,
    highlight: '2 次斯坦利杯',
    description: '共用同座球馆',
    color: '#111827',
  },
  {
    id: 'nba-nyk',
    nameZh: '纽约尼克斯',
    nameEn: 'New York Knicks',
    shortName: 'NYK',
    category: 'nba',
    subCategory: 'NBA',
    city: 'New York',
    state: 'New York',
    stateCode: 'NY',
    lat: 40.7505,
    lng: -73.9934,
    venueOrHQ: 'Madison Square Garden',
    founded: 1946,
    highlight: '麦迪逊广场花园',
    description: '东部豪门',
    color: '#006bb6',
  },
];

test('geo.getDistanceKm 计算北京到上海大圆距离精度合理', () => {
  const km = getDistanceKm(39.9042, 116.4074, 31.2304, 121.4737);
  assert.ok(km > 1050 && km < 1090, `预期约 1068 km，实际为 ${km}`);
  assert.equal(getDistanceKm(0, 0, 0, 0), 0);
});

test('geo.getPolygonAreaKm2 少于 3 点返回 0，赤道 1°×1° 面积约 12,300 km²', () => {
  assert.equal(getPolygonAreaKm2([[0, 0], [1, 0]]), 0);
  const area = getPolygonAreaKm2([
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ]);
  assert.ok(area > 12000 && area < 12600, `预期约 12364 km²，实际为 ${area}`);
});

test('geo.getNearbyEntities 与 getSharedVenueEntities 准确筛选同城与同场馆实体', () => {
  const shared = getSharedVenueEntities(SAMPLE_ENTITIES[0], SAMPLE_ENTITIES);
  assert.deepEqual(
    shared.map((e) => e.id),
    ['nhl-lak']
  );

  const nearby = getNearbyEntities(SAMPLE_ENTITIES[0], SAMPLE_ENTITIES, 55, 6);
  assert.equal(nearby.length, 1);
  assert.equal(nearby[0].entity.id, 'nhl-lak');
  assert.equal(nearby[0].distanceKm, 0);
});

test('geo.createArcGeoJSON 与 getDayNightTerminatorGeoJSON 输出合法 GeoJSON 结构', () => {
  const arc = createArcGeoJSON([-118.2673, 34.043], [-73.9934, 40.7505], 16);
  assert.equal(arc.geometry.type, 'LineString');
  assert.equal(arc.geometry.coordinates.length, 17);

  const terminator = getDayNightTerminatorGeoJSON(new Date('2026-06-21T12:00:00Z'));
  assert.equal(terminator.type, 'FeatureCollection');
  assert.equal(terminator.features.length, 1);
  assert.equal(terminator.features[0].geometry.type, 'Polygon');
});

test('timezone 工具函数正确解析时区偏移与两地时差', () => {
  const cnOffset = getTimezoneOffsetMinutes('CN', 116.4);
  assert.equal(cnOffset, 480);

  const localTime = getStateLocalTime('CN', 116.4);
  assert.ok(localTime.timeText.includes(':'));
  assert.ok(localTime.labelZh.includes('北京'));

  const sameDiff = getTimezoneDiffText('CA', -118.2, 'CA', -122.4);
  assert.equal(sameDiff, '无时差');

  const laToNy = getTimezoneDiffText('CA', -118.2, 'NY', -74.0);
  assert.equal(laToNy, '对方快 +3h');
});

test('weatherService.wmoCodeToZh 与 sportsService 辅助函数正确映射', () => {
  assert.deepEqual(wmoCodeToZh(0), { labelZh: '晴朗', emoji: '☀️' });
  assert.equal(wmoCodeToZh(95).labelZh, '雷暴');

  assert.equal(resolveEspnLeaguePath('nba'), 'basketball/nba');
  assert.equal(resolveEspnLeaguePath('football', 'fb-laliga-rm'), 'soccer/esp.1');
  assert.equal(resolveEspnLeaguePath('football', 'fb-bundes-bayern'), 'soccer/ger.1');
  assert.equal(resolveEspnLeaguePath('company'), null);

  assert.equal(resolveEspnTeamAbbr({ id: 'nba-gsw', shortName: 'GSW' }), 'gs');
  assert.equal(resolveEspnTeamAbbr({ id: 'nfl-was', shortName: 'WAS' }), 'wsh');
  assert.equal(resolveEspnTeamAbbr({ id: 'nba-lal', shortName: 'LAL' }), 'lal');

  assert.equal(formatSalaryUsd(undefined), '暂无公开薪资');
  assert.equal(formatSalaryUsd(47_607_350), '$47.61M / 年');
  assert.equal(formatSalaryUsd(500_000), '$500,000 / 年');
});

test('data.MAP_ENTITIES 实体库完整、无重复 ID 且坐标合法', () => {
  assert.equal(MAP_ENTITIES.length, 264);
  assert.equal(Object.keys(ENTITY_BY_ID).length, MAP_ENTITIES.length);

  for (const entity of MAP_ENTITIES) {
    assert.ok(entity.id.length > 0, '实体 ID 不能为空');
    assert.ok(entity.lat >= -90 && entity.lat <= 90, `实体 ${entity.id} 纬度越界: ${entity.lat}`);
    assert.ok(entity.lng >= -180 && entity.lng <= 180, `实体 ${entity.id} 经度越界: ${entity.lng}`);
  }
});

test('sportsService.translateInjuryStatus 与 geocodeService.buildExtratagsFallbackSummary 行为正确', () => {
  assert.equal(translateInjuryStatus('Out'), '缺阵 (Out)');
  assert.equal(translateInjuryStatus('Day-To-Day'), '每日观察 (DTD)');
  assert.equal(translateInjuryStatus('Questionable'), '出战成疑 (Q)');
  assert.equal(translateInjuryStatus('IR'), '伤病名单 (IR)');

  const summary = buildExtratagsFallbackSummary(
    '金门大桥',
    'bridge',
    'San Francisco, CA',
    { year_built: '1937', architect: 'Joseph Strauss', length: '2737 m' }
  );
  assert.ok(summary?.includes('建成年份：1937'));
  assert.ok(summary?.includes('建筑师：Joseph Strauss'));
  assert.ok(summary?.includes('长度：2737 m'));

  const fallback = buildExtratagsFallbackSummary('测试地标', '地理坐标点', '北京市朝阳区', {});
  assert.equal(fallback, '测试地标，位于 北京市朝阳区。');
});
