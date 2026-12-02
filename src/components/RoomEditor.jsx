import React, { useState } from 'react';
import {
  DIRECTIONS,
  EXIT_LOCK_TYPES,
  ROOM_FLAGS,
  SECTOR_TYPES,
} from '../../shared/mangusTables.js';
import FlagPicker from './FlagPicker.jsx';
import { Plus, Trash2, ArrowLeftRight, ExternalLink, Compass, Terminal } from 'lucide-react';

export default function RoomEditor({
  area,
  room,
  roomResetInfo,
  worldIndex,
  onUpdateRoom,
  onDeleteRoom,
  onSelectRoom,
  onNavigateExternal,
  onCreateReverseExit,
}) {
  const [subTab, setSubTab] = useState('mud'); // 'mud' | 'edit' | 'exits' | 'extras'

  if (!room) {
    return (
      <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>
        Haritadan bir oda seçin veya yeni bir oda oluşturun.
      </div>
    );
  }

  const sector = SECTOR_TYPES.find((s) => s.id === Number(room.sectorType)) || SECTOR_TYPES[0];
  const exitByDir = new Map((room.exits || []).map((ex) => [Number(ex.dir), ex]));
  const areaRoomMap = new Map((area.rooms || []).map((r) => [r.vnum, r]));

  const updateField = (key, val) => {
    onUpdateRoom(room.vnum, { ...room, [key]: val });
  };

  const updateExit = (idx, patch) => {
    const next = [...(room.exits || [])];
    next[idx] = { ...next[idx], ...patch };
    updateField('exits', next);
  };

  const addExit = (dirId = 0) => {
    const used = new Set((room.exits || []).map((e) => Number(e.dir)));
    let chosen = dirId;
    if (used.has(chosen)) {
      const avail = DIRECTIONS.find((d) => !used.has(d.id));
      if (!avail) return;
      chosen = avail.id;
    }
    const next = [
      ...(room.exits || []),
      { dir: chosen, description: '', keyword: '', locks: 0, key: -1, toVnum: room.vnum },
    ];
    updateField('exits', next);
    setSubTab('exits');
  };

  const removeExit = (idx) => {
    const next = (room.exits || []).filter((_, i) => i !== idx);
    updateField('exits', next);
  };

  const addExtraDescr = () => {
    updateField('extraDescr', [
      ...(room.extraDescr || []),
      { keyword: 'nesne', description: '' },
    ]);
  };

  const updateExtraDescr = (idx, patch) => {
    const next = [...(room.extraDescr || [])];
    next[idx] = { ...next[idx], ...patch };
    updateField('extraDescr', next);
  };

  const removeExtraDescr = (idx) => {
    updateField('extraDescr', (room.extraDescr || []).filter((_, i) => i !== idx));
  };

  const handleCompassClick = (dirId) => {
    const ex = exitByDir.get(dirId);
    if (!ex) return;
    if (areaRoomMap.has(ex.toVnum)) {
      onSelectRoom(ex.toVnum);
    } else if (worldIndex.rooms?.[ex.toVnum]) {
      onNavigateExternal(worldIndex.rooms[ex.toVnum].filename, ex.toVnum);
    }
  };

  const compassCell = (dirId, label) => {
    const ex = exitByDir.get(dirId);
    const isExt = ex && !areaRoomMap.has(ex.toVnum);
    return (
      <button
        type="button"
        className={`compass-btn ${ex ? 'has-exit' : ''} ${isExt ? 'ext-exit' : ''}`}
        disabled={!ex}
        onClick={() => handleCompassClick(dirId)}
        title={
          ex
            ? `${label} → #${ex.toVnum} (${
                areaRoomMap.get(ex.toVnum)?.name ||
                worldIndex.rooms?.[ex.toVnum]?.name ||
                'Dış/Bilinmeyen'
              })`
            : `${label}: Çıkış yok`
        }
      >
        {label}
      </button>
    );
  };

  const mobsHere = roomResetInfo?.roomMobs?.get(room.vnum) || [];
  const objsHere = roomResetInfo?.roomObjs?.get(room.vnum) || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div
        style={{
          padding: '12px 14px',
          borderBottom: '1px solid var(--border-subtle)',
          background: 'var(--bg-panel)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className="badge badge-gold">#{room.vnum}</span>
              <span
                className="badge"
                style={{ borderColor: sector.color, color: sector.color, background: sector.bg }}
              >
                {sector.label}
              </span>
            </div>
            <h3
              style={{
                margin: '5px 0 0',
                fontFamily: 'var(--font-display)',
                fontSize: 15,
                color: 'var(--text-parchment)',
              }}
            >
              {room.name || '(İsimsiz Oda)'}
            </h3>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-danger"
            onClick={() => onDeleteRoom(room.vnum)}
            title="Bu odayı sil"
          >
            <Trash2 size={13} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: 4, marginTop: 10 }}>
          {[
            { id: 'mud', label: 'MUD Görünümü', icon: <Terminal size={12} /> },
            { id: 'edit', label: 'Düzenle' },
            { id: 'exits', label: `Çıkışlar (${(room.exits || []).length})` },
            { id: 'extras', label: `Ekstra (${(room.extraDescr || []).length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              className={`chip ${subTab === t.id ? 'active' : ''}`}
              onClick={() => setSubTab(t.id)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {subTab === 'mud' && (
          <>
            <div className="mud-terminal">
              <div className="mud-room-title">
                {room.name} <span style={{ color: '#64748b', fontWeight: 400 }}>[#{room.vnum}]</span>
              </div>
              <div style={{ whiteSpace: 'pre-wrap' }}>{room.description || '(Açıklama yok)'}</div>

              {(room.extraDescr || []).length > 0 && (
                <div style={{ marginTop: 8, fontSize: 11, color: '#94a3b8' }}>
                  Bakılabilir kelimeler:{' '}
                  {room.extraDescr.map((ed, i) => (
                    <span key={i} className="badge" style={{ marginRight: 4, fontSize: 10 }}>
                      {ed.keyword}
                    </span>
                  ))}
                </div>
              )}

              <div className="mud-exits-line">
                [Çıkışlar:{' '}
                {(room.exits || []).length === 0
                  ? 'yok'
                  : room.exits
                      .map((e) => {
                        const d = DIRECTIONS.find((x) => x.id === Number(e.dir));
                        return d ? d.name.toLowerCase() : e.dir;
                      })
                      .join(' ')}
                ]
              </div>

              {objsHere.map((o, idx) => (
                <div key={idx} className="mud-obj-line">
                  • {o.obj?.description || o.obj?.shortDescr || `Eşya #${o.objVnum}`}
                  {o.contents.length > 0 && (
                    <span style={{ color: '#64748b' }}>
                      {' '}
                      (içinde: {o.contents.map((c) => c.obj?.shortDescr || `#${c.objVnum}`).join(', ')})
                    </span>
                  )}
                </div>
              ))}

              {mobsHere.map((m, idx) => (
                <div key={idx} className="mud-mob-line">
                  • {m.mob?.longDescr?.trim() || m.mob?.shortDescr || `Yaratık #${m.mobVnum}`}{' '}
                  <span style={{ color: '#64748b' }}>
                    (Sv.{m.mob?.level ?? '?'}, #{m.mobVnum})
                  </span>
                </div>
              ))}
            </div>

            <div className="card">
              <div className="card-title">
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Compass size={14} /> Yön Pusulası (Yürü)
                </span>
              </div>
              <div className="compass-grid">
                <div />
                {compassCell(0, 'K')}
                {compassCell(4, 'Y')}
                {compassCell(3, 'B')}
                <div
                  style={{
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: 10,
                    color: 'var(--text-muted)',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  #{room.vnum}
                </div>
                {compassCell(1, 'D')}
                <div />
                {compassCell(2, 'G')}
                {compassCell(5, 'A')}
              </div>

              <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 5 }}>
                {(room.exits || []).map((ex, idx) => {
                  const d = DIRECTIONS.find((x) => x.id === Number(ex.dir));
                  const localTarget = areaRoomMap.get(ex.toVnum);
                  const worldTarget = worldIndex.rooms?.[ex.toVnum];
                  return (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '5px 8px',
                        borderRadius: 6,
                        background: 'var(--bg-input)',
                        border: '1px solid var(--border-subtle)',
                        fontSize: 12,
                      }}
                    >
                      <span>
                        <strong style={{ color: 'var(--gold)' }}>{d?.label || `D${ex.dir}`}</strong>{' '}
                        → #{ex.toVnum}{' '}
                        <span style={{ color: 'var(--text-secondary)' }}>
                          {localTarget
                            ? localTarget.name
                            : worldTarget
                              ? `${worldTarget.name} [${worldTarget.areaName}]`
                              : '(Tanımsız VNUM)'}
                        </span>
                      </span>
                      {localTarget ? (
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost"
                          onClick={() => onSelectRoom(ex.toVnum)}
                        >
                          Git
                        </button>
                      ) : worldTarget ? (
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost"
                          style={{ color: 'var(--arcane)' }}
                          onClick={() => onNavigateExternal(worldTarget.filename, ex.toVnum)}
                        >
                          <ExternalLink size={12} /> Bölgeye Git
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {subTab === 'edit' && (
          <div className="form-grid">
            <div className="field">
              <label>Oda VNUM</label>
              <input
                type="number"
                className="input input-mono"
                value={room.vnum}
                onChange={(e) => updateField('vnum', Number(e.target.value))}
              />
            </div>
            <div className="field">
              <label>Sektör Türü</label>
              <select
                className="select"
                value={room.sectorType}
                onChange={(e) => updateField('sectorType', Number(e.target.value))}
              >
                {SECTOR_TYPES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id}: {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field full">
              <label>Oda Adı</label>
              <input
                className="input"
                value={room.name || ''}
                onChange={(e) => updateField('name', e.target.value)}
              />
            </div>
            <div className="field full">
              <label>Oda Açıklaması</label>
              <textarea
                className="textarea"
                rows={6}
                value={room.description || ''}
                onChange={(e) => updateField('description', e.target.value)}
              />
            </div>
            <div className="field">
              <label>Can Yenileme (Heal %)</label>
              <input
                type="number"
                className="input input-mono"
                value={room.healRate ?? 100}
                onChange={(e) => updateField('healRate', Number(e.target.value))}
              />
            </div>
            <div className="field">
              <label>Mana Yenileme (Mana %)</label>
              <input
                type="number"
                className="input input-mono"
                value={room.manaRate ?? 100}
                onChange={(e) => updateField('manaRate', Number(e.target.value))}
              />
            </div>
            <div className="field full">
              <label>Oda Sahibi (Owner - isteğe bağlı)</label>
              <input
                className="input"
                value={room.owner || ''}
                onChange={(e) => updateField('owner', e.target.value)}
              />
            </div>
            <FlagPicker
              title="Oda Bayrakları (Room Flags)"
              value={room.roomFlags}
              onChange={(val) => updateField('roomFlags', val)}
              table={ROOM_FLAGS}
            />
          </div>
        )}

        {subTab === 'exits' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                {(room.exits || []).length} çıkış tanımlı
              </span>
              <button type="button" className="btn btn-sm btn-gold" onClick={() => addExit(0)}>
                <Plus size={13} /> Çıkış Ekle
              </button>
            </div>

            {(room.exits || []).map((ex, idx) => (
              <div key={idx} className="card" style={{ padding: 11 }}>
                <div className="form-grid">
                  <div className="field">
                    <label>Yön</label>
                    <select
                      className="select"
                      value={ex.dir}
                      onChange={(e) => updateExit(idx, { dir: Number(e.target.value) })}
                    >
                      {DIRECTIONS.map((d) => (
                        <option key={d.id} value={d.id}>
                          D{d.id}: {d.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label>Hedef VNUM</label>
                    <input
                      type="number"
                      className="input input-mono"
                      value={ex.toVnum}
                      onChange={(e) => updateExit(idx, { toVnum: Number(e.target.value) })}
                    />
                  </div>
                  <div className="field">
                    <label>Kapı / Kilit Tipi</label>
                    <select
                      className="select"
                      value={ex.locks ?? 0}
                      onChange={(e) => updateExit(idx, { locks: Number(e.target.value) })}
                    >
                      {EXIT_LOCK_TYPES.map((lt) => (
                        <option key={lt.id} value={lt.id}>
                          {lt.id}: {lt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label>Anahtar VNUM (-1 = Yok)</label>
                    <input
                      type="number"
                      className="input input-mono"
                      value={ex.key ?? -1}
                      onChange={(e) => updateExit(idx, { key: Number(e.target.value) })}
                    />
                  </div>
                  <div className="field full">
                    <label>Kapı Anahtar Kelimesi</label>
                    <input
                      className="input"
                      value={ex.keyword || ''}
                      onChange={(e) => updateExit(idx, { keyword: e.target.value })}
                    />
                  </div>
                  <div className="field full">
                    <label>Bakış Açıklaması</label>
                    <textarea
                      className="textarea"
                      rows={2}
                      value={ex.description || ''}
                      onChange={(e) => updateExit(idx, { description: e.target.value })}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
                  {areaRoomMap.has(ex.toVnum) ? (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => onCreateReverseExit(room.vnum, ex)}
                      title="Hedef odada bu odaya geri dönüş çıkışı oluştur"
                    >
                      <ArrowLeftRight size={12} /> Ters Çıkış Oluştur
                    </button>
                  ) : (
                    <span style={{ fontSize: 11, color: 'var(--arcane)' }}>
                      {worldIndex.rooms?.[ex.toVnum]
                        ? `Dış Bölge: ${worldIndex.rooms[ex.toVnum].areaName}`
                        : 'Bölge dışı VNUM'}
                    </span>
                  )}
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => removeExit(idx)}
                  >
                    <Trash2 size={12} /> Sil
                  </button>
                </div>
              </div>
            ))}
          </>
        )}

        {subTab === 'extras' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Ekstra inceleme açıklamaları (E)
              </span>
              <button type="button" className="btn btn-sm btn-gold" onClick={addExtraDescr}>
                <Plus size={13} /> Ekstra Açıklama Ekle
              </button>
            </div>
            {(room.extraDescr || []).map((ed, idx) => (
              <div key={idx} className="card" style={{ padding: 11 }}>
                <div className="form-grid">
                  <div className="field full">
                    <label>Anahtar Kelimeler</label>
                    <input
                      className="input"
                      value={ed.keyword || ''}
                      onChange={(e) => updateExtraDescr(idx, { keyword: e.target.value })}
                    />
                  </div>
                  <div className="field full">
                    <label>Açıklama</label>
                    <textarea
                      className="textarea"
                      rows={3}
                      value={ed.description || ''}
                      onChange={(e) => updateExtraDescr(idx, { description: e.target.value })}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => removeExtraDescr(idx)}
                  >
                    <Trash2 size={12} /> Kaldır
                  </button>
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
