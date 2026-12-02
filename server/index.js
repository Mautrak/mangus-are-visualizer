import express from 'express';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createEmptyArea, parseAreFile } from '../shared/areParser.js';
import { serializeAreFile } from '../shared/areSerializer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

function resolveInitialDir() {
  const dirArgIdx = process.argv.indexOf('--dir');
  if (dirArgIdx !== -1 && process.argv[dirArgIdx + 1]) {
    return path.resolve(process.argv[dirArgIdx + 1]);
  }
  if (process.env.MANGUS_AREA_DIR) {
    return path.resolve(process.env.MANGUS_AREA_DIR);
  }
  const siblingMangusArea = path.resolve(projectRoot, '..', 'mangus', 'area');
  if (fs.existsSync(siblingMangusArea)) {
    return siblingMangusArea;
  }
  return projectRoot;
}

let activeDir = resolveInitialDir();
const parseCache = new Map(); // fullPath -> { mtimeMs, raw, parsed }

function safeResolveArePath(filename) {
  const clean = path.basename(filename);
  if (clean !== filename || clean.includes('\\') || !clean.toLowerCase().endsWith('.are')) {
    throw new Error('Yalnızca .are uzantılı dosyalar desteklenir.');
  }
  const fullPath = path.join(activeDir, clean);
  const stat = fs.lstatSync(fullPath, { throwIfNoEntry: false });
  if (stat && !stat.isFile()) throw new Error('Normal bir .are dosyası seçin.');
  return fullPath;
}

function listAreaFiles() {
  return fs.readdirSync(activeDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.are'))
    .map((entry) => entry.name);
}

function writeAreaFile(fullPath, raw, create) {
  const temp = path.join(activeDir, `.mangus-${randomUUID()}.tmp`);
  try {
    fs.writeFileSync(temp, raw, { flag: 'wx', mode: create ? 0o644 : fs.statSync(fullPath).mode });
    if (create) fs.linkSync(temp, fullPath);
    else fs.renameSync(temp, fullPath);
  } finally {
    fs.rmSync(temp, { force: true });
  }
  parseCache.delete(fullPath);
}

function readAreaListOrder(dir) {
  const lstPath = path.join(dir, 'area.lst');
  if (!fs.existsSync(lstPath)) return [];
  const lines = fs.readFileSync(lstPath, 'utf8').split(/\r?\n/);
  const list = [];
  for (const line of lines) {
    const t = line.trim();
    if (t === '$') break;
    if (!t) continue;
    list.push(t);
  }
  return list;
}

function loadAreaCached(fullPath, filename) {
  const stat = fs.statSync(fullPath);
  const cached = parseCache.get(fullPath);
  if (cached && cached.mtimeMs === stat.mtimeMs) {
    return cached;
  }
  const raw = fs.readFileSync(fullPath, 'utf8');
  const parsed = parseAreFile(raw, filename);
  const entry = { mtimeMs: stat.mtimeMs, raw, parsed };
  parseCache.set(fullPath, entry);
  return entry;
}

function buildDirectorySnapshot() {
  if (!fs.existsSync(activeDir)) {
    return {
      directory: activeDir,
      exists: false,
      areas: [],
      worldIndex: { rooms: {}, mobiles: {}, objects: {} },
    };
  }

  const areaList = readAreaListOrder(activeDir);
  const listPos = new Map(areaList.map((name, idx) => [name, idx]));

  const dirFiles = listAreaFiles();

  dirFiles.sort((a, b) => {
    const ia = listPos.has(a) ? listPos.get(a) : Number.MAX_SAFE_INTEGER;
    const ib = listPos.has(b) ? listPos.get(b) : Number.MAX_SAFE_INTEGER;
    if (ia !== ib) return ia - ib;
    return a.localeCompare(b, 'tr');
  });

  const areas = [];
  const worldIndex = { rooms: {}, mobiles: {}, objects: {} };

  for (const filename of dirFiles) {
    const fullPath = path.join(activeDir, filename);
    try {
      const { parsed } = loadAreaCached(fullPath, filename);
      const areaName = parsed.areaData?.Name || filename;
      areas.push({
        filename,
        inAreaList: listPos.has(filename),
        orderIndex: listPos.has(filename) ? listPos.get(filename) : null,
        name: areaName,
        builder: parsed.areaData?.Builder || '',
        translator: parsed.areaData?.Translator || '',
        language: parsed.areaData?.Language || '',
        lowLevel: parsed.areaData?.Lowlevel ?? 0,
        highLevel: parsed.areaData?.Highlevel ?? 0,
        minVnum: parsed.areaData?.Minvnum ?? 0,
        maxVnum: parsed.areaData?.Maxvnum ?? 0,
        areaFlag: parsed.areaFlag || '',
        counts: {
          rooms: parsed.rooms.length,
          mobiles: parsed.mobiles.length,
          objects: parsed.objects.length,
          resets: parsed.resets.length,
          shops: parsed.shops.length,
          specials: parsed.specials.filter((s) => !s.isComment).length,
          omprogs: parsed.omprogs.filter((s) => !s.isComment).length,
          practicers: parsed.practicers.filter((s) => !s.isComment).length,
          olimits: parsed.olimits.filter((s) => !s.isComment).length,
          helps: parsed.helps.length,
          socials: parsed.socials.length,
        },
        warnings: parsed.warnings || [],
      });

      for (const r of parsed.rooms) {
        worldIndex.rooms[r.vnum] = {
          filename,
          areaName,
          name: r.name,
          sectorType: r.sectorType,
        };
      }
      for (const m of parsed.mobiles) {
        worldIndex.mobiles[m.vnum] = {
          filename,
          areaName,
          shortDescr: m.shortDescr,
          level: m.level,
        };
      }
      for (const o of parsed.objects) {
        worldIndex.objects[o.vnum] = {
          filename,
          areaName,
          shortDescr: o.shortDescr,
          itemType: o.itemType,
          level: o.level,
        };
      }
    } catch (err) {
      areas.push({
        filename,
        inAreaList: listPos.has(filename),
        orderIndex: listPos.has(filename) ? listPos.get(filename) : null,
        name: filename,
        parseError: err.message,
        counts: { rooms: 0, mobiles: 0, objects: 0, resets: 0, shops: 0, specials: 0, omprogs: 0, practicers: 0, olimits: 0, helps: 0, socials: 0 },
      });
    }
  }

  return {
    directory: activeDir,
    exists: true,
    areas,
    worldIndex,
  };
}

const app = express();
app.use('/api', (req, res, next) => {
  const host = req.hostname;
  if (!['localhost', '127.0.0.1', '[::1]'].includes(host)) {
    return res.status(403).json({ error: 'Yerel bağlantı gerekli.' });
  }
  const origin = req.get('origin');
  if (origin && origin !== `http://${req.get('host')}`) {
    return res.status(403).json({ error: 'Geçersiz istek kaynağı.' });
  }
  next();
});
app.use(express.json({ limit: '25mb' }));
app.use('/api/areas', (req, res, next) => {
  const expected = req.body?.directory ?? req.query.directory;
  if (expected != null && expected !== activeDir) {
    return res.status(409).json({ error: 'Etkin dizin değişti. Dosyanızı indirip dizini yeniden açın.' });
  }
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, directory: activeDir });
});

