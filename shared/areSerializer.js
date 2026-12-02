// Lossless Mangus .are serializer (matches mangus/src/db.c and db2.c)
import { parseAreFile } from './areParser.js';
import { itemTypeIdByName } from './mangusTables.js';

function quoteWordIfNeeded(val) {
  const s = String(val ?? 'none');
  if (s === '') return "''";
  if (/\s/.test(s)) {
    return `'${s}'`;
  }
  return s;
}

function serializeAreaData(areaData) {
  const lines = ['#AREADATA'];
  lines.push(`Filename ${areaData.Filename || ''}~`);
  lines.push(`Name ${areaData.Name || ''}~`);
  lines.push(`Builder ${areaData.Builder || ''}~`);
  lines.push(`Translator ${areaData.Translator || ''}~`);
  lines.push(`Language ${areaData.Language || ''}~`);
  lines.push(`Lowlevel ${Number(areaData.Lowlevel ?? 0)}`);
  lines.push(`Highlevel ${Number(areaData.Highlevel ?? 0)}`);
  lines.push(`Minvnum ${Number(areaData.Minvnum ?? 0)}`);
  lines.push(`Maxvnum ${Number(areaData.Maxvnum ?? 0)}`);
  lines.push(`Path ${areaData.Path || ''}~`);
  lines.push(`Yonelim_iyi ${Number(areaData.Yonelim_iyi ?? 33)}`);
  lines.push(`Yonelim_yansiz ${Number(areaData.Yonelim_yansiz ?? 34)}`);
  lines.push(`Yonelim_kem ${Number(areaData.Yonelim_kem ?? 33)}`);
  if (Array.isArray(areaData.extraKeys)) {
    for (const ek of areaData.extraKeys) {
      lines.push(`${ek.key} ${ek.raw}`);
    }
  }
  lines.push('END');
  return lines.join('\n');
}

function serializeHelps(helps) {
  const lines = ['#HELPS'];
  for (const h of helps) {
    lines.push(`${Number(h.level ?? 0)} ${h.keyword || ''}~`);
    lines.push(`${h.text || ''}~`);
    lines.push('');
  }
  lines.push('0 $~');
  return lines.join('\n');
}

function serializeSocials(socials) {
  const lines = ['#SOCIALS', ''];
  const fields = [
    'charNoArg',
    'othersNoArg',
    'charFound',
    'othersFound',
    'victFound',
    'charNotFound',
    'charAuto',
    'othersAuto',
  ];
  for (const s of socials) {
    lines.push(s.headerExtra ? `${s.name} ${s.headerExtra}` : s.name);
    const limit = s.earlyStop ? (s.fieldCount ?? fields.length) : fields.length;
    for (let i = 0; i < limit && i < fields.length; i++) {
      const val = s[fields[i]];
      lines.push(val || '$');
    }
    if (s.earlyStop) {
      lines.push('#');
    }
    lines.push('');
  }
  lines.push('#0');
  return lines.join('\n');
}

function serializeMobiles(mobiles) {
  const lines = ['#NEW_MOBILES'];
  for (const m of mobiles) {
    lines.push(`#${m.vnum}`);
    lines.push(`${m.keywords || ''}~`);
    lines.push(`${m.shortDescr || ''}~`);
    lines.push(`${m.longDescr || ''}~`);
    lines.push(`${m.description || ''}~`);
    lines.push(`${m.race || 'human'}~`);
    lines.push(`${m.actFlags || '0'} ${m.affectedFlags || '0'} ${Number(m.level ?? 1)}`);
  }
  lines.push('#0');
  return lines.join('\n');
}

