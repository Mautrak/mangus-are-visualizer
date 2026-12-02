import assert from 'node:assert/strict';
import { once } from 'node:events';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import test from 'node:test';
import { parseAreFile } from '../shared/areParser.js';
import { serializeAreFile } from '../shared/areSerializer.js';

const source = '#ROOMS\r\n#7\r\nİlk oda~\r\n~\r\n0 0 0\r\nS\r\n\r\n#8\r\nİkinci~\r\n~\r\n0   0   1\r\nS\r\n#0\r\n\r\n#$\r\n* eski not\r\n';

test('editing a room preserves other records, CRLF and the trailer', () => {
  const area = parseAreFile(source);
  assert.equal(serializeAreFile(area, source), source);
  area.rooms[0].name = 'Yeni oda';
  assert.equal(serializeAreFile(area, source), source.replace('İlk oda', 'Yeni oda'));
  assert.throws(() => parseAreFile('#ROOMS\n#0'));
});

test('API creates and searches areas, rejects conflicting or malformed writes and preserves disk data', async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'mangus-editor-test-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  await fs.writeFile(path.join(directory, 'test.are'), source);
  const server = spawn(process.execPath, ['server/index.js', '--dir', directory], {
    cwd: new URL('../', import.meta.url),
    env: { ...process.env, PORT: '0' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const stopped = once(server, 'exit');
  t.after(async () => { server.kill(); await stopped; });
  const output = await Promise.race([
    once(server.stdout, 'data').then(([data]) => data.toString()),
    stopped.then(([code]) => { throw new Error('Sunucu başlatılamadı: ' + code); }),
  ]);
  const base = output.match(/http:\/\/127\.0\.0\.1:\d+/)[0];
  const request = (route, method, body) => fetch(base + route, {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const route = '/api/areas/test.are';
  const { parsed, raw } = await (await fetch(base + route)).json();
  assert.equal(raw, source);
  parsed.rooms[0].name = 'Kule';
  assert.equal((await request(route, 'PUT', { parsed, expectedRaw: raw, directory })).status, 200);
  const saved = await fs.readFile(path.join(directory, 'test.are'), 'utf8');
  assert.equal(saved, source.replace('İlk oda', 'Kule'));
  const { results } = await (await fetch(base + '/api/search?q=kule')).json();
  assert.equal(results[0].vnum, 7);
  assert.equal((await request(route, 'PUT', { raw, expectedRaw: raw })).status, 409);
  assert.equal((await request(route, 'PUT', { raw: '#ROOMS', expectedRaw: saved })).status, 400);
  assert.equal((await request(route, 'PUT', { raw, directory: 'old-directory' })).status, 409);
  assert.equal(await fs.readFile(path.join(directory, 'test.are'), 'utf8'), saved);
  const create = () => request('/api/areas', 'POST', { directory, filename: 'yeni' });
  assert.equal((await create()).status, 200);
  assert.equal((await create()).status, 409);
});