app.get('/api/areas', (_req, res) => {
  try {
    res.json(buildDirectorySnapshot());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/directory', (req, res) => {
  try {
    const nextDir = String(req.body?.directory || '').trim();
    if (!nextDir) {
      return res.status(400).json({ error: 'Dizin yolu boş olamaz.' });
    }
    const resolved = path.resolve(nextDir);
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) {
      return res.status(400).json({ error: `Geçerli bir dizin bulunamadı: ${resolved}` });
    }
    activeDir = resolved;
    parseCache.clear();
    res.json(buildDirectorySnapshot());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/areas/:filename', (req, res) => {
  try {
    const fullPath = safeResolveArePath(req.params.filename);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: 'Dosya bulunamadı.' });
    }
    const { raw, parsed } = loadAreaCached(fullPath, path.basename(fullPath));
    res.json({ filename: path.basename(fullPath), raw, parsed });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/areas/:filename', (req, res) => {
  try {
    const fullPath = safeResolveArePath(req.params.filename);
    const filename = path.basename(fullPath);
    const existingRaw = fs.existsSync(fullPath) ? fs.readFileSync(fullPath, 'utf8') : null;
    if (req.body?.expectedRaw !== undefined && req.body.expectedRaw !== existingRaw) {
      return res.status(409).json({ error: 'Dosya diskte değişti. Düzenlemenizi indirip güncel dosyayı yeniden açın.' });
    }
    let rawToWrite;
    if (typeof req.body?.raw === 'string') {
      rawToWrite = req.body.raw;
    } else if (req.body?.parsed) {
      rawToWrite = serializeAreFile(req.body.parsed, existingRaw);
    } else {
      return res.status(400).json({ error: 'Kaydedilecek parsed veya raw veri yok.' });
    }

    // Validate before writing
    const reparsed = parseAreFile(rawToWrite, filename);
    writeAreaFile(fullPath, rawToWrite, existingRaw === null);
    res.json({ ok: true, filename, raw: rawToWrite, parsed: reparsed });
  } catch (err) {
    res.status(400).json({ error: `Kaydetme/doğrulama hatası: ${err.message}` });
  }
});

