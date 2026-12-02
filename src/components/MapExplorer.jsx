import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Plus,
  Layers,
  RotateCcw,
  Lock,
  ExternalLink,
  Search,
} from 'lucide-react';
import { DIRECTIONS, SECTOR_TYPES } from '../../shared/mangusTables.js';
import { buildRoomResetSummary, computeAreaMapLayout } from '../utils/mapLayout.js';
import RoomNeighborhood from './RoomNeighborhood.jsx';
import RoomEditor from './RoomEditor.jsx';

const CELL_W = 164;
const CELL_H = 104;
const NODE_W = 124;
const NODE_H = 66;

export default function MapExplorer({
  area,
  selectedRoomVnum,
  onSelectRoom,
  onUpdateArea,
  worldIndex,
  onNavigateExternal,
}) {
  const rooms = area.rooms || [];
  const [mode, setMode] = useState('room');
  const [rotation, setRotation] = useState(0);
  const [customPositions, setCustomPositions] = useState({});
  const [activeZ, setActiveZ] = useState('all'); // 'all' or number
  const [roomSearch, setRoomSearch] = useState('');
  const [pan, setPan] = useState({ x: 80, y: 80 });
  const [zoom, setZoom] = useState(1);
  const [draggingNode, setDraggingNode] = useState(null);
  const [panning, setPanning] = useState(null);
  const svgRef = useRef(null);

  // Reset custom positions & center when area changes
  useEffect(() => {
    setCustomPositions({});
    setActiveZ('all');
    setRoomSearch('');
  }, [area.filename]);

  const { positions, zLevels } = useMemo(
    () => computeAreaMapLayout(rooms, customPositions),
    [rooms, customPositions]
  );

  const resetInfo = useMemo(() => buildRoomResetSummary(area), [area]);

  const currentRoom = useMemo(
    () => rooms.find((r) => r.vnum === selectedRoomVnum) || rooms[0] || null,
    [rooms, selectedRoomVnum]
  );

  const visibleRooms = useMemo(() => {
    const q = roomSearch.trim().toLocaleLowerCase('tr');
    return rooms.filter((r) => {
      const pos = positions.get(r.vnum);
      if (activeZ !== 'all' && pos && pos.z !== Number(activeZ)) return false;
      if (!q) return true;
      return (
        String(r.vnum).includes(q) ||
        (r.name || '').toLocaleLowerCase('tr').includes(q)
      );
    });
  }, [rooms, positions, activeZ, roomSearch]);

  const visibleSet = useMemo(() => new Set(visibleRooms.map((r) => r.vnum)), [visibleRooms]);
  const roomMap = useMemo(() => new Map(rooms.map((r) => [r.vnum, r])), [rooms]);

  const project = (p) => {
    if (mode !== 'layers') return { x: p.x * CELL_W, y: p.y * CELL_H - p.z * 22, z: p.z };
    const angle = Math.PI / 4 + rotation * Math.PI / 2;
    return {
      x: (p.x * Math.cos(angle) - p.y * Math.sin(angle)) * CELL_W,
      y: (p.x * Math.sin(angle) + p.y * Math.cos(angle)) * CELL_H - p.z * 138,
      z: p.z,
    };
  };

  const fitToScreen = () => {
    if (visibleRooms.length === 0 || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (const r of visibleRooms) {
      const p = positions.get(r.vnum);
      if (!p) continue;
      const { x: sx, y: sy } = project(p);
      minX = Math.min(minX, sx);
      maxX = Math.max(maxX, sx + NODE_W);
      minY = Math.min(minY, sy);
      maxY = Math.max(maxY, sy + NODE_H);
    }
    if (!isFinite(minX)) return;
    const contentW = Math.max(200, maxX - minX + 120);
    const contentH = Math.max(200, maxY - minY + 120);
    const nextZoom = Math.min(1.25, Math.min(rect.width / contentW, rect.height / contentH));
    setZoom(nextZoom);
    setPan({
      x: (rect.width - (maxX - minX) * nextZoom) / 2 - minX * nextZoom,
      y: (rect.height - (maxY - minY) * nextZoom) / 2 - minY * nextZoom,
    });
  };

  useEffect(() => {
    const timer = setTimeout(fitToScreen, 40);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [area.filename, activeZ, mode, rotation, roomSearch, rooms.length]);

  const centerOnRoom = (vnum) => {
    const p = positions.get(vnum);
    if (!p || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const { x, y } = project(p);
    const sx = x + NODE_W / 2;
    const sy = y + NODE_H / 2;
    setPan({
      x: rect.width / 2 - sx * zoom,
      y: rect.height / 2 - sy * zoom,
    });
  };

  const handleWheel = (e) => {
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    const nextZoom = Math.min(2.2, Math.max(0.005, zoom * factor));
    const rect = svgRef.current.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    setPan({
      x: mx - ((mx - pan.x) / zoom) * nextZoom,
      y: my - ((my - pan.y) / zoom) * nextZoom,
    });
    setZoom(nextZoom);
  };

  const handleMouseDownBg = (e) => {
    if (e.button !== 0) return;
    setPanning({ startX: e.clientX, startY: e.clientY, origPanX: pan.x, origPanY: pan.y });
  };

  const handleMouseMove = (e) => {
    if (draggingNode) {
      const dx = Math.round((e.clientX - draggingNode.startX) / (zoom * CELL_W));
      const dy = Math.round((e.clientY - draggingNode.startY) / (zoom * CELL_H));
      setCustomPositions((prev) => ({
        ...prev,
        [draggingNode.vnum]: {
          x: draggingNode.origX + dx,
          y: draggingNode.origY + dy,
          z: draggingNode.origZ,
        },
      }));
    } else if (panning) {
      setPan({
        x: panning.origPanX + (e.clientX - panning.startX),
        y: panning.origPanY + (e.clientY - panning.startY),
      });
    }
  };

  const handleMouseUp = () => {
    setDraggingNode(null);
    setPanning(null);
  };

  const handleAddRoom = () => {
    const minV = Number(area.areaData?.Minvnum || 1000);
    const used = new Set(rooms.map((r) => r.vnum));
    let nextVnum = rooms.length > 0 ? Math.max(...rooms.map((r) => r.vnum)) + 1 : minV;
    while (used.has(nextVnum)) nextVnum++;
    const newRoom = {
      vnum: nextVnum,
      name: `Yeni Oda #${nextVnum}`,
      description: 'Henüz tanımlanmamış bir oda.',
      areaNumber: 0,
      roomFlags: '0',
      sectorType: 0,
      healRate: 100,
      manaRate: 100,
      owner: '',
      exits: [],
      extraDescr: [],
    };
    onUpdateArea((prev) => ({
      ...prev,
      rooms: [...(prev.rooms || []), newRoom],
    }));
    onSelectRoom(nextVnum);
  };

  const handleUpdateRoom = (oldVnum, updated) => {
    onUpdateArea((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) => (r.vnum === oldVnum ? updated : r)),
    }));
    if (updated.vnum !== oldVnum) {
      onSelectRoom(updated.vnum);
    }
  };

  const handleDeleteRoom = (vnum) => {
    if (!window.confirm(`Oda #${vnum} silinsin mi?`)) return;
    onUpdateArea((prev) => {
      const nextRooms = prev.rooms
        .filter((r) => r.vnum !== vnum)
        .map((r) => ({
          ...r,
          exits: (r.exits || []).filter((ex) => ex.toVnum !== vnum),
        }));
      return { ...prev, rooms: nextRooms };
    });
  };

  const handleCreateReverseExit = (fromVnum, ex) => {
    const dirObj = DIRECTIONS.find((d) => d.id === Number(ex.dir));
    if (!dirObj) return;
    const revDir = dirObj.rev;
    onUpdateArea((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) => {
        if (r.vnum !== ex.toVnum) return r;
        const already = (r.exits || []).some((re) => Number(re.dir) === revDir);
        if (already) return r;
        return {
          ...r,
          exits: [
            ...(r.exits || []),
            {
              dir: revDir,
              description: ex.description || '',
              keyword: ex.keyword || '',
              locks: ex.locks || 0,
              key: ex.key ?? -1,
              toVnum: fromVnum,
            },
          ],
        };
      }),
    }));
  };

  const nodeCoords = (vnum) => {
    const p = positions.get(vnum);
    if (!p) return null;
    return project(p);
  };

  return (
    <div className="split-view">
      <div className="split-left">
        <div className="map-container">
          <div className="map-toolbar">
            <div className="map-toolbar-group map-modes" aria-label="Harita görünümü">
              {[['room', 'Oda çevresi'], ['flat', 'Bölge planı'], ['layers', 'Katmanlı 3B']].map(([id, label]) => (
                <button key={id} type="button" className="chip" aria-pressed={mode === id}
                  onClick={() => setMode(id)}>{label}</button>
              ))}
            </div>
            {mode !== 'room' && <>
            <div className="map-toolbar-group">
              <Search size={13} style={{ color: 'var(--text-muted)' }} />
              <input
                style={{
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  width: 150,
                  fontSize: 12,
                }}
                value={roomSearch}
                onChange={(e) => setRoomSearch(e.target.value)}
                placeholder="Oda ara (#vnum / ad)..."
              />
              {zLevels.length > 1 && (
                <>
                  <Layers size={13} style={{ color: 'var(--gold)', marginLeft: 4 }} />
                  <select
                    className="select"
                    style={{ width: 105, padding: '3px 6px', fontSize: 11.5 }}
                    aria-label="Kat seçimi"
                    value={activeZ}
                    onChange={(e) => setActiveZ(e.target.value)}
                  >
                    <option value="all">Tüm Katlar ({zLevels.length})</option>
                    {zLevels.map((z) => (
                      <option key={z} value={z}>
                        Kat Z={z}
                      </option>
                    ))}
                  </select>
                </>
              )}
            </div>

            <div className="map-toolbar-group">
              <button type="button" className="btn btn-sm btn-gold" onClick={handleAddRoom}>
                <Plus size={13} /> Yeni Oda
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setZoom((z) => Math.min(2.2, z * 1.2))}
                title="Yakınlaştır"
              >
                <ZoomIn size={13} />
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setZoom((z) => Math.max(0.005, z / 1.2))}
                title="Uzaklaştır"
              >
                <ZoomOut size={13} />
              </button>
              <button type="button" className="btn btn-sm" onClick={fitToScreen} title="Haritayı Sığdır">
                <Maximize2 size={13} />
              </button>
              {currentRoom && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => centerOnRoom(currentRoom.vnum)}
                  title="Seçili Odaya Odaklan"
                >
                  Odaklan
                </button>
              )}
              {mode === 'layers' && (
                <button type="button" className="btn btn-sm" onClick={() => setRotation((n) => (n + 1) % 4)}>
                  <RotateCcw size={12} /> Döndür
                </button>
              )}
              {Object.keys(customPositions).length > 0 && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setCustomPositions({})}
                  title="Otomatik yerleşime dön"
                >
                  <RotateCcw size={12} />
                </button>
              )}
            </div>
            </>}
          </div>

          {rooms.length === 0 ? (
            <div
              style={{
                height: '100%',
                display: 'grid',
                placeItems: 'center',
                color: 'var(--text-muted)',
                textAlign: 'center',
              }}
            >
              <div>
                <p>Bu dosyada oda (#ROOMS) kaydı bulunmuyor.</p>
                <button type="button" className="btn btn-gold" onClick={handleAddRoom}>
                  <Plus size={14} /> İlk Odayı Oluştur
                </button>
              </div>
            </div>
          ) : mode === 'room' ? (
            <RoomNeighborhood room={currentRoom} roomMap={roomMap} worldIndex={worldIndex}
              onSelectRoom={onSelectRoom} onNavigateExternal={onNavigateExternal} />
          ) : (
            <svg
              ref={svgRef}
              width="100%"
              height="100%"
              onWheel={handleWheel}
              onMouseDown={handleMouseDownBg}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              style={{ cursor: panning ? 'grabbing' : 'grab', display: 'block' }}
            >
              <defs>
                <marker
                  id="arrow-gold"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#dfb358" />
                </marker>
                <marker
                  id="arrow-oneway"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
                </marker>
                <marker
                  id="arrow-portal"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#58a6ff" />
                </marker>
              </defs>

              <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                {/* Exit Edges */}
                {visibleRooms.map((r) => {
                  const from = nodeCoords(r.vnum);
                  if (!from) return null;
                  const cx1 = from.x + NODE_W / 2;
                  const cy1 = from.y + NODE_H / 2;

                  return (r.exits || []).map((ex, i) => {
                    const target = roomMap.get(ex.toVnum);
                    const dirObj = DIRECTIONS.find((d) => d.id === Number(ex.dir));
                    if (target && visibleSet.has(target.vnum)) {
                      const to = nodeCoords(target.vnum);
                      if (!to) return null;
                      const cx2 = to.x + NODE_W / 2;
                      const cy2 = to.y + NODE_H / 2;
                      const isVertical = Number(ex.dir) === 4 || Number(ex.dir) === 5;
                      const hasReverse = (target.exits || []).some(
                        (re) => re.toVnum === r.vnum && re.dir === dirObj?.rev
                      );
                      const isSelectedEdge =
                        currentRoom && (currentRoom.vnum === r.vnum || currentRoom.vnum === target.vnum);
                      const isDoor = Number(ex.locks || 0) > 0;

                      // Avoid drawing duplicate straight edges for bidirectional unless curved
                      if (hasReverse && r.vnum > target.vnum) return null;

                      const mx = (cx1 + cx2) / 2;
                      const my = (cy1 + cy2) / 2;

                      return (
                        <g key={`${r.vnum}-${ex.dir}-${i}`}>
                          <line
                            x1={cx1}
                            y1={cy1}
                            x2={cx2}
                            y2={cy2}
                            stroke={
                              isSelectedEdge
                                ? '#f5cf7b'
                                : isVertical
                                  ? '#b689ff'
                                  : hasReverse
                                    ? 'rgba(212, 168, 83, 0.42)'
                                    : '#f59e0b'
                            }
                            strokeWidth={isSelectedEdge ? 2.4 : 1.6}
                            strokeDasharray={isVertical ? '4 4' : undefined}
                            markerEnd={!hasReverse ? 'url(#arrow-oneway)' : undefined}
                          />
                          {isDoor && (
                            <rect
                              x={mx - 5}
                              y={my - 5}
                              width={10}
                              height={10}
                              rx={2}
                              fill="#151822"
                              stroke="#ef6461"
                              strokeWidth={1.5}
                            />
                          )}
                        </g>
                      );
                    }

                    // Cross-area exit stub
                    if (!target && dirObj) {
                      const stubLen = 46;
                      const dx = dirObj.dx !== 0 ? dirObj.dx : dirObj.dz * 0.65;
                      const dy = dirObj.dy !== 0 ? dirObj.dy : -dirObj.dz * 0.65;
                      const ex2 = cx1 + dx * (NODE_W / 2 + stubLen);
                      const ey2 = cy1 + dy * (NODE_H / 2 + stubLen);
                      const worldDest = worldIndex.rooms?.[ex.toVnum];

                      return (
                        <g
                          key={`${r.vnum}-ext-${ex.dir}-${i}`}
                          style={{ cursor: worldDest ? 'pointer' : 'default' }}
                          onClick={(ev) => {
                            ev.stopPropagation();
                            if (worldDest) onNavigateExternal(worldDest.filename, ex.toVnum);
                          }}
                        >
                          <line
                            x1={cx1}
                            y1={cy1}
                            x2={ex2}
                            y2={ey2}
                            stroke="#58a6ff"
                            strokeWidth={1.6}
                            strokeDasharray="4 3"
                            markerEnd="url(#arrow-portal)"
                          />
                          <rect
                            x={ex2 - 34}
                            y={ey2 - 11}
                            width={68}
                            height={20}
                            rx={5}
                            fill="#0e1a2b"
                            stroke="#58a6ff"
                            strokeWidth={1}
                          />
                          <text
                            x={ex2}
                            y={ey2 + 3}
                            textAnchor="middle"
                            fill="#93c5fd"
                            fontSize={9.5}
                            fontFamily="JetBrains Mono, monospace"
                          >
                            → #{ex.toVnum}
                          </text>
                        </g>
                      );
                    }
                    return null;
                  });
                })}

                {/* Room Nodes */}
                {visibleRooms.map((r) => {
                  const c = nodeCoords(r.vnum);
                  if (!c) return null;
                  const sector =
                    SECTOR_TYPES.find((s) => s.id === Number(r.sectorType)) || SECTOR_TYPES[0];
                  const isSelected = currentRoom?.vnum === r.vnum;
                  const mobs = resetInfo.roomMobs.get(r.vnum)?.length || 0;
                  const objs = resetInfo.roomObjs.get(r.vnum)?.length || 0;
                  const hasUp = (r.exits || []).some((e) => Number(e.dir) === 4);
                  const hasDown = (r.exits || []).some((e) => Number(e.dir) === 5);
                  const isSafe = (r.roomFlags || '').includes('K');
                  const isDark = (r.roomFlags || '').includes('A');

                  return (
                    <g
                      key={r.vnum}
                      transform={`translate(${c.x}, ${c.y})`}
                      style={{ cursor: 'pointer' }}
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        onSelectRoom(r.vnum);
                        const p = positions.get(r.vnum);
                        if (mode === 'layers') return;
                        setDraggingNode({
                          vnum: r.vnum,
                          startX: e.clientX,
                          startY: e.clientY,
                          origX: p.x,
                          origY: p.y,
                          origZ: p.z,
                        });
                      }}
                    >
                      <rect
                        width={NODE_W}
                        height={NODE_H}
                        rx={8}
                        fill={sector.bg}
                        stroke={isSelected ? '#f5cf7b' : sector.color}
                        strokeWidth={isSelected ? 2.6 : 1.3}
                      />
                      {isSelected && (
                        <rect
                          x={-4}
                          y={-4}
                          width={NODE_W + 8}
                          height={NODE_H + 8}
                          rx={11}
                          fill="none"
                          stroke="rgba(245, 207, 123, 0.35)"
                          strokeWidth={2}
                        />
                      )}

                      {/* Top bar: VNUM + indicators */}
                      <text
                        x={8}
                        y={16}
                        fill={isSelected ? '#f5cf7b' : sector.color}
                        fontSize={10.5}
                        fontWeight={700}
                        fontFamily="JetBrains Mono, monospace"
                      >
                        #{r.vnum}
                      </text>

                      <text
                        x={NODE_W - 8}
                        y={16}
                        textAnchor="end"
                        fill="#b5ad9e"
                        fontSize={9.5}
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {hasUp ? '▲' : ''}
                        {hasDown ? '▼' : ''}
                        {isSafe ? ' 🛡' : ''}
                        {isDark ? ' ☾' : ''}
                      </text>

                      {/* Room Name */}
                      <text
                        x={8}
                        y={34}
                        fill="#ede5d4"
                        fontSize={10.8}
                        fontWeight={600}
                      >
                        {(r.name || 'Oda').slice(0, 17)}
                        {(r.name || '').length > 17 ? '…' : ''}
                      </text>

                      {/* Bottom counters: mobs & objs */}
                      <text
                        x={8}
                        y={54}
                        fill="#787268"
                        fontSize={9.5}
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {sector.name.slice(0, 8)}
                      </text>
                      {mobs > 0 && (
                        <g transform={`translate(${NODE_W - 44}, 43)`}>
                          <rect width={19} height={14} rx={4} fill="rgba(239,100,97,0.22)" />
                          <text
                            x={9.5}
                            y={10.5}
                            textAnchor="middle"
                            fill="#fca5a5"
                            fontSize={9}
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {mobs}M
                          </text>
                        </g>
                      )}
                      {objs > 0 && (
                        <g transform={`translate(${NODE_W - 22}, 43)`}>
                          <rect width={17} height={14} rx={4} fill="rgba(88,166,255,0.22)" />
                          <text
                            x={8.5}
                            y={10.5}
                            textAnchor="middle"
                            fill="#93c5fd"
                            fontSize={9}
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {objs}E
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </g>
            </svg>
          )}

          {mode !== 'room' && <div className="map-legend">
            {SECTOR_TYPES.slice(0, 8).map((s) => (
              <span key={s.id} className="legend-item">
                <span className="legend-dot" style={{ background: s.color }} />
                {s.label.split(' ')[0]}
              </span>
            ))}
            <span className="legend-item">
              <span className="legend-dot" style={{ background: '#58a6ff' }} />
              Bölge Dışı Geçit
            </span>
            <span className="legend-item">
              <span className="legend-dot" style={{ background: '#f59e0b' }} />
              Tek Yön
            </span>
          </div>}
        </div>
      </div>

      <div className="split-right">
        <RoomEditor
          area={area}
          room={currentRoom}
          roomResetInfo={resetInfo}
          worldIndex={worldIndex}
          onUpdateRoom={handleUpdateRoom}
          onDeleteRoom={handleDeleteRoom}
          onSelectRoom={(vnum) => {
            onSelectRoom(vnum);
            centerOnRoom(vnum);
          }}
          onNavigateExternal={onNavigateExternal}
          onCreateReverseExit={handleCreateReverseExit}
        />
      </div>
    </div>
  );
}
