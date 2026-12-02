import { DIRECTIONS } from '../../shared/mangusTables.js';

const DIR_BY_ID = Object.fromEntries(DIRECTIONS.map((d) => [d.id, d]));

/**
 * Computes a clean (x, y, z) coordinate layout for all rooms in an area.
 * Handles multiple disconnected components, Z-floors (up/down), and grid collisions.
 */
export function computeAreaMapLayout(rooms, customPositions = {}) {
  const roomMap = new Map(rooms.map((r) => [r.vnum, r]));
  const positions = new Map(); // vnum -> { x, y, z }
  const occupied = new Set(); // "x,y,z"

  const key = (x, y, z) => `${x},${y},${z}`;

  function findFreeSlot(tx, ty, tz) {
    if (!occupied.has(key(tx, ty, tz))) return { x: tx, y: ty, z: tz };
    // Spiral outward on the same Z-layer
    for (let radius = 1; radius <= 24; radius++) {
      for (let dx = -radius; dx <= radius; dx++) {
        for (let dy = -radius; dy <= radius; dy++) {
          if (Math.abs(dx) !== radius && Math.abs(dy) !== radius) continue;
          const cx = tx + dx;
          const cy = ty + dy;
          if (!occupied.has(key(cx, cy, tz))) {
            return { x: cx, y: cy, z: tz };
          }
        }
      }
    }
    return { x: tx, y: ty, z: tz };
  }

  let componentOffsetX = 0;

  for (const root of rooms) {
    if (positions.has(root.vnum)) continue;

    const startSlot = findFreeSlot(componentOffsetX, 0, 0);
    positions.set(root.vnum, startSlot);
    occupied.add(key(startSlot.x, startSlot.y, startSlot.z));

    const queue = [root.vnum];
    let maxCompX = startSlot.x;

    while (queue.length > 0) {
      const currVnum = queue.shift();
      const curr = roomMap.get(currVnum);
      const currPos = positions.get(currVnum);
      if (!curr || !currPos) continue;

      for (const ex of curr.exits || []) {
        if (!roomMap.has(ex.toVnum) || positions.has(ex.toVnum)) continue;
        const dir = DIR_BY_ID[ex.dir];
        if (!dir) continue;
        const targetX = currPos.x + dir.dx;
        const targetY = currPos.y + dir.dy;
        const targetZ = currPos.z + dir.dz;

        const slot = findFreeSlot(targetX, targetY, targetZ);
        positions.set(ex.toVnum, slot);
        occupied.add(key(slot.x, slot.y, slot.z));
        if (slot.x > maxCompX) maxCompX = slot.x;
        queue.push(ex.toVnum);
      }
    }

    componentOffsetX = maxCompX + 3;
  }

  // Dragging one room overrides its own slot without moving its neighbors.
  for (const room of rooms) {
    if (customPositions[room.vnum]) positions.set(room.vnum, customPositions[room.vnum]);
  }

  const zLevels = [...new Set([...positions.values()].map((p) => p.z))].sort((a, b) => b - a);
  return { positions, zLevels };
}

export function buildRoomResetSummary(area) {
  const roomMobs = new Map(); // roomVnum -> [{ mobVnum, maxWorld, maxRoom, equipped: [], inventory: [] }]
  const roomObjs = new Map(); // roomVnum -> [{ objVnum, contents: [] }]
  const mobByVnum = new Map((area.mobiles || []).map((m) => [m.vnum, m]));
  const objByVnum = new Map((area.objects || []).map((o) => [o.vnum, o]));

  let lastMobEntry = null;
  const lastRoomObjByVnum = new Map();

  for (const rs of area.resets || []) {
    if (rs.command === '*') continue;
    if (rs.command === 'M') {
      const entry = {
        mobVnum: rs.arg1,
        mob: mobByVnum.get(rs.arg1) || null,
        maxWorld: rs.arg2,
        roomVnum: rs.arg3,
        maxRoom: rs.arg4,
        equipped: [],
        inventory: [],
      };
      if (!roomMobs.has(rs.arg3)) roomMobs.set(rs.arg3, []);
      roomMobs.get(rs.arg3).push(entry);
      lastMobEntry = entry;
    } else if (rs.command === 'E' && lastMobEntry) {
      lastMobEntry.equipped.push({
        objVnum: rs.arg1,
        obj: objByVnum.get(rs.arg1) || null,
        wearLoc: rs.arg3,
      });
    } else if (rs.command === 'G' && lastMobEntry) {
      lastMobEntry.inventory.push({
        objVnum: rs.arg1,
        obj: objByVnum.get(rs.arg1) || null,
      });
    } else if (rs.command === 'O') {
      const entry = {
        objVnum: rs.arg1,
        obj: objByVnum.get(rs.arg1) || null,
        roomVnum: rs.arg3,
        contents: [],
      };
      if (!roomObjs.has(rs.arg3)) roomObjs.set(rs.arg3, []);
      roomObjs.get(rs.arg3).push(entry);
      lastRoomObjByVnum.set(rs.arg1, entry);
    } else if (rs.command === 'P') {
      const container = lastRoomObjByVnum.get(rs.arg3);
      if (container) {
        container.contents.push({
          objVnum: rs.arg1,
          obj: objByVnum.get(rs.arg1) || null,
          count: rs.arg4,
        });
      }
    }
  }

  return { roomMobs, roomObjs };
}
