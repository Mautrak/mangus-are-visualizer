import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseAreFile } from '../shared/areParser.js';
import { serializeAreFile } from '../shared/areSerializer.js';

const areaDir = process.argv[2] || process.env.MANGUS_AREA_DIR || fileURLToPath(new URL('../../mangus/area/', import.meta.url));
const files = fs
  .readdirSync(areaDir)
  .filter((f) => f.toLowerCase().endsWith('.are'))
  .sort();

console.log(`Testing ${files.length} .are files in ${areaDir}...`);

if (!files.length) throw new Error('Dizinde .are dosyası bulunamadı.');
let failures = 0;
let totalRooms = 0;
let totalMobs = 0;
let totalObjs = 0;
let totalResets = 0;
let totalHelps = 0;
let totalSocials = 0;

function stripTransient(obj) {
  const copy = JSON.parse(JSON.stringify(obj));
  // Normalize sectionOrder if empty sections got omitted or preserved
  delete copy.warnings;
  delete copy.sectionOrder;
  return copy;
}

for (const file of files) {
  const fullPath = path.join(areaDir, file);
  const raw = fs.readFileSync(fullPath, 'utf8');
  try {
    const parsed1 = parseAreFile(raw, file);
    if (serializeAreFile(parsed1, raw) !== raw) throw new Error('Değişmeyen dosyanın metni değişti.');
    if (parsed1.rooms.length) {
      const edited = structuredClone(parsed1);
      edited.rooms[0].name += ' (deneme)';
      const saved = serializeAreFile(edited, raw);
      if (JSON.stringify(parseAreFile(saved, file)) !== JSON.stringify(edited)) {
        throw new Error('Oda düzenlemesi kayıpsız kaydedilemedi.');
      }
    }
    const serialized = serializeAreFile(parsed1);
    const parsed2 = parseAreFile(serialized, file);

    totalRooms += parsed1.rooms.length;
    totalMobs += parsed1.mobiles.length;
    totalObjs += parsed1.objects.length;
    totalResets += parsed1.resets.length;
    totalHelps += parsed1.helps.length;
    totalSocials += parsed1.socials.length;

    if (parsed1.warnings.length > 0) {
      console.warn(`[WARN] ${file}:`, parsed1.warnings);
    }

    const s1 = JSON.stringify(stripTransient(parsed1));
    const s2 = JSON.stringify(stripTransient(parsed2));
    if (s1 !== s2) {
      failures++;
      console.error(`[DIFF] Round-trip mismatch in ${file}`);
      const k1 = stripTransient(parsed1);
      const k2 = stripTransient(parsed2);
      for (const key of Object.keys(k1)) {
        if (JSON.stringify(k1[key]) !== JSON.stringify(k2[key])) {
          console.error(`  Field '${key}' differs!`);
        }
      }
    }
  } catch (err) {
    failures++;
    console.error(`[ERROR] ${file}: ${err.message}`);
  }
}

console.log(
  `Summary: ${files.length} files | Rooms: ${totalRooms} | Mobiles: ${totalMobs} | Objects: ${totalObjs} | Resets: ${totalResets} | Helps: ${totalHelps} | Socials: ${totalSocials} | Failures: ${failures}`
);

if (failures > 0) {
  process.exit(1);
}