function serializeObjTail(obj) {
  const lines = [];
  if (Array.isArray(obj.affects)) {
    for (const af of obj.affects) {
      if (af.kind === 'F') {
        lines.push(`F ${af.where || 'A'} ${Number(af.location ?? 0)} ${Number(af.modifier ?? 0)} ${af.bitvector || '0'}`);
      } else {
        lines.push(`A`);
        lines.push(`${Number(af.location ?? 0)} ${Number(af.modifier ?? 0)}`);
      }
    }
  }
  if (Array.isArray(obj.extraDescr)) {
    for (const ed of obj.extraDescr) {
      lines.push('E');
      lines.push(`${ed.keyword || ''}~`);
      lines.push(`${ed.description || ''}~`);
    }
  }
  return lines;
}

function serializeObjects(objects, sectionKind) {
  const lines = [`#${sectionKind}`];
  const isOld = sectionKind === 'OBJOLD' || sectionKind === 'NEW_OBJOLD';
  for (const o of objects) {
    lines.push(`#${o.vnum}`);
    lines.push(`${o.keywords || ''}~`);
    lines.push(`${o.shortDescr || ''}~`);
    lines.push(`${o.description || ''}~`);
    if (isOld || o.format === 'old') {
      lines.push(`${o.actionDescr || ''}~`);
      lines.push(`${itemTypeIdByName(o.itemType)} ${o.extraFlags || '0'} ${o.wearFlags || '0'}`);
      const v = o.values || ['0', '0', '0', '0', '0'];
      lines.push(`${Number(v[0] || 0)} ${Number(v[1] || 0)} ${Number(v[2] || 0)} ${Number(v[3] || 0)}`);
      lines.push(`${Number(o.weight ?? 0)} ${Number(o.cost ?? 0)} ${Number(o.costPerDay ?? 0)}`);
    } else {
      lines.push(`${o.material ?? ''}~`);
      lines.push(`${o.itemType || 'trash'} ${o.extraFlags || '0'} ${o.wearFlags || '0'}`);
      const v = o.values || ['0', '0', '0', '0', '0'];
      lines.push(
        [0, 1, 2, 3, 4].map((i) => quoteWordIfNeeded(v[i] ?? '0')).join(' ')
      );
      lines.push(`${Number(o.level ?? 0)} ${Number(o.weight ?? 0)} ${Number(o.cost ?? 0)} ${o.condition || 'P'}`);
    }
    lines.push(...serializeObjTail(o));
  }
  lines.push('#0');
  return lines.join('\n');
}

function serializeRooms(rooms) {
  const lines = ['#ROOMS'];
  for (const r of rooms) {
    lines.push(`#${r.vnum}`);
    lines.push(`${r.name || ''}~`);
    lines.push(`${r.description || ''}~`);
    lines.push(`${Number(r.areaNumber ?? 0)} ${r.roomFlags || '0'} ${Number(r.sectorType ?? 0)}`);
    if ((r.healRate !== undefined && r.healRate !== 100) || (r.manaRate !== undefined && r.manaRate !== 100)) {
      const parts = [];
      if (r.healRate !== undefined && r.healRate !== 100) parts.push(`H ${Number(r.healRate)}`);
      if (r.manaRate !== undefined && r.manaRate !== 100) parts.push(`M ${Number(r.manaRate)}`);
      if (parts.length) lines.push(parts.join(' '));
    }
    if (Array.isArray(r.exits)) {
      for (const ex of r.exits) {
        lines.push(`D${Number(ex.dir)}`);
        lines.push(`${ex.description || ''}~`);
        lines.push(`${ex.keyword || ''}~`);
        lines.push(`${Number(ex.locks ?? 0)} ${Number(ex.key ?? -1)} ${Number(ex.toVnum ?? 0)}`);
      }
    }
    if (Array.isArray(r.extraDescr)) {
      for (const ed of r.extraDescr) {
        lines.push('E');
        lines.push(`${ed.keyword || ''}~`);
        lines.push(`${ed.description || ''}~`);
      }
    }
    if (r.owner) {
      lines.push(`O ${r.owner}~`);
    }
    lines.push('S');
  }
  lines.push('#0');
  return lines.join('\n');
}

