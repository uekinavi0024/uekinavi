import facilityRows from './waste-facility-data.js';
import additionalFacilityRows from './waste-facility-additions.js';

// Addresses identify the actual treatment facility, not the operator's head office.
const prefectures = '北海道 青森県 岩手県 宮城県 秋田県 山形県 福島県 茨城県 栃木県 群馬県 埼玉県 千葉県 東京都 神奈川県 新潟県 富山県 石川県 福井県 山梨県 長野県 岐阜県 静岡県 愛知県 三重県 滋賀県 京都府 大阪府 兵庫県 奈良県 和歌山県 鳥取県 島根県 岡山県 広島県 山口県 徳島県 香川県 愛媛県 高知県 福岡県 佐賀県 長崎県 熊本県 大分県 宮崎県 鹿児島県 沖縄県'.split(' ');
const ministrySource = 'https://www.maff.go.jp/chushi/kyoku/shizaitanka/attach/pdf/index-361.pdf#page=30';
const tokushimaRows = [
  ['徳島市', '有限会社徳島興産 木材団地工場', '徳島市津田海岸町2番90号', '088-663-4467', 'https://www.tokushima-kousan.co.jp/standard.php'],
  ['徳島市', '有限会社徳島興産 論田工場', '徳島市論田町新開66-101', '088-663-1153', 'https://www.tokushimakousan.com/'],
  ['徳島市', 'バンドウクリエート株式会社 木材再生工場', '徳島市入田町月ノ宮8-1', '088-636-5277', ministrySource],
  ['石井町', '四国リサイクル株式会社 石井工場', '名西郡石井町高川原字高川原1696-1', '088-675-1222', 'https://r-shikoku.com/'],
  ['東みよし町', '有限会社久保衛生 再資源化施設', '三好郡東みよし町加茂5999-1', '0883-82-2265', ministrySource],
  ['美馬市', '徳島リサイクル工業株式会社 再資源化施設', '美馬市脇町字西赤谷2351', '0883-35-5327', ministrySource],
  ['三好市', '株式会社明和クリーン 再資源化施設', '三好市山城町寺野字大休場956', '0883-86-3053', ministrySource],
  ['板野町', '有限会社矢野商会 再資源化施設', '板野郡板野町矢武字鏡松4-1', '088-672-1418', ministrySource],
  ['阿波市', '有限会社大塚クリーンリネス 再資源化施設', '阿波市阿波町北正広183', '0883-35-4466', ministrySource],
];

const shizuokaCitySource = 'https://www.city.shizuoka.lg.jp/documents/4018/kikuzutirasi.pdf#page=2';
const shizuokaCityRows = [
  ['清水港木材産業協同組合', '清水区堀込281-6', '054-345-4513', '枝の長さ・太さに上限なし。葉だけでも相談可。'],
  ['静岡チップ工業株式会社', '清水区長崎1042-11', '054-346-9611', '長さ・太さの上限なし。細かな受入条件は施設に確認。'],
  ['株式会社静岡西部建設 広野処理場', '駿河区広野2708-8', '054-259-1027', '長さ2m以下、太さ20cm以下。電話は会社の問い合わせ先。'],
  ['有限会社エコトーカイ', '清水区大内313', '054-348-5939', '枝の長さ・太さに上限なし。葉だけでも相談可。']
].map(([name, address, phone, intake]) =>
  ['静岡県','静岡市',name,'静岡県静岡市' + address,phone,shizuokaCitySource,'2026-12-04',intake]);

