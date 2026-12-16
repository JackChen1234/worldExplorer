export interface SubRegionInfo {
  id: string;
  nameZh: string;
  nameEn: string;
  countryCode: string;
  lat: number;
  lng: number;
}

export const CHINA_PROVINCES: SubRegionInfo[] = [
  { id: 'cn-bj', nameZh: '北京市', nameEn: 'Beijing', countryCode: 'CN', lat: 40.18, lng: 116.41 },
  { id: 'cn-tj', nameZh: '天津市', nameEn: 'Tianjin', countryCode: 'CN', lat: 39.29, lng: 117.34 },
  { id: 'cn-he', nameZh: '河北省', nameEn: 'Hebei', countryCode: 'CN', lat: 38.04, lng: 114.51 },
  { id: 'cn-sx', nameZh: '山西省', nameEn: 'Shanxi', countryCode: 'CN', lat: 37.87, lng: 112.55 },
  { id: 'cn-nm', nameZh: '内蒙古自治区', nameEn: 'Inner Mongolia', countryCode: 'CN', lat: 43.8, lng: 114.0 },
  { id: 'cn-ln', nameZh: '辽宁省', nameEn: 'Liaoning', countryCode: 'CN', lat: 41.8, lng: 123.43 },
  { id: 'cn-jl', nameZh: '吉林省', nameEn: 'Jilin', countryCode: 'CN', lat: 43.88, lng: 125.32 },
  { id: 'cn-hl', nameZh: '黑龙江省', nameEn: 'Heilongjiang', countryCode: 'CN', lat: 46.8, lng: 127.8 },
  { id: 'cn-sh', nameZh: '上海市', nameEn: 'Shanghai', countryCode: 'CN', lat: 31.23, lng: 121.47 },
  { id: 'cn-js', nameZh: '江苏省', nameEn: 'Jiangsu', countryCode: 'CN', lat: 32.97, lng: 119.45 },
  { id: 'cn-zj', nameZh: '浙江省', nameEn: 'Zhejiang', countryCode: 'CN', lat: 29.14, lng: 120.15 },
  { id: 'cn-ah', nameZh: '安徽省', nameEn: 'Anhui', countryCode: 'CN', lat: 31.86, lng: 117.28 },
  { id: 'cn-fj', nameZh: '福建省', nameEn: 'Fujian', countryCode: 'CN', lat: 26.07, lng: 118.3 },
  { id: 'cn-jx', nameZh: '江西省', nameEn: 'Jiangxi', countryCode: 'CN', lat: 27.61, lng: 115.72 },
  { id: 'cn-sd', nameZh: '山东省', nameEn: 'Shandong', countryCode: 'CN', lat: 36.34, lng: 118.14 },
  { id: 'cn-ha', nameZh: '河南省', nameEn: 'Henan', countryCode: 'CN', lat: 33.88, lng: 113.61 },
  { id: 'cn-hb', nameZh: '湖北省', nameEn: 'Hubei', countryCode: 'CN', lat: 30.97, lng: 112.27 },
  { id: 'cn-hn', nameZh: '湖南省', nameEn: 'Hunan', countryCode: 'CN', lat: 27.61, lng: 111.71 },
  { id: 'cn-gd', nameZh: '广东省', nameEn: 'Guangdong', countryCode: 'CN', lat: 23.34, lng: 113.42 },
  { id: 'cn-gx', nameZh: '广西壮族自治区', nameEn: 'Guangxi', countryCode: 'CN', lat: 23.82, lng: 108.79 },
  { id: 'cn-hi', nameZh: '海南省', nameEn: 'Hainan', countryCode: 'CN', lat: 19.2, lng: 109.74 },
  { id: 'cn-cq', nameZh: '重庆市', nameEn: 'Chongqing', countryCode: 'CN', lat: 29.56, lng: 106.55 },
  { id: 'cn-sc', nameZh: '四川省', nameEn: 'Sichuan', countryCode: 'CN', lat: 30.65, lng: 102.71 },
  { id: 'cn-gz', nameZh: '贵州省', nameEn: 'Guizhou', countryCode: 'CN', lat: 26.82, lng: 106.87 },
  { id: 'cn-yn', nameZh: '云南省', nameEn: 'Yunnan', countryCode: 'CN', lat: 24.97, lng: 101.48 },
  { id: 'cn-xz', nameZh: '西藏自治区', nameEn: 'Tibet', countryCode: 'CN', lat: 31.49, lng: 88.45 },
  { id: 'cn-sn', nameZh: '陕西省', nameEn: 'Shaanxi', countryCode: 'CN', lat: 35.19, lng: 108.87 },
  { id: 'cn-gs', nameZh: '甘肃省', nameEn: 'Gansu', countryCode: 'CN', lat: 36.06, lng: 103.82 },
  { id: 'cn-qh', nameZh: '青海省', nameEn: 'Qinghai', countryCode: 'CN', lat: 35.74, lng: 96.04 },
  { id: 'cn-nx', nameZh: '宁夏回族自治区', nameEn: 'Ningxia', countryCode: 'CN', lat: 37.27, lng: 106.16 },
  { id: 'cn-xj', nameZh: '新疆维吾尔自治区', nameEn: 'Xinjiang', countryCode: 'CN', lat: 41.11, lng: 85.24 },
  { id: 'cn-tw', nameZh: '台湾省', nameEn: 'Taiwan', countryCode: 'TW', lat: 23.7, lng: 121.0 },
];

