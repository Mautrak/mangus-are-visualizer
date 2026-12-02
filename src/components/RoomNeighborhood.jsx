import React from 'react';
import { DIRECTIONS, SECTOR_TYPES } from '../../shared/mangusTables.js';

// Isometric axes keep north/south, east/west and vertical exits visually distinct.
function exitPosition(direction) {
  return {
    x: (direction.dx - direction.dy) * 166,
    y: (direction.dx + direction.dy) * 82 - direction.dz * 167,
  };
}

export default function RoomNeighborhood({ room, roomMap, worldIndex, onSelectRoom, onNavigateExternal }) {
  const sector = SECTOR_TYPES.find((item) => item.id === room.sectorType);
  const exits = room.exits.flatMap((exit) => {
    const direction = DIRECTIONS.find((item) => item.id === exit.dir);
    if (!direction) return [];
    const local = roomMap.get(exit.toVnum);
    const destination = local || worldIndex.rooms?.[exit.toVnum];
    return [{ exit, direction, local, destination, ...exitPosition(direction) }];
  });

  return (
    <svg className="neighborhood" viewBox="-262 -226 524 452" aria-label={room.name + ' ve çıkışları'}>
      <g fill="none" stroke="#252934" strokeWidth="0.8" aria-hidden="true">
        {Array.from({ length: 13 }, (_, index) => {
          const offset = (index - 6) * 54;
          return <path key={index} d={`M ${offset - 240} -120 l480 240 M ${offset - 240} 120 l480 -240`} />;
        })}
      </g>
      {exits.map(({ exit, direction, local, x, y }, i) => (
        <line key={i} x1="0" y1="0" x2={x} y2={y}
          stroke={local ? '#b39b62' : '#78bada'} strokeWidth="2"
          strokeDasharray={direction.dz || !local ? '5 4' : undefined} />
      ))}
      {exits.map(({ exit, direction, local, destination, x, y }, i) => {
        const navigate = () => {
          if (local) onSelectRoom(exit.toVnum);
          else if (destination) onNavigateExternal(destination.filename, exit.toVnum);
        };
        const name = destination?.name || 'Bilinmeyen oda';
        const title = direction.label + ' · ' + name + ' #' + exit.toVnum;
        return (
          <g key={i} transform={`translate(${x} ${y})`}
            className={'neighbor ' + (local ? '' : 'portal')} role="button" aria-label={title}
            tabIndex={destination ? 0 : -1} aria-disabled={!destination} onClick={navigate}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); navigate(); }
            }}>
            <title>{title}</title>
            <path className="room-slab" d="M-76 -29 H65 L76 -18 V26 L69 33 H-67 L-76 24 Z" />
            <text textAnchor="middle" y="-11" className="direction-label">{direction.label.split(' ')[0]} · #{exit.toVnum}</text>
            <text textAnchor="middle" y="10" className="room-label">{name.length > 20 ? name.slice(0, 19) + '…' : name}</text>
            {!local && destination && <text textAnchor="middle" y="24" className="portal-label">{destination.areaName}</text>}
          </g>
        );
      })}
      <g textAnchor="middle" className="current-slab">
        <title>{room.name}</title>
        <path d="M-88 -33 H77 L88 -22 V24 L77 35 H-77 L-88 24 Z" />
        <text y="-14" className="direction-label">#{room.vnum}</text>
        <text y="6" className="room-label">{room.name.length > 22 ? room.name.slice(0, 21) + '…' : room.name}</text>
        <text y="23" className="portal-label">{sector?.label.split(' (')[0]}</text>
      </g>
    </svg>
  );
}
