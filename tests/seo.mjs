import assert from 'node:assert/strict';
import worker from '../worker.js';

const origin = 'https://uekinavi.com';
const registered = {
  id: '11111111-1111-1111-1111-111111111111', company: '庭園 <テスト>',
  prefecture: '徳島県', areas: JSON.stringify(['徳島市', '香川県高松市']),
  services: JSON.stringify(['剪定'])
};
const prefectureWide = {...registered, id: '22222222-2222-2222-2222-222222222222',
  prefecture: '大阪府', municipality: '守口市', areas: JSON.stringify(['大阪全域'])};
const env = {
  CONTRACTOR_ENABLED: '1', MODERATION_ENABLED: '1',
  CONTRACTOR_DB: {
    prepare(query) {
      assert.match(query, /verification = 'verified'/);
      assert.match(query, /profile, '\$\.listed'\) = 1/);
      assert.match(query, /contractor_restrictions/);
      return {all: async () => ({results: [registered, prefectureWide]})};
    }
  }
};
const load = (pathname, options) => worker.fetch(new Request(origin + pathname, options), env);
const city = '/gardeners/' + encodeURIComponent('徳島県') + '/' + encodeURIComponent('徳島市');
const empty = '/gardeners/' + encodeURIComponent('奈良県');
const waste = '/wood-waste/' + encodeURIComponent('京都府') + '/' + encodeURIComponent('京都市');
const plant = '/plants/' + encodeURIComponent('キンモクセイ');

const directory = await load(city);
assert.equal(directory.status, 200);
assert.equal(directory.headers.get('X-Robots-Tag'), null);
assert.match(await directory.text(), /庭園 &lt;テスト&gt;/);
assert.match((await load(empty)).headers.get('X-Robots-Tag'), /noindex/);
assert.match(await (await load(empty)).text(), /お庭の無料相談/);
assert.equal((await load('/gardeners/unknown')).status, 404);
assert.equal((await load(city, {method: 'POST'})).status, 405);
assert.equal(await (await load(city, {method: 'HEAD'})).text(), '');
const sitemap = await (await load('/sitemap.xml')).text();
for (const path of [city, waste, plant]) assert.ok(sitemap.includes(origin + path));
assert.ok(!sitemap.includes(origin + empty));
assert.ok(sitemap.includes('/gardeners/' + encodeURIComponent('香川県') + '/' + encodeURIComponent('高松市')));
assert.ok(sitemap.includes('/gardeners/' + encodeURIComponent('大阪府') + '/' + encodeURIComponent('守口市')));
assert.ok(!sitemap.includes('/gardeners/' + encodeURIComponent('大阪府') + '/' + encodeURIComponent('大阪市')));
const html = await (await load(plant)).text();
assert.match(html, /<summary>1月〜12月の年間管理カレンダー<\/summary>/);
assert.equal([...html.matchAll(/<li><strong>\d+月<\/strong>/g)].length, 12);
assert.ok(html.includes(origin + plant));
const listing = await (await load(waste)).text();
assert.match(listing, /20円\/kg/);
assert.match(listing, /造園の見積書・請求書を無料作成/);
const api = await (await load('/api/waste-facilities?prefecture=' + encodeURIComponent('京都府'))).json();
assert.ok(api.facilities.some(facility => facility.name.includes('コンポステーション') && facility.hours));

const chibaPlant = '/plants/' + encodeURIComponent('アカシデ');
const regional = await (await load(chibaPlant)).text();
assert.match(regional, /月別の剪定カレンダー（千葉市の参考例）/);
assert.match(regional, /<li><strong>1月<\/strong><span class="prune">剪定（全月）/);
assert.match(regional, /<li><strong>4月<\/strong><span>—/);
assert.match(await (await load('/plants')).text(), /樹種別の月別カレンダーがある植木 102種/);

const general = await (await load('/plants/' + encodeURIComponent('ムゴマツ'))).text();
assert.match(general, /庭木点検カレンダー/);
assert.equal([...general.matchAll(/<li><strong>\d+月<\/strong>/g)].length, 12);
const priced = await (await load('/plants/' + encodeURIComponent('コブシ'))).text();
assert.match(priced, /2025年の注文資料の参考価格.*1,353円/);
const pest = await (await load('/plants/' + encodeURIComponent('クチナシ'))).text();
assert.match(pest, /オオスカシバ/);

const maple = await (await load('/plants/' + encodeURIComponent('イロハモミジ'))).text();
assert.match(maple, /植木の卸売市場での取引例/);
assert.match(maple, /開催日別の平均単価/);
assert.match(maple, /毎年、冬に剪定しますか？/);
