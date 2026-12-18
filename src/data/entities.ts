import type { MapEntity } from '../types/map';
import { COMPANIES_AND_UNIVERSITIES } from './companiesAndUniversities';
import { EXPANDED_COMPANIES_AND_UNIS } from './expandedCompaniesAndUnis';
import { GLOBAL_ENTITIES } from './globalEntities';
import { GLOBAL_SPORTS_AND_COMPANIES } from './globalSportsAndCompanies';
import { SPORTS_TEAMS } from './sportsTeams';

/**
 * 全球全景探索实体汇总列表（共 264 个实体，按业务域拆分为 5 个独立数据模块便于维护）
 */
export const MAP_ENTITIES: MapEntity[] = [
  ...COMPANIES_AND_UNIVERSITIES,
  ...EXPANDED_COMPANIES_AND_UNIS,
  ...SPORTS_TEAMS,
  ...GLOBAL_ENTITIES,
  ...GLOBAL_SPORTS_AND_COMPANIES,
];

/** 按实体 ID 快速索引的查找表 */
export const ENTITY_BY_ID: Record<string, MapEntity> = Object.fromEntries(
  MAP_ENTITIES.map((entity) => [entity.id, entity])
);