function serializeResets(resets) {
  const lines = ['#RESETS'];
  for (const rs of resets) {
    if (rs.command === '*') {
      lines.push(`* ${rs.comment || ''}`);
      continue;
    }
    const c = rs.command;
    const ifFlag = Number(rs.ifFlag ?? 0);
    const a1 = Number(rs.arg1 ?? 0);
    const a2 = Number(rs.arg2 ?? 0);
    const a3 = Number(rs.arg3 ?? 0);
    const a4 = Number(rs.arg4 ?? 0);
    let body;
    if (c === 'G' || c === 'R') {
      body = `${c} ${ifFlag} ${a1} ${a2}`;
    } else if (c === 'P' || c === 'M') {
      body = `${c} ${ifFlag} ${a1} ${a2} ${a3} ${a4}`;
    } else {
      body = `${c} ${ifFlag} ${a1} ${a2} ${a3}`;
    }
    lines.push(rs.comment ? `${body}\t* ${rs.comment}` : body);
  }
  lines.push('S');
  return lines.join('\n');
}

function serializeShops(shops) {
  const lines = ['#SHOPS'];
  for (const s of shops) {
    const bt = s.buyTypes || [0, 0, 0, 0, 0];
    const row = `${Number(s.keeper)} ${bt.slice(0, 5).map((x) => Number(x || 0)).join(' ')} ${Number(s.profitBuy ?? 100)} ${Number(s.profitSell ?? 100)} ${Number(s.openHour ?? 0)} ${Number(s.closeHour ?? 23)}`;
    lines.push(s.comment ? `${row}\t* ${s.comment}` : row);
  }
  lines.push('0');
  return lines.join('\n');
}

function serializeSpecials(specials) {
  const lines = ['#SPECIALS'];
  for (const sp of specials) {
    if (sp.isComment) {
      lines.push(`* ${sp.comment || ''}`);
    } else {
      const row = `M ${Number(sp.vnum)} ${sp.specFun}`;
      lines.push(sp.comment ? `${row}\t* ${sp.comment}` : row);
    }
  }
  lines.push('S');
  return lines.join('\n');
}

function serializeOmprogs(omprogs) {
  const lines = ['#OMPROGS'];
  for (const op of omprogs) {
    if (op.isComment) {
      lines.push(`* ${op.comment || ''}`);
    } else {
      const row = `${op.kind || 'M'} ${Number(op.vnum)} ${op.progType} ${op.progName}`;
      lines.push(op.comment ? `${row}\t* ${op.comment}` : row);
    }
  }
  lines.push('S');
  return lines.join('\n');
}

function serializePracticers(practicers) {
  const lines = ['#PRACTICERS'];
  for (const pr of practicers) {
    if (pr.isComment) {
      lines.push(`* ${pr.comment || ''}`);
    } else {
      const row = `M ${Number(pr.vnum)} ${pr.group}`;
      lines.push(pr.comment ? `${row}\t* ${pr.comment}` : row);
    }
  }
  lines.push('S');
  return lines.join('\n');
}

function serializeOlimits(olimits) {
  const lines = ['#OLIMITS'];
  for (const ol of olimits) {
    if (ol.isComment) {
      lines.push(`* ${ol.comment || ''}`);
    } else {
      const row = `O ${Number(ol.vnum)} ${Number(ol.limit)}`;
      lines.push(ol.comment ? `${row}\t* ${ol.comment}` : row);
    }
  }
  lines.push('S');
  return lines.join('\n');
}

