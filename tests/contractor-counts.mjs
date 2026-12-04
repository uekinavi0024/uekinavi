import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {handleContractors} from '../contractor-worker.js';
import {prefectures} from '../contractor-prefectures.js';

const sqlite = new DatabaseSync(':memory:');
sqlite.exec(`
  CREATE TABLE contractors (id INTEGER PRIMARY KEY, verification TEXT, profile TEXT);
  CREATE TABLE contractor_restrictions (contractor_id INTEGER PRIMARY KEY);
`);
const insert = sqlite.prepare('INSERT INTO contractors VALUES (?, ?, ?)');
insert.run(1, 'verified', '{"prefecture":"大阪府","listed":true,"areas":["京都府"]}');
insert.run(2, 'pending', '{"prefecture":"兵庫県","listed":true}');
insert.run(3, 'verified', '{"prefecture":"東京都","listed":false}');
insert.run(4, 'verified', '{"prefecture":"北海道","listed":true}');
sqlite.exec('INSERT INTO contractor_restrictions VALUES (4)');

const env = {
  CONTRACTOR_ENABLED: '1',
  CONTRACTOR_PRIVACY_URL: '/contractor-privacy.html',
  MODERATION_ENABLED: '1',
  CONTRACTOR_DB: {
    prepare(sql) {
      return {all: async () => ({results: sqlite.prepare(sql).all()})};
    }
  }
};
const request = new Request('https://uekinavi.com/api/contractors/directory/counts');
async function counts() {
  const response = await handleContractors(request, env, new URL(request.url));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  const data = await response.json();
  assert.equal(Object.keys(data.byPrefecture).length, 47);
  assert.deepEqual(Object.keys(data.byPrefecture), prefectures);
  return data;
}

let data = await counts();
assert.equal(data.total, 1);
assert.equal(data.byPrefecture['大阪府'], 1);
for (const prefecture of prefectures.filter(value => value !== '大阪府')) {
  assert.equal(data.byPrefecture[prefecture], 0);
}

sqlite.exec("UPDATE contractors SET verification = 'verified' WHERE id = 2");
data = await counts();
assert.equal(data.total, 2);
assert.equal(data.byPrefecture['兵庫県'], 1);

sqlite.exec(`
  UPDATE contractors SET verification = 'pending', profile = json_set(profile, '$.prefecture', '京都府') WHERE id = 1;
`);
data = await counts();
assert.equal(data.total, 1);
assert.equal(data.byPrefecture['大阪府'], 0);
assert.equal(data.byPrefecture['京都府'], 0);

sqlite.exec("UPDATE contractors SET verification = 'verified' WHERE id = 1");
data = await counts();
assert.equal(data.total, 2);
assert.equal(data.byPrefecture['京都府'], 1);

sqlite.exec(`
  UPDATE contractors SET profile = json_set(profile, '$.listed', json('false')) WHERE id = 1;
  DELETE FROM contractors WHERE id = 2;
`);
assert.equal((await counts()).total, 0);
