import React, { useMemo, useState } from 'react';
import { DIRECTIONS, OWEAR_LOCATIONS } from '../../shared/mangusTables.js';
import { Plus, Trash2, ArrowUp, ArrowDown, MessageSquare } from 'lucide-react';

const RESET_BADGES = {
  M: { label: 'M · Yaratık Koy', cls: 'badge-crimson' },
  E: { label: 'E · Yaratığa Giy', cls: 'badge-gold' },
  G: { label: 'G · Yaratığa Ver', cls: 'badge-arcane' },
  O: { label: 'O · Odaya Eşya', cls: 'badge-emerald' },
  P: { label: 'P · Kabın İçine', cls: 'badge-violet' },
  D: { label: 'D · Kapı Durumu', cls: 'badge' },
  R: { label: 'R · Çıkış Karıştır', cls: 'badge' },
  '*': { label: '* · Yorum', cls: 'badge' },
};

export default function ResetsView({ area, onUpdateArea, worldIndex, onJumpToRoom }) {
  const resets = area.resets || [];
  const [filterCmd, setFilterCmd] = useState('ALL');

  const mobMap = useMemo(() => new Map((area.mobiles || []).map((m) => [m.vnum, m])), [area.mobiles]);
  const objMap = useMemo(() => new Map((area.objects || []).map((o) => [o.vnum, o])), [area.objects]);
  const roomMap = useMemo(() => new Map((area.rooms || []).map((r) => [r.vnum, r])), [area.rooms]);

  const mobLabel = (v) => mobMap.get(v)?.shortDescr || worldIndex.mobiles?.[v]?.shortDescr || `Yaratık #${v}`;
  const objLabel = (v) => objMap.get(v)?.shortDescr || worldIndex.objects?.[v]?.shortDescr || `Eşya #${v}`;
  const roomLabel = (v) => roomMap.get(v)?.name || worldIndex.rooms?.[v]?.name || `Oda #${v}`;

  const updateReset = (idx, patch) => {
    onUpdateArea((prev) => ({
      ...prev,
      resets: prev.resets.map((r, i) => (i === idx ? { ...r, ...patch } : r)),
    }));
  };

  const removeReset = (idx) => {
    onUpdateArea((prev) => ({
      ...prev,
      resets: prev.resets.filter((_, i) => i !== idx),
    }));
  };

  const moveReset = (idx, delta) => {
    const target = idx + delta;
    if (target < 0 || target >= resets.length) return;
    onUpdateArea((prev) => {
      const next = [...prev.resets];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return { ...prev, resets: next };
    });
  };

  const addReset = (command) => {
    const firstRoom = area.rooms?.[0]?.vnum || 0;
    const firstMob = area.mobiles?.[0]?.vnum || 0;
    const firstObj = area.objects?.[0]?.vnum || 0;
    let entry;
    if (command === '*') {
      entry = { command: '*', comment: 'Yeni yorum' };
    } else if (command === 'M') {
      entry = { command: 'M', ifFlag: 0, arg1: firstMob, arg2: 1, arg3: firstRoom, arg4: 1, comment: '' };
    } else if (command === 'O') {
      entry = { command: 'O', ifFlag: 0, arg1: firstObj, arg2: 0, arg3: firstRoom, arg4: 0, comment: '' };
    } else if (command === 'E') {
      entry = { command: 'E', ifFlag: 1, arg1: firstObj, arg2: 0, arg3: 16, arg4: 0, comment: '' };
    } else if (command === 'G') {
      entry = { command: 'G', ifFlag: 1, arg1: firstObj, arg2: 0, arg3: 0, arg4: 0, comment: '' };
    } else if (command === 'P') {
      entry = { command: 'P', ifFlag: 1, arg1: firstObj, arg2: 1, arg3: firstObj, arg4: 1, comment: '' };
    } else if (command === 'D') {
      entry = { command: 'D', ifFlag: 0, arg1: firstRoom, arg2: 0, arg3: 1, arg4: 0, comment: '' };
    } else {
      entry = { command: 'R', ifFlag: 0, arg1: firstRoom, arg2: 4, arg3: 0, arg4: 0, comment: '' };
    }
    onUpdateArea((prev) => ({
      ...prev,
      resets: [...(prev.resets || []), entry],
    }));
  };

  return (
    <div className="scroll-pane">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
        <div className="sidebar-filters">
          {['ALL', 'M', 'E', 'G', 'O', 'P', 'D', 'R', '*'].map((cmd) => (
            <button
              key={cmd}
              type="button"
              className={`chip ${filterCmd === cmd ? 'active' : ''}`}
              onClick={() => setFilterCmd(cmd)}
            >
              {cmd === 'ALL' ? `Tümü (${resets.length})` : cmd}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {['M', 'O', 'E', 'G', 'P', 'D', 'R', '*'].map((cmd) => (
            <button
              key={cmd}
              type="button"
              className="btn btn-sm btn-gold"
              onClick={() => addReset(cmd)}
            >
              <Plus size={12} /> {cmd}
            </button>
          ))}
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 52 }}>#</th>
              <th style={{ width: 150 }}>Komut</th>
              <th>Parametreler &amp; Anlam</th>
              <th style={{ width: 200 }}>Yorum</th>
              <th style={{ width: 110 }}>İşlem</th>
            </tr>
          </thead>
          <tbody>
            {resets.map((rs, idx) => {
              if (filterCmd !== 'ALL' && rs.command !== filterCmd) return null;
              const badge = RESET_BADGES[rs.command] || { label: rs.command, cls: 'badge' };
              const isIndented = rs.command === 'E' || rs.command === 'G' || rs.command === 'P';

              return (
                <tr key={idx}>
                  <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                    {idx + 1}
                  </td>
                  <td>
                    <span className={`badge ${badge.cls}`} style={{ marginLeft: isIndented ? 14 : 0 }}>
                      {badge.label}
                    </span>
                  </td>
                  <td>
                    {rs.command === '*' ? (
                      <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
                        <MessageSquare size={12} style={{ marginRight: 5, verticalAlign: 'middle' }} />
                        Yorum satırı
                      </span>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                          <input
                            type="number"
                            className="input input-mono"
                            style={{ width: 56, padding: '3px 6px' }}
                            value={rs.ifFlag ?? 0}
                            onChange={(e) => updateReset(idx, { ifFlag: Number(e.target.value) })}
                            title="if_flag (genelde M/O/D için 0, E/G/P için 1)"
                          />
                          <input
                            type="number"
                            className="input input-mono"
                            style={{ width: 84, padding: '3px 6px' }}
                            value={rs.arg1 ?? 0}
                            onChange={(e) => updateReset(idx, { arg1: Number(e.target.value) })}
                            title="arg1"
                          />
                          {rs.command === 'D' ? (
                            <select
                              className="select"
                              style={{ width: 115, padding: '3px 6px' }}
                              value={rs.arg2 ?? 0}
                              onChange={(e) => updateReset(idx, { arg2: Number(e.target.value) })}
                            >
                              {DIRECTIONS.map((d) => (
                                <option key={d.id} value={d.id}>
                                  {d.label}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="number"
                              className="input input-mono"
                              style={{ width: 70, padding: '3px 6px' }}
                              value={rs.arg2 ?? 0}
                              onChange={(e) => updateReset(idx, { arg2: Number(e.target.value) })}
                              title="arg2 (limit / max world / dirs)"
                            />
                          )}

                          {rs.command !== 'G' && rs.command !== 'R' && (
                            rs.command === 'E' ? (
                              <select
                                className="select"
                                style={{ width: 175, padding: '3px 6px' }}
                                value={rs.arg3 ?? 0}
                                onChange={(e) => updateReset(idx, { arg3: Number(e.target.value) })}
                              >
                                {OWEAR_LOCATIONS.map((w) => (
                                  <option key={w.id} value={w.id}>
                                    {w.label}
                                  </option>
                                ))}
                              </select>
                            ) : rs.command === 'D' ? (
                              <select
                                className="select"
                                style={{ width: 135, padding: '3px 6px' }}
                                value={rs.arg3 ?? 0}
                                onChange={(e) => updateReset(idx, { arg3: Number(e.target.value) })}
                              >
                                <option value={0}>0: Açık</option>
                                <option value={1}>1: Kapalı</option>
                                <option value={2}>2: Kilitli</option>
                              </select>
                            ) : (
                              <input
                                type="number"
                                className="input input-mono"
                                style={{ width: 84, padding: '3px 6px' }}
                                value={rs.arg3 ?? 0}
                                onChange={(e) => updateReset(idx, { arg3: Number(e.target.value) })}
                                title="arg3 (oda veya kap VNUM)"
                              />
                            )
                          )}

                          {(rs.command === 'M' || rs.command === 'P') && (
                            <input
                              type="number"
                              className="input input-mono"
                              style={{ width: 64, padding: '3px 6px' }}
                              value={rs.arg4 ?? 1}
                              onChange={(e) => updateReset(idx, { arg4: Number(e.target.value) })}
                              title="arg4 (oda içi adet)"
                            />
                          )}
                        </div>

                        <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                          {rs.command === 'M' && (
                            <>
                              <strong>{mobLabel(rs.arg1)}</strong> (#{rs.arg1}) →{' '}
                              <button
                                type="button"
                                className="btn-ghost"
                                style={{ border: 'none', padding: 0, cursor: 'pointer', color: 'var(--gold)' }}
                                onClick={() => roomMap.has(rs.arg3) && onJumpToRoom(rs.arg3)}
                              >
                                {roomLabel(rs.arg3)} (#{rs.arg3})
                              </button>{' '}
                              [dünya maks: {rs.arg2}, oda maks: {rs.arg4}]
                            </>
                          )}
                          {rs.command === 'O' && (
                            <>
                              <strong>{objLabel(rs.arg1)}</strong> (#{rs.arg1}) →{' '}
                              <button
                                type="button"
                                className="btn-ghost"
                                style={{ border: 'none', padding: 0, cursor: 'pointer', color: 'var(--gold)' }}
                                onClick={() => roomMap.has(rs.arg3) && onJumpToRoom(rs.arg3)}
                              >
                                {roomLabel(rs.arg3)} (#{rs.arg3})
                              </button>
                            </>
                          )}
                          {rs.command === 'E' && (
                            <>
                              Giy: <strong>{objLabel(rs.arg1)}</strong> (#{rs.arg1})
                            </>
                          )}
                          {rs.command === 'G' && (
                            <>
                              Envantere ekle: <strong>{objLabel(rs.arg1)}</strong> (#{rs.arg1})
                            </>
                          )}
                          {rs.command === 'P' && (
                            <>
                              <strong>{objLabel(rs.arg1)}</strong> (#{rs.arg1}) → içine:{' '}
                              <strong>{objLabel(rs.arg3)}</strong> (#{rs.arg3}) [×{rs.arg4}]
                            </>
                          )}
                          {rs.command === 'D' && (
                            <>
                              Kapı: <strong>{roomLabel(rs.arg1)}</strong> (#{rs.arg1})
                            </>
                          )}
                          {rs.command === 'R' && (
                            <>
                              Çıkışları karıştır: <strong>{roomLabel(rs.arg1)}</strong> (#{rs.arg1}) (ilk {rs.arg2} yön)
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </td>
                  <td>
                    <input
                      className="input"
                      style={{ padding: '4px 7px', fontSize: 11.5 }}
                      value={rs.comment || ''}
                      onChange={(e) => updateReset(idx, { comment: e.target.value })}
                      placeholder="Yorum..."
                    />
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button type="button" className="btn btn-sm" onClick={() => moveReset(idx, -1)}>
                        <ArrowUp size={12} />
                      </button>
                      <button type="button" className="btn btn-sm" onClick={() => moveReset(idx, 1)}>
                        <ArrowDown size={12} />
                      </button>
                      <button type="button" className="btn btn-sm btn-danger" onClick={() => removeReset(idx)}>
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