export const GLOBAL_REGIONS: SubRegionInfo[] = [
  // 加拿大各省
  { id: 'ca-on', nameZh: '安大略省', nameEn: 'Ontario', countryCode: 'CA', lat: 50.0, lng: -85.0 },
  { id: 'ca-qc', nameZh: '魁北克省', nameEn: 'Quebec', countryCode: 'CA', lat: 52.0, lng: -71.5 },
  { id: 'ca-bc', nameZh: '不列颠哥伦比亚省', nameEn: 'British Columbia', countryCode: 'CA', lat: 53.7, lng: -125.0 },
  { id: 'ca-ab', nameZh: '艾伯塔省', nameEn: 'Alberta', countryCode: 'CA', lat: 54.5, lng: -115.0 },
  { id: 'ca-mb', nameZh: '马尼托巴省', nameEn: 'Manitoba', countryCode: 'CA', lat: 54.0, lng: -98.0 },
  { id: 'ca-sk', nameZh: '萨斯喀彻温省', nameEn: 'Saskatchewan', countryCode: 'CA', lat: 53.5, lng: -106.0 },
  // 澳大利亚各州
  { id: 'au-nsw', nameZh: '新南威尔士州', nameEn: 'New South Wales', countryCode: 'AU', lat: -32.2, lng: 147.0 },
  { id: 'au-vic', nameZh: '维多利亚州', nameEn: 'Victoria', countryCode: 'AU', lat: -36.8, lng: 144.3 },
  { id: 'au-qld', nameZh: '昆士兰州', nameEn: 'Queensland', countryCode: 'AU', lat: -22.5, lng: 144.5 },
  { id: 'au-wa', nameZh: '西澳大利亚州', nameEn: 'Western Australia', countryCode: 'AU', lat: -25.0, lng: 122.0 },
  { id: 'au-sa', nameZh: '南澳大利亚州', nameEn: 'South Australia', countryCode: 'AU', lat: -30.0, lng: 135.8 },
  { id: 'au-nt', nameZh: '北领地', nameEn: 'Northern Territory', countryCode: 'AU', lat: -19.5, lng: 133.5 },
  // 巴西主要州
  { id: 'br-sp', nameZh: '圣保罗州', nameEn: 'Sao Paulo', countryCode: 'BR', lat: -22.2, lng: -48.6 },
  { id: 'br-rj', nameZh: '里约热内卢州', nameEn: 'Rio de Janeiro', countryCode: 'BR', lat: -22.3, lng: -42.7 },
  { id: 'br-mg', nameZh: '米纳斯吉拉斯州', nameEn: 'Minas Gerais', countryCode: 'BR', lat: -18.5, lng: -44.5 },
  { id: 'br-ba', nameZh: '巴伊亚州', nameEn: 'Bahia', countryCode: 'BR', lat: -12.5, lng: -41.7 },
  { id: 'br-am', nameZh: '亚马孙州', nameEn: 'Amazonas', countryCode: 'BR', lat: -3.8, lng: -64.5 },
  // 欧洲主要邦/大区
  { id: 'de-by', nameZh: '巴伐利亚州', nameEn: 'Bavaria', countryCode: 'DE', lat: 48.8, lng: 11.4 },
  { id: 'de-nw', nameZh: '北莱茵-威斯特法伦', nameEn: 'NRW', countryCode: 'DE', lat: 51.4, lng: 7.5 },
  { id: 'de-bw', nameZh: '巴登-符腾堡州', nameEn: 'Baden-Wuerttemberg', countryCode: 'DE', lat: 48.6, lng: 9.0 },
  { id: 'uk-eng', nameZh: '英格兰', nameEn: 'England', countryCode: 'GB', lat: 52.5, lng: -1.5 },
  { id: 'uk-sct', nameZh: '苏格兰', nameEn: 'Scotland', countryCode: 'GB', lat: 56.8, lng: -4.2 },
  { id: 'uk-wls', nameZh: '威尔士', nameEn: 'Wales', countryCode: 'GB', lat: 52.3, lng: -3.7 },
  { id: 'fr-idf', nameZh: '法兰西岛', nameEn: 'Ile-de-France', countryCode: 'FR', lat: 48.7, lng: 2.5 },
  { id: 'fr-ara', nameZh: '奥弗涅-罗讷-阿尔卑斯', nameEn: 'Auvergne-Rhone-Alpes', countryCode: 'FR', lat: 45.5, lng: 4.8 },
  { id: 'es-ct', nameZh: '加泰罗尼亚', nameEn: 'Catalonia', countryCode: 'ES', lat: 41.7, lng: 1.6 },
  { id: 'es-an', nameZh: '安达卢西亚', nameEn: 'Andalusia', countryCode: 'ES', lat: 37.5, lng: -4.7 },
  { id: 'it-lom', nameZh: '伦巴第大区', nameEn: 'Lombardy', countryCode: 'IT', lat: 45.6, lng: 9.8 },
  // 日本、印度、俄罗斯主要地区
  { id: 'jp-hkd', nameZh: '北海道', nameEn: 'Hokkaido', countryCode: 'JP', lat: 43.3, lng: 142.8 },
  { id: 'jp-kanto', nameZh: '关东地方', nameEn: 'Kanto', countryCode: 'JP', lat: 36.1, lng: 139.8 },
  { id: 'jp-kansai', nameZh: '关西地方', nameEn: 'Kansai', countryCode: 'JP', lat: 34.8, lng: 135.5 },
  { id: 'jp-kyushu', nameZh: '九州地方', nameEn: 'Kyushu', countryCode: 'JP', lat: 32.8, lng: 130.8 },
  { id: 'in-mh', nameZh: '马哈拉施特拉邦', nameEn: 'Maharashtra', countryCode: 'IN', lat: 19.7, lng: 75.7 },
  { id: 'in-ka', nameZh: '卡纳塔克邦', nameEn: 'Karnataka', countryCode: 'IN', lat: 15.3, lng: 75.7 },
  { id: 'in-tn', nameZh: '泰米尔纳德邦', nameEn: 'Tamil Nadu', countryCode: 'IN', lat: 11.1, lng: 78.6 },
  { id: 'in-up', nameZh: '北方邦', nameEn: 'Uttar Pradesh', countryCode: 'IN', lat: 26.8, lng: 80.9 },
  { id: 'ru-sib', nameZh: '西伯利亚', nameEn: 'Siberia', countryCode: 'RU', lat: 60.0, lng: 95.0 },
  { id: 'ru-fe', nameZh: '远东联邦管区', nameEn: 'Far East', countryCode: 'RU', lat: 62.0, lng: 135.0 },
  { id: 'ru-ur', nameZh: '乌拉尔', nameEn: 'Urals', countryCode: 'RU', lat: 58.0, lng: 62.0 },
  // 韩国、东南亚、中东、拉美、非洲主要省/州
  { id: 'kr-gg', nameZh: '京畿道', nameEn: 'Gyeonggi', countryCode: 'KR', lat: 37.4, lng: 127.5 },
  { id: 'kr-gn', nameZh: '庆尚南道', nameEn: 'South Gyeongsang', countryCode: 'KR', lat: 35.4, lng: 128.2 },
  { id: 'id-jw', nameZh: '爪哇', nameEn: 'Java', countryCode: 'ID', lat: -7.2, lng: 110.4 },
  { id: 'id-sm', nameZh: '苏门答腊', nameEn: 'Sumatra', countryCode: 'ID', lat: -0.5, lng: 101.5 },
  { id: 'mx-jl', nameZh: '哈利斯科州', nameEn: 'Jalisco', countryCode: 'MX', lat: 20.6, lng: -103.6 },
  { id: 'mx-nl', nameZh: '新莱昂州', nameEn: 'Nuevo Leon', countryCode: 'MX', lat: 25.6, lng: -99.9 },
  { id: 'ar-ba', nameZh: '布宜诺斯艾利斯省', nameEn: 'Buenos Aires', countryCode: 'AR', lat: -36.6, lng: -60.5 },
  { id: 'ar-cb', nameZh: '科尔多瓦省', nameEn: 'Cordoba', countryCode: 'AR', lat: -32.1, lng: -63.8 },
  { id: 'tr-an', nameZh: '安纳托利亚中部', nameEn: 'Central Anatolia', countryCode: 'TR', lat: 39.0, lng: 34.0 },
  { id: 'za-wc', nameZh: '西开普省', nameEn: 'Western Cape', countryCode: 'ZA', lat: -33.2, lng: 20.8 },
  { id: 'za-gt', nameZh: '豪登省', nameEn: 'Gauteng', countryCode: 'ZA', lat: -26.2, lng: 28.1 },
  { id: 'sa-mk', nameZh: '麦加省', nameEn: 'Makkah', countryCode: 'SA', lat: 21.4, lng: 40.5 },
  { id: 'sa-ep', nameZh: '东部省', nameEn: 'Eastern Province', countryCode: 'SA', lat: 25.4, lng: 49.5 },
];