const formats = {
  AREADATA: ['areaData', serializeAreaData],
  FLAG: ['areaFlag', (value) => `#FLAG\n${value}`],
  RESETMESSAGE: ['resetMessage', (value) => `#RESETMESSAGE\n${value}~`],
  HELPS: ['helps', serializeHelps],
  SOCIALS: ['socials', serializeSocials],
  NEW_MOBILES: ['mobiles', serializeMobiles],
  OBJECTS: ['objects', serializeObjects],
  NEW_OBJECTS: ['objects', serializeObjects],
  OBJOLD: ['objects', serializeObjects],
  NEW_OBJOLD: ['objects', serializeObjects],
  ROOMS: ['rooms', serializeRooms],
  RESETS: ['resets', serializeResets],
  SHOPS: ['shops', serializeShops],
  SPECIALS: ['specials', serializeSpecials],
  OMPROGS: ['omprogs', serializeOmprogs],
  PRACTICERS: ['practicers', serializePracticers],
  OLIMITS: ['olimits', serializeOlimits],
};

function sectionValue(area, name) {
  const value = area[formats[name][0]];
  if (formats[name][0] !== 'objects') return value;
  return (value || []).filter((obj) => {
    const kind = (obj.randomObject ? 'NEW_' : '') + (obj.format === 'old' ? 'OBJOLD' : 'OBJECTS');
    return kind === name;
  });
}

function hasValue(value) {
  return Array.isArray(value) ? value.length > 0 : Boolean(value);
}

function sameValue(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

// A record's byte-for-byte source includes its original inter-record spacing.
function renderRecords(name, records, originals, span, raw, eol) {
  const byVnum = new Map(originals.map((record) => [record.vnum, record]));
  const source = new Map();
  const starts = span.records;
  for (let i = 0; i + 1 < starts.length; i++) {
    source.set(starts[i].vnum, raw.slice(starts[i].start, starts[i + 1].start));
  }
  const chunks = [raw.slice(span.start, starts[0].start)];
  for (const record of records) {
    if (source.has(record.vnum) && sameValue(record, byVnum.get(record.vnum))) {
      chunks.push(source.get(record.vnum));
    } else {
      const section = formats[name][1]([record], name);
      const oldRecord = source.get(record.vnum);
      const spacing = oldRecord?.slice(oldRecord.trimEnd().length) || eol;
      const body = section.slice(section.indexOf('\n') + 1, section.lastIndexOf('\n#0'));
      chunks.push(body.replaceAll('\n', eol), spacing);
    }
  }
  return chunks.join('') + '#0';
}

export function serializeAreFile(area, originalRaw) {
  const spans = [];
  const original = originalRaw == null ? null : parseAreFile(originalRaw, area.filename, spans);
  const eol = originalRaw?.match(/\r\n|\r|\n/)?.[0] || '\n';
  const chunks = [];
  const existing = new Set(spans.map((span) => span.name));
  const appended = [];
  for (const name of new Set([...area.sectionOrder, ...Object.keys(formats)])) {
    const value = sectionValue(area, name);
    if (existing.has(name) || (!hasValue(value) && !(Array.isArray(value) && area.sectionOrder.includes(name)))) continue;
    const text = formats[name][1](value, name).replaceAll('\n', eol) + eol + eol;
    if (name === 'AREADATA') chunks.push(text);
    else appended.push(text);
  }
  if (!original) return [...chunks, ...appended, '#$' + eol].join('');

  chunks.push(originalRaw.slice(0, spans[0].start));
  const emitted = new Set();
  for (let i = 0; i < spans.length - 1; i++) {
    const span = spans[i];
    const name = span.name;
    const before = sectionValue(original, name);
    const after = sectionValue(area, name);
    const block = originalRaw.slice(span.start, spans[i + 1].start);
    if (sameValue(before, after)) {
      chunks.push(block);
    } else if (!emitted.has(name) && (hasValue(after) || Array.isArray(after))) {
      const uniqueSection = original.sectionOrder.indexOf(name) === original.sectionOrder.lastIndexOf(name);
      const text = span.records.length && uniqueSection
        ? renderRecords(name, after, before, span, originalRaw, eol)
        : formats[name][1](after, name).replaceAll('\n', eol);
      chunks.push(text, block.slice(block.trimEnd().length) || eol);
    }
    emitted.add(name);
  }
  return [...chunks, ...appended, originalRaw.slice(spans.at(-1).start)].join('');
}
