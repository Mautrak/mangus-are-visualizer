import React, { useMemo, useState } from 'react';
import {
  ACT_FLAGS,
  AFFECT_FLAGS,
  RACES,
  decodeFlagNames,
} from '../../shared/mangusTables.js';
import FlagPicker from './FlagPicker.jsx';
import { Plus, Trash2, Copy, Search, Skull, Sparkles, Store, GraduationCap } from 'lucide-react';

export default function MobilesView({
  area,
  selectedMobVnum,
  onSelectMob,
  onUpdateArea,
  onJumpToRoom,
}) {
  const mobiles = area.mobiles || [];
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr');
    if (!q) return mobiles;
    return mobiles.filter(
      (m) =>
        String(m.vnum).includes(q) ||
        (m.shortDescr || '').toLocaleLowerCase('tr').includes(q) ||
        (m.keywords || '').toLocaleLowerCase('tr').includes(q) ||
        (m.race || '').toLocaleLowerCase('tr').includes(q)
    );
  }, [mobiles, query]);

  const current = useMemo(
    () => mobiles.find((m) => m.vnum === selectedMobVnum) || filtered[0] || null,
    [mobiles, filtered, selectedMobVnum]
  );

  // Cross-references for current mobile
  const shopInfo = useMemo(
    () => (area.shops || []).find((s) => s.keeper === current?.vnum) || null,
    [area.shops, current]
  );
  const specInfo = useMemo(
    () => (area.specials || []).filter((s) => !s.isComment && s.vnum === current?.vnum),
    [area.specials, current]
  );
  const progInfo = useMemo(
    () => (area.omprogs || []).filter((p) => !p.isComment && p.kind === 'M' && p.vnum === current?.vnum),
    [area.omprogs, current]
  );
  const pracInfo = useMemo(
    () => (area.practicers || []).filter((p) => !p.isComment && p.vnum === current?.vnum),
    [area.practicers, current]
  );
  const spawns = useMemo(
    () => (area.resets || []).filter((r) => r.command === 'M' && r.arg1 === current?.vnum),
    [area.resets, current]
  );
  const roomByVnum = useMemo(
    () => new Map((area.rooms || []).map((r) => [r.vnum, r])),
    [area.rooms]
  );

  const updateMob = (oldVnum, nextMob) => {
    onUpdateArea((prev) => ({
      ...prev,
      mobiles: prev.mobiles.map((m) => (m.vnum === oldVnum ? nextMob : m)),
    }));
    if (nextMob.vnum !== oldVnum) onSelectMob(nextMob.vnum);
  };

  const addMob = (template = null) => {
    const minV = Number(area.areaData?.Minvnum || 1000);
    const used = new Set(mobiles.map((m) => m.vnum));
    let nextVnum = mobiles.length > 0 ? Math.max(...mobiles.map((m) => m.vnum)) + 1 : minV;
    while (used.has(nextVnum)) nextVnum++;

    const created = template
      ? { ...template, vnum: nextVnum, shortDescr: `${template.shortDescr} (Kopya)` }
      : {
          vnum: nextVnum,
          keywords: 'yeni yaratık',
          shortDescr: `yeni yaratık #${nextVnum}`,
          longDescr: 'Burada yeni bir yaratık duruyor.\n',
          description: 'Henüz açıklaması yazılmamış bir yaratık.\n',
          race: 'human',
          actFlags: 'AB',
          affectedFlags: '0',
          level: 10,
        };

    onUpdateArea((prev) => ({
      ...prev,
      mobiles: [...(prev.mobiles || []), created],
    }));
    onSelectMob(nextVnum);
  };

  const deleteMob = (vnum) => {
    if (!window.confirm(`Yaratık #${vnum} silinsin mi?`)) return;
    onUpdateArea((prev) => ({
      ...prev,
      mobiles: prev.mobiles.filter((m) => m.vnum !== vnum),
    }));
  };

  return (
    <div className="split-view">
      <div className="entity-list">
        <div className="sidebar-head">
          <div style={{ display: 'flex', gap: 6 }}>
            <div className="search-box" style={{ flex: 1 }}>
              <Search size={13} style={{ color: 'var(--text-muted)' }} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Yaratık ara..."
              />
            </div>
            <button type="button" className="btn btn-sm btn-gold" onClick={() => addMob()}>
              <Plus size={13} /> Ekle
            </button>
          </div>
        </div>

        <div className="entity-list-scroll">
          {filtered.map((m) => {
            const actNames = decodeFlagNames(m.actFlags, ACT_FLAGS);
            const isAggro = actNames.includes('aggressive');
            const isHealer = actNames.includes('healer');
            return (
              <button
                key={m.vnum}
                type="button"
                className={`entity-row ${current?.vnum === m.vnum ? 'active' : ''}`}
                onClick={() => onSelectMob(m.vnum)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-parchment)' }}>
                    {m.shortDescr || m.keywords}
                  </span>
                  <span className="badge badge-gold">Sv.{m.level}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)' }}>
                  <span style={{ fontFamily: 'var(--font-mono)' }}>
                    #{m.vnum} · {m.race}
                  </span>
                  <span>
                    {isAggro && <span style={{ color: 'var(--crimson)', marginRight: 4 }}>⚔ Saldırgan</span>}
                    {isHealer && <span style={{ color: 'var(--emerald)' }}>✚ Şifacı</span>}
                  </span>
                </div>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)' }}>
              Yaratık bulunamadı.
            </div>
          )}
        </div>
      </div>

      <div className="entity-editor-pane">
        {!current ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
            Bir yaratık seçin veya yeni yaratık ekleyin.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 880 }}>
            <div className="card">
              <div className="card-title">
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Skull size={16} style={{ color: 'var(--crimson)' }} />
                  {current.shortDescr || current.keywords}
                  <span className="badge badge-gold">#{current.vnum}</span>
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => addMob(current)}
                    title="Bu yaratığı kopyala"
                  >
                    <Copy size={12} /> Kopyala
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => deleteMob(current.vnum)}
                  >
                    <Trash2 size={12} /> Sil
                  </button>
                </div>
              </div>

              {/* Cross-references */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                {shopInfo && (
                  <span className="badge badge-gold">
                    <Store size={11} /> Dükkan ({shopInfo.openHour}:00–{shopInfo.closeHour}:00)
                  </span>
                )}
                {specInfo.map((s, i) => (
                  <span key={i} className="badge badge-violet">
                    <Sparkles size={11} /> {s.specFun}
                  </span>
                ))}
                {progInfo.map((p, i) => (
                  <span key={i} className="badge badge-arcane">
                    {p.progType}: {p.progName}
                  </span>
                ))}
                {pracInfo.map((p, i) => (
                  <span key={i} className="badge badge-emerald">
                    <GraduationCap size={11} /> {p.group}
                  </span>
                ))}
                {spawns.map((sp, i) => {
                  const rm = roomByVnum.get(sp.arg3);
                  return (
                    <button
                      key={i}
                      type="button"
                      className="badge"
                      style={{ cursor: rm ? 'pointer' : 'default' }}
                      onClick={() => rm && onJumpToRoom(sp.arg3)}
                    >
                      Doğuş: #{sp.arg3} {rm ? `(${rm.name})` : ''} ×{sp.arg4} [maks {sp.arg2}]
                    </button>
                  );
                })}
              </div>

              <div className="form-grid-3">
                <div className="field">
                  <label>VNUM</label>
                  <input
                    type="number"
                    className="input input-mono"
                    value={current.vnum}
                    onChange={(e) => updateMob(current.vnum, { ...current, vnum: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>Seviye (Level)</label>
                  <input
                    type="number"
                    className="input input-mono"
                    value={current.level}
                    onChange={(e) => updateMob(current.vnum, { ...current, level: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>Irk (Race)</label>
                  <select
                    className="select"
                    value={current.race || 'human'}
                    onChange={(e) => updateMob(current.vnum, { ...current, race: e.target.value })}
                  >
                    {!RACES.includes(current.race) && current.race && (
                      <option value={current.race}>{current.race}</option>
                    )}
                    {RACES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-grid" style={{ marginTop: 10 }}>
                <div className="field">
                  <label>Anahtar Kelimeler (Keywords)</label>
                  <input
                    className="input"
                    value={current.keywords || ''}
                    onChange={(e) => updateMob(current.vnum, { ...current, keywords: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Kısa Ad (Short Description)</label>
                  <input
                    className="input"
                    value={current.shortDescr || ''}
                    onChange={(e) => updateMob(current.vnum, { ...current, shortDescr: e.target.value })}
                  />
                </div>
                <div className="field full">
                  <label>Odadaki Görünüm (Long Description)</label>
                  <textarea
                    className="textarea"
                    rows={2}
                    value={current.longDescr || ''}
                    onChange={(e) => updateMob(current.vnum, { ...current, longDescr: e.target.value })}
                  />
                </div>
                <div className="field full">
                  <label>Detaylı Açıklama (Description)</label>
                  <textarea
                    className="textarea"
                    rows={4}
                    value={current.description || ''}
                    onChange={(e) => updateMob(current.vnum, { ...current, description: e.target.value })}
                  />
                </div>

                <FlagPicker
                  title="Davranış Bayrakları (ACT Flags)"
                  value={current.actFlags}
                  onChange={(val) => updateMob(current.vnum, { ...current, actFlags: val })}
                  table={ACT_FLAGS}
                />

                <FlagPicker
                  title="Etki & Algı Bayrakları (Affected / Detection Flags)"
                  value={current.affectedFlags}
                  onChange={(val) => updateMob(current.vnum, { ...current, affectedFlags: val })}
                  table={AFFECT_FLAGS}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
