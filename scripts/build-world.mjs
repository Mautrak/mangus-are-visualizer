import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { indexArea } from '../shared/areaCatalog.js';
import { parseAreFile } from '../shared/areParser.js';

const revision = '8fa27ab2ffbf957992310aa5b4e1b375e37d8ced';
const sibling = fileURLToPath(new URL('../../mangus/', import.meta.url));
const destination = fileURLToPath(new URL('../dist/world/', import.meta.url));
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'mangus-world-'));
const git = (repo, ...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' });
try {
  let repo = sibling;
  try {
    git(repo, 'cat-file', '-e', revision + '^{commit}');
  } catch {
    repo = temporary;
    git(repo, 'init', '--quiet');
    git(repo, 'fetch', '--quiet', '--depth=1', 'https://github.com/Mautrak/mangus.git', revision);
  }
  // Read committed blobs only. Apart from the public area files and their notices,
  // no working tree files are included in the deployment.
  const read = (file) => git(repo, 'show', revision + ':' + file);
  const filenames = git(repo, 'ls-tree', '--name-only', revision + ':area').trim().split('\n')
    .filter((name) => name.endsWith('.are')).sort();
  const areaList = read('area/area.lst').split(/\s+/).filter((name) => name && name !== '$');
  if (!filenames.length || areaList.some((name) => !filenames.includes(name))) {
    throw new Error('Mangus alan dizini eksik.');
  }
  const files = path.join(destination, revision);
  fs.mkdirSync(files, { recursive: true });
  const entries = filenames.map((name) => {
    const raw = read('area/' + name);
    const entry = indexArea(parseAreFile(raw, name));
    fs.writeFileSync(path.join(files, name), raw);
    return entry;
  });
  fs.writeFileSync(path.join(destination, 'catalog.json'), JSON.stringify({ revision, areaList, entries }));
  const notices = ['license.doc', 'license.txt', 'rom.license', 'anatolia.license', 'rom.credits', 'anatolia.credits'];
  const credits = notices.map((name) => name + '\n\n' + read('doc/Anatolia belgeleri/' + name));
  fs.writeFileSync(path.join(destination, 'credits.txt'), 'https://github.com/Mautrak/mangus/tree/' + revision + '\n\n' + credits.join('\n\n'));
  console.log(filenames.length + ' Mangus alanı yayıma hazır.');
} finally {
  fs.rmSync(temporary, { recursive: true, force: true });
}