app.post('/api/areas', (req, res) => {
  try {
    const rawName = String(req.body?.filename || '').trim();
    if (!rawName) return res.status(400).json({ error: 'Dosya adı gerekli.' });
    const filename = rawName.toLowerCase().endsWith('.are') ? rawName : `${rawName}.are`;
    const fullPath = safeResolveArePath(filename);
    if (fs.existsSync(fullPath)) {
      return res.status(409).json({ error: `${filename} zaten mevcut.` });
    }
    const emptyArea = createEmptyArea(filename);
    if (req.body?.name) emptyArea.areaData.Name = String(req.body.name);
    if (req.body?.minVnum) emptyArea.areaData.Minvnum = Number(req.body.minVnum);
    if (req.body?.maxVnum) emptyArea.areaData.Maxvnum = Number(req.body.maxVnum);
    const raw = serializeAreFile(emptyArea);
    parseAreFile(raw, filename);
    writeAreaFile(fullPath, raw, true);
    res.json({ ok: true, filename, raw, parsed: emptyArea });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/search', (req, res) => {
  try {
    const q = String(req.query.q || '').trim().toLocaleLowerCase('tr');
    if (!q) return res.json({ results: [] });

    const dirFiles = listAreaFiles().sort();

    const results = [];
    const limit = 80;

    for (const filename of dirFiles) {
      if (results.length >= limit) break;
      const fullPath = path.join(activeDir, filename);
      let parsed;
      try {
        parsed = loadAreaCached(fullPath, filename).parsed;
      } catch {
        continue;
      }
      const areaName = parsed.areaData?.Name || filename;

      for (const r of parsed.rooms) {
        if (results.length >= limit) break;
        if (
          String(r.vnum).includes(q) ||
          (r.name || '').toLocaleLowerCase('tr').includes(q)
        ) {
          results.push({
            kind: 'room',
            filename,
            areaName,
            vnum: r.vnum,
            title: r.name,
            subtitle: `Oda #${r.vnum}`,
          });
        }
      }
      for (const m of parsed.mobiles) {
        if (results.length >= limit) break;
        if (
          String(m.vnum).includes(q) ||
          (m.shortDescr || '').toLocaleLowerCase('tr').includes(q) ||
          (m.keywords || '').toLocaleLowerCase('tr').includes(q)
        ) {
          results.push({
            kind: 'mobile',
            filename,
            areaName,
            vnum: m.vnum,
            title: m.shortDescr || m.keywords,
            subtitle: `Yaratık #${m.vnum} · Sv.${m.level}`,
          });
        }
      }
      for (const o of parsed.objects) {
        if (results.length >= limit) break;
        if (
          String(o.vnum).includes(q) ||
          (o.shortDescr || '').toLocaleLowerCase('tr').includes(q) ||
          (o.keywords || '').toLocaleLowerCase('tr').includes(q)
        ) {
          results.push({
            kind: 'object',
            filename,
            areaName,
            vnum: o.vnum,
            title: o.shortDescr || o.keywords,
            subtitle: `Eşya #${o.vnum} · ${o.itemType}`,
          });
        }
      }
      for (let idx = 0; idx < parsed.helps.length; idx++) {
        if (results.length >= limit) break;
        const h = parsed.helps[idx];
        if ((h.keyword || '').toLocaleLowerCase('tr').includes(q)) {
          results.push({
            kind: 'help',
            filename,
            areaName,
            vnum: idx,
            title: h.keyword,
            subtitle: `Yardım · Sv.${h.level}`,
          });
        }
      }
    }

    res.json({ results });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const distDir = path.join(projectRoot, 'dist');
if (process.argv.includes('--production') || process.env.NODE_ENV === 'production') {
  if (!fs.existsSync(path.join(distDir, 'index.html'))) throw new Error('Önce npm run build çalıştırın.');
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const PORT = Number(process.env.PORT || 3001);
const server = app.listen(PORT, '127.0.0.1', () => {
  console.log(`Mangus ARE Visualizer API listening on http://127.0.0.1:${server.address().port}`);
  console.log(`Active ARE directory: ${activeDir}`);
});
