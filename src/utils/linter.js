import { DIRECTIONS } from '../../shared/mangusTables.js';

const REV_DIR = Object.fromEntries(DIRECTIONS.map((d) => [d.id, d.rev]));

export function lintArea(area, worldIndex = { rooms: {}, mobiles: {}, objects: {} }) {
  const issues = [];
  if (!area) return issues;

  const roomMap = new Map();
  const mobMap = new Map();
  const objMap = new Map();

  const minV = Number(area.areaData?.Minvnum ?? 0);
  const maxV = Number(area.areaData?.Maxvnum ?? 0);
  const hasRange = maxV > 0 && maxV >= minV;

  for (const r of area.rooms || []) {
    if (roomMap.has(r.vnum)) {
      issues.push({ level: 'error', section: 'ROOMS', vnum: r.vnum, msg: `Yinelenen Oda VNUM #${r.vnum}` });
    }
    roomMap.set(r.vnum, r);
    if (hasRange && (r.vnum < minV || r.vnum > maxV)) {
      issues.push({
        level: 'warn',
        section: 'ROOMS',
        vnum: r.vnum,
        msg: `Oda #${r.vnum} bölge aralığı (${minV}–${maxV}) dışında`,
      });
    }
  }

  for (const m of area.mobiles || []) {
    if (mobMap.has(m.vnum)) {
      issues.push({ level: 'error', section: 'MOBILES', vnum: m.vnum, msg: `Yinelenen Yaratık VNUM #${m.vnum}` });
    }
    mobMap.set(m.vnum, m);
    if (hasRange && (m.vnum < minV || m.vnum > maxV)) {
      issues.push({
        level: 'warn',
        section: 'MOBILES',
        vnum: m.vnum,
        msg: `Yaratık #${m.vnum} bölge aralığı (${minV}–${maxV}) dışında`,
      });
    }
  }

  for (const o of area.objects || []) {
    if (objMap.has(o.vnum)) {
      issues.push({ level: 'error', section: 'OBJECTS', vnum: o.vnum, msg: `Yinelenen Eşya VNUM #${o.vnum}` });
    }
    objMap.set(o.vnum, o);
    if (hasRange && (o.vnum < minV || o.vnum > maxV)) {
      issues.push({
        level: 'warn',
        section: 'OBJECTS',
        vnum: o.vnum,
        msg: `Eşya #${o.vnum} bölge aralığı (${minV}–${maxV}) dışında`,
      });
    }
  }

  // Exit checks
  for (const r of area.rooms || []) {
    for (const ex of r.exits || []) {
      const target = roomMap.get(ex.toVnum);
      if (!target) {
        if (!worldIndex.rooms?.[ex.toVnum]) {
          issues.push({
            level: 'error',
            section: 'ROOMS',
            vnum: r.vnum,
            msg: `Oda #${r.vnum} (${DIRECTIONS[ex.dir]?.short || ex.dir}) çıkışı tanımsız VNUM #${ex.toVnum} hedefine gidiyor`,
          });
        }
      } else {
        const revDir = REV_DIR[ex.dir];
        const hasBack = (target.exits || []).some((rex) => rex.dir === revDir && rex.toVnum === r.vnum);
        if (!hasBack) {
          issues.push({
            level: 'info',
            section: 'ROOMS',
            vnum: r.vnum,
            msg: `Tek yönlü çıkış: #${r.vnum} (${DIRECTIONS[ex.dir]?.short}) → #${target.vnum}`,
          });
        }
      }
    }
  }

  // Reset checks
  for (let i = 0; i < (area.resets || []).length; i++) {
    const rs = area.resets[i];
    if (rs.command === '*') continue;
    if (rs.command === 'M') {
      if (!mobMap.has(rs.arg1) && !worldIndex.mobiles?.[rs.arg1]) {
        issues.push({ level: 'error', section: 'RESETS', msg: `Reset #${i + 1} (M): Yaratık #${rs.arg1} bulunamadı` });
      }
      if (!roomMap.has(rs.arg3) && !worldIndex.rooms?.[rs.arg3]) {
        issues.push({ level: 'error', section: 'RESETS', msg: `Reset #${i + 1} (M): Oda #${rs.arg3} bulunamadı` });
      }
    } else if (rs.command === 'O') {
      if (!objMap.has(rs.arg1) && !worldIndex.objects?.[rs.arg1]) {
        issues.push({ level: 'error', section: 'RESETS', msg: `Reset #${i + 1} (O): Eşya #${rs.arg1} bulunamadı` });
      }
      if (!roomMap.has(rs.arg3) && !worldIndex.rooms?.[rs.arg3]) {
        issues.push({ level: 'error', section: 'RESETS', msg: `Reset #${i + 1} (O): Oda #${rs.arg3} bulunamadı` });
      }
    } else if (rs.command === 'G' || rs.command === 'E') {
      if (!objMap.has(rs.arg1) && !worldIndex.objects?.[rs.arg1]) {
        issues.push({ level: 'error', section: 'RESETS', msg: `Reset #${i + 1} (${rs.command}): Eşya #${rs.arg1} bulunamadı` });
      }
    } else if (rs.command === 'P') {
      if (!objMap.has(rs.arg1) && !worldIndex.objects?.[rs.arg1]) {
        issues.push({ level: 'error', section: 'RESETS', msg: `Reset #${i + 1} (P): İçerik eşya #${rs.arg1} bulunamadı` });
      }
      if (!objMap.has(rs.arg3) && !worldIndex.objects?.[rs.arg3]) {
        issues.push({ level: 'error', section: 'RESETS', msg: `Reset #${i + 1} (P): Kap eşya #${rs.arg3} bulunamadı` });
      }
    }
  }

  // Alignment sum check
  if (area.areaData && area.sectionOrder?.includes('AREADATA')) {
    const sum =
      Number(area.areaData.Yonelim_iyi ?? 0) +
      Number(area.areaData.Yonelim_yansiz ?? 0) +
      Number(area.areaData.Yonelim_kem ?? 0);
    if (sum !== 100) {
      issues.push({
        level: 'warn',
        section: 'AREADATA',
        msg: `Yönelim toplamı %${sum} (genellikle %100 olmalıdır)`,
      });
    }
  }

  return issues;
}
