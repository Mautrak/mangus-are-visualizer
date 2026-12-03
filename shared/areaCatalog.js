export function indexArea(parsed) {
  const filename = parsed.filename;
  const areaName = parsed.areaData?.Name || filename;
  const summary = {
    filename,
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
  };
  return {
    summary,
    rooms: parsed.rooms.map(({ vnum, name, sectorType }) => ({ vnum, name, sectorType })),
    mobiles: parsed.mobiles.map(({ vnum, shortDescr, keywords, level }) => ({ vnum, shortDescr, keywords, level })),
    objects: parsed.objects.map(({ vnum, shortDescr, keywords, itemType, level }) => ({ vnum, shortDescr, keywords, itemType, level })),
    helps: parsed.helps.map(({ keyword, level }) => ({ keyword, level })),
  };
}

export function directorySnapshot(entries, areaList, directory) {
  const order = new Map(areaList.map((filename, i) => [filename, i]));
  const areas = [];
  const worldIndex = { rooms: {}, mobiles: {}, objects: {} };
  for (const entry of entries) {
    const { filename, name: areaName } = entry.summary;
    areas.push({ ...entry.summary, orderIndex: order.get(filename) ?? null, inAreaList: order.has(filename) });
    for (const kind of Object.keys(worldIndex)) {
      for (const { vnum, ...details } of entry[kind] || []) {
        worldIndex[kind][vnum] = { ...details, filename, areaName };
      }
    }
  }
  areas.sort((a, b) => (a.orderIndex ?? Infinity) - (b.orderIndex ?? Infinity) || a.filename.localeCompare(b.filename, 'tr'));
  return { directory, exists: true, areas, worldIndex };
}

export function searchCatalog(entries, query) {
  const q = String(query || '').trim().toLocaleLowerCase('tr');
  const results = [];
  if (!q) return { results };
  const limit = 80;
  for (const entry of entries) {
    if (results.length >= limit) break;
    const { filename, name: areaName } = entry.summary;
    for (const r of entry.rooms) {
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
    for (const m of entry.mobiles) {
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
    for (const o of entry.objects) {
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
    for (let idx = 0; idx < entry.helps.length; idx++) {
      if (results.length >= limit) break;
      const h = entry.helps[idx];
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
  return { results };
}