const kyotoSource = 'https://www.city.kyoto.lg.jp/kankyo/cmsfiles/contents/0000147/147833/web202603.pdf';
const kyotoNewRows = [
  ['JA京都中央 コンポステーション','左京区静市静原町1092-2','075-741-1155','月〜金 9:00〜16:30','土日・祝日・GW・年末年始','剪定枝葉、幹、落ち葉','剪定枝葉20円/kg（税込）','予約不要。枝葉は長さ60cm以下。根・竹・刈草は受入対象外。'],
  ['株式会社ヨードクリーン','西京区樫原秤谷町39-1','075-393-5399','月〜金 8:00〜12:30／14:00〜17:30、土 8:00〜12:30／14:00〜17:00','日曜ほか','剪定枝葉、幹、根、竹、刈草など','剪定枝葉15円/kg（税別、最低50kg分）','予約不要。枝葉は長さ1.5m以下、幹径15cm以下。'],
  ['株式会社HIRAYAMA','伏見区深草神明講谷町29','075-641-2226','月〜土 7:00〜18:30','日曜・GW・夏季・冬季休業'],
  ['日本ウエスト株式会社 第一工場','伏見区横大路千両松町71-2','075-604-1800','月〜金 9:00〜17:00','土日・祝日・GW・夏季・年末年始'],
].map(([name, address, phone, hours, closed, materials, price, intake]) =>
  ['京都府', '京都市', name, '京都府京都市' + address, phone, kyotoSource, '2026-12-04', intake, {hours, closed, materials, price}]);

const verifiedDetails = {
  '京都府京都市伏見区横大路千両松町45-1-2': {
    hours: '月〜土 7:00〜19:00、祝日 8:00〜17:00', closed: '日曜・GW・夏季・年末年始',
    materials: '剪定枝葉、幹、根、竹、刈草など', price: '剪定枝葉15円/kg（税別）',
    intake: '事前連絡を推奨。竹の根は受入対象外。', detailsSource: kyotoSource
  },
  '徳島県徳島市津田海岸町2番90号': {
    hours: '8:00〜12:00／13:00〜17:00', closed: '第2土曜・日曜',
    materials: '伐採木、剪定くず、竹、流木、草花、根株など', price: '伐採木・剪定くず・竹・流木100円/10kg（税別）',
    intake: '初回は委託契約が必要です。混合廃棄物は受入対象外です。',
    detailsSource: 'https://www.tokushimakousan.com/'
  }
};

export const wasteDetailLabels = [
  ['hours', '搬入受付'], ['closed', '休業日'], ['materials', '受入品目'],
  ['price', '公表料金'], ['intake', '持ち込み条件']
];

const facilityRecords = [
  ...tokushimaRows.map(([municipality, name, address, phone, source]) =>
    ['徳島県', municipality, name, '徳島県' + address, phone, source]),
  ...facilityRows,
  ...additionalFacilityRows,
  ...shizuokaCityRows,
  ...kyotoNewRows,
].map(([prefecture, municipality, name, address, phone, source, checkedAt = '2026-12-02', intake, details]) => ({
  prefecture,
  municipality,
  name,
  address,
  phone,
  source,
  checkedAt,
  intake,
  ...details,
  ...verifiedDetails[address],
}));

const normalize = value => value.normalize('NFKC').replace(/\s+/gu, '');

const bySite = new Map();
for (const facility of facilityRecords) {
  const normalizedAddress = normalize(facility.address).replace(/[‐‑–―−ー]/gu, '-');
  const key = [facility.prefecture, normalize(facility.name), normalizedAddress].join('/');
  const previous = bySite.get(key);
  if (!previous || facility.checkedAt >= previous.checkedAt) bySite.set(key, facility);
}
const facilities = [...bySite.values()];

export function wasteRegions() {
  return prefectures.map(name => ({
    name,
    facilities: facilities.filter(facility => facility.prefecture === name && facility.source)
  })).filter(region => region.facilities.length >= 5);
}


export function searchWasteFacilities(request, url, reply) {
  if (request.method !== 'GET') return reply({error: 'GETで検索してください。'}, 405);

  const prefecture = url.searchParams.get('prefecture');
  if (!prefecture) {
    return reply({prefectures});
  }

  const municipality = normalize(url.searchParams.get('municipality') ?? '').replace(prefecture, '');
  if (!prefectures.includes(prefecture) || municipality.length > 40) {
    return reply({error: '都道府県と市町村を確認してください。'}, 400);
  }

  const regional = facilities.filter(facility => facility.prefecture === prefecture);
  const matches = regional.filter(facility => {
    if (!municipality) return true;
    const address = normalize(facility.address.slice(prefecture.length));
    const localAddress = address.slice(address.indexOf(facility.municipality));
    return address.startsWith(municipality) || localAddress.startsWith(municipality);
  });

  return reply({
    coverage: regional.length ? 'partial' : 'uncollected',
    total: matches.length,
    facilities: matches,
  });
}
