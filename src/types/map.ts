export type BaseMapStyleId = '3d-city' | 'street' | 'satellite' | 'dark';

export type MapNetworkMode = 'global' | 'cn';

export type LayerCategory =
  | 'company'
  | 'nba'
  | 'wnba'
  | 'nfl'
  | 'mlb'
  | 'nhl'
  | 'football'
  | 'cba'
  | 'csl'
  | 'university';

export interface OverlayLayersState {
  // 地理与环境层（7项）
  states: boolean;
  flags: boolean;
  geoLines: boolean;
  terminator: boolean;
  heatmap: boolean;
  weatherRadar: boolean;
  weatherCities: boolean;
  // 实体分类层（10项）
  company: boolean;
  nba: boolean;
  wnba: boolean;
  nfl: boolean;
  mlb: boolean;
  nhl: boolean;
  football: boolean;
  cba: boolean;
  csl: boolean;
  university: boolean;
}

export interface MapEntity {
  id: string;
  nameZh: string;
  nameEn: string;
  shortName: string;
  category: LayerCategory;
  subCategory: string;
  state: string;
  stateCode: string;
  city: string;
  lat: number;
  lng: number;
  venueOrHQ: string;
  founded: number;
  highlight: string;
  description: string;
  website?: string;
  color: string;
}

export interface StateInfo {
  fips: string;
  code: string;
  nameEn: string;
  nameZh: string;
  capital: string;
  capitalZh: string;
  lat: number;
  lng: number;
}

export interface SavedPlace {
  id: string;
  name: string;
  subtitle: string;
  lat: number;
  lng: number;
  placeType?: string;
  note?: string;
  tags?: string[];
  rating?: number;
  color?: string;
}

export interface UserLocation {
  lat: number;
  lng: number;
  accuracy?: number;
  source: 'gps' | 'ip';
  city?: string;
  country?: string;
}

export type MeasureMode = 'off' | 'distance' | 'area';

export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

export interface WorldCapital {
  id: string;
  nameZh: string;
  nameEn: string;
  countryZh: string;
  countryEn: string;
  countryCode: string;
  flag: string;
  lat: number;
  lng: number;
  centerLat?: number;
  centerLng?: number;
  isMajorCity?: boolean;
}

export interface WorldPort {
  id: string;
  nameZh: string;
  nameEn: string;
  countryZh: string;
  countryCode: string;
  lat: number;
  lng: number;
}

export interface HotspotRegion {
  id: string;
  nameZh: string;
  nameEn: string;
  description: string;
  lat: number;
  lng: number;
  zoom: number;
  pitch?: number;
  bearing?: number;
}

export interface SearchPlaceResult {
  id: string;
  name: string;
  subtitle: string;
  lat: number;
  lng: number;
  placeType?: string;
  source: 'local' | 'arcgis' | 'photon' | 'nominatim' | 'wikipedia';
  entity?: MapEntity;
  stateInfo?: StateInfo;
}

export interface ReverseLookupResult {
  name: string;
  subtitle: string;
  lat: number;
  lng: number;
  placeType?: string;
  address?: string;
  countryName?: string;
  countryCode?: string;
  wikiSummary?: string;
  wikiUrl?: string;
}

export interface WeatherInfo {
  temperature: number;
  windSpeed: number;
  weatherCode: number;
  labelZh: string;
  emoji: string;
  humidity?: number;
  apparentTemperature?: number;
}

export interface TeamScheduleGame {
  id: string;
  date: string;
  status: 'pre' | 'in' | 'post';
  statusText: string;
  isHome: boolean;
  opponentName: string;
  opponentAbbr: string;
  opponentLogo?: string;
  teamScore?: string;
  opponentScore?: string;
  venue?: string;
  matchedEntityId?: string;
}

export interface PlayerContractYear {
  year: number;
  salary: number;
}

export interface PlayerInjuryDetail {
  status: string;
  statusZh: string;
  part?: string;
  detail?: string;
  returnDate?: string;
  shortComment?: string;
  longComment?: string;
  updatedAt?: string;
}

export interface RosterPlayer {
  id: string;
  fullName: string;
  jersey?: string;
  position?: string;
  age?: number;
  experience?: number;
  height?: string;
  weight?: string;
  college?: string;
  birthPlace?: string;
  salary?: number;
  contracts?: PlayerContractYear[];
  headshot?: string;
  injuryStatus?: string;
  injuryDetail?: string;
  injuryInfo?: PlayerInjuryDetail;
}

export interface StandingEntry {
  teamName: string;
  teamAbbr: string;
  wins: number;
  losses: number;
  ties?: number;
  winPct?: string;
  points?: number;
  rank?: number;
  playoffSeed?: number;
  groupName?: string;
  matchedEntityId?: string;
}

export interface ScoreboardGame {
  id: string;
  date: string;
  status: 'pre' | 'in' | 'post';
  statusText: string;
  homeTeam: string;
  homeAbbr: string;
  homeScore: string;
  awayTeam: string;
  awayAbbr: string;
  awayScore: string;
  homeEntityId?: string;
  awayEntityId?: string;
}

export interface PlayerOverview {
  id: string;
  fullName: string;
  displayName?: string;
  position?: string;
  jersey?: string;
  teamName?: string;
  headshot?: string;
  salary?: number;
  injuryStatus?: string;
  injuryDetail?: string;
  statsSummary: Array<{ label: string; value: string }>;
}
