import React, { useMemo, useState } from 'react';
import {
  AFFECT_FLAGS,
  AFFECT_WHERE,
  APPLY_LOCATIONS,
  CONDITION_LETTERS,
  EXTRA_FLAGS,
  IMM_FLAGS,
  ITEM_TYPES,
  MATERIALS,
  WEAR_FLAGS,
  describeItemValues,
} from '../../shared/mangusTables.js';
import FlagPicker from './FlagPicker.jsx';
import { Plus, Trash2, Copy, Search, Sword, Sparkles, ShieldAlert } from 'lucide-react';

export default function ObjectsView({
  area,
  selectedObjVnum,
  onSelectObj,
  onUpdateArea,
}) {
  const objects = area.objects || [];
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr');
    return objects.filter((o) => {
      if (typeFilter !== 'all' && o.itemType !== typeFilter) return false;
      if (!q) return true;
      return (
        String(o.vnum).includes(q) ||
        (o.shortDescr || '').toLocaleLowerCase('tr').includes(q) ||
        (o.keywords || '').toLocaleLowerCase('tr').includes(q)
      );
    });
  }, [objects, query, typeFilter]);

  const current = useMemo(
    () => objects.find((o) => o.vnum === selectedObjVnum) || filtered[0] || null,
    [objects, filtered, selectedObjVnum]
  );

  const presentTypes = useMemo(
    () => [...new Set(objects.map((o) => o.itemType))].sort(),
    [objects]
  );

  const progInfo = useMemo(
    () => (area.omprogs || []).filter((p) => !p.isComment && p.kind === 'O' && p.vnum === current?.vnum),
    [area.omprogs, current]
  );

  const limitInfo = useMemo(
    () => (area.olimits || []).find((l) => !l.isComment && l.vnum === current?.vnum) || null,
    [area.olimits, current]
  );

  const updateObj = (oldVnum, nextObj) => {
    onUpdateArea((prev) => ({
      ...prev,
      objects: prev.objects.map((o) => (o.vnum === oldVnum ? nextObj : o)),
    }));
    if (nextObj.vnum !== oldVnum) onSelectObj(nextObj.vnum);
  };

  const addObj = (template = null) => {
    const minV = Number(area.areaData?.Minvnum || 1000);
    const used = new Set(objects.map((o) => o.vnum));
    let nextVnum = objects.length > 0 ? Math.max(...objects.map((o) => o.vnum)) + 1 : minV;
    while (used.has(nextVnum)) nextVnum++;

    const isOld = area.objectSectionKind === 'OBJOLD' || area.objectSectionKind === 'NEW_OBJOLD';
    const created = template
      ? { ...JSON.parse(JSON.stringify(template)), vnum: nextVnum, shortDescr: `${template.shortDescr} (Kopya)` }
      : {
          vnum: nextVnum,
          format: isOld ? 'old' : 'new',
          randomObject: area.objectSectionKind === 'NEW_OBJECTS' || area.objectSectionKind === 'NEW_OBJOLD',
          keywords: 'yeni eşya',
          shortDescr: `yeni eşya #${nextVnum}`,
          description: 'Burada yeni bir eşya duruyor.',
          actionDescr: '',
          material: 'iron',
          itemType: 'treasure',
          extraFlags: '0',
          wearFlags: 'A',
          values: ['0', '0', '0', '0', '0'],
          level: 10,
          weight: 5,
          cost: 100,
          costPerDay: 0,
          condition: 'P',
          affects: [],
          extraDescr: [],
        };

    onUpdateArea((prev) => ({
      ...prev,
      objects: [...(prev.objects || []), created],
    }));
    onSelectObj(nextVnum);
  };

  const deleteObj = (vnum) => {
    if (!window.confirm(`Eşya #${vnum} silinsin mi?`)) return;
    onUpdateArea((prev) => ({
      ...prev,
      objects: prev.objects.filter((o) => o.vnum !== vnum),
    }));
  };

  const valueSpecs = current ? describeItemValues(current.itemType, current.values) : [];

  const updateValueAt = (idx, val) => {
    const nextVals = [...(current.values || ['0', '0', '0', '0', '0'])];
    nextVals[idx] = String(val);
    updateObj(current.vnum, { ...current, values: nextVals });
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
                placeholder="Eşya ara..."
              />
            </div>
            <button type="button" className="btn btn-sm btn-gold" onClick={() => addObj()}>
              <Plus size={13} /> Ekle
            </button>
          </div>
          <select
            className="select"
            style={{ padding: '4px 8px', fontSize: 11.5 }}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="all">Tüm Eşya Türleri ({objects.length})</option>
            {presentTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="entity-list-scroll">
          {filtered.map((o) => (
            <button
              key={o.vnum}
              type="button"
              className={`entity-row ${current?.vnum === o.vnum ? 'active' : ''}`}
              onClick={() => onSelectObj(o.vnum)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <span style={{ fontWeight: 600, color: 'var(--text-parchment)' }}>
                  {o.shortDescr || o.keywords}
                </span>
                <span className="badge badge-arcane">{o.itemType}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                <span>#{o.vnum} · {o.material || (o.format === 'old' ? 'eski format' : '—')}</span>
                <span>Sv.{o.level} · {o.weight}w</span>
              </div>
            </button>
          ))}
          {filtered.length === 0 && (
            <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)' }}>
              Eşya bulunamadı.
            </div>
          )}
        </div>
      </div>

      <div className="entity-editor-pane">
        {!current ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
            Bir eşya seçin veya yeni eşya ekleyin.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 920 }}>
            <div className="card">
              <div className="card-title">
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Sword size={16} style={{ color: 'var(--arcane)' }} />
                  {current.shortDescr || current.keywords}
                  <span className="badge badge-gold">#{current.vnum}</span>
                  <span className="badge">{area.objectSectionKind}</span>
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button type="button" className="btn btn-sm" onClick={() => addObj(current)}>
                    <Copy size={12} /> Kopyala
                  </button>
                  <button type="button" className="btn btn-sm btn-danger" onClick={() => deleteObj(current.vnum)}>
                    <Trash2 size={12} /> Sil
                  </button>
                </div>
              </div>

              {(progInfo.length > 0 || limitInfo) && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                  {limitInfo && (
                    <span className="badge badge-crimson">
                      <ShieldAlert size={11} /> Dünya Limiti: {limitInfo.limit}
                    </span>
                  )}
                  {progInfo.map((p, i) => (
                    <span key={i} className="badge badge-arcane">
                      <Sparkles size={11} /> {p.progType}: {p.progName}
                    </span>
                  ))}
                </div>
              )}

              <div className="form-grid-3">
                <div className="field">
                  <label>VNUM</label>
                  <input
                    type="number"
                    className="input input-mono"
                    value={current.vnum}
                    onChange={(e) => updateObj(current.vnum, { ...current, vnum: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>Eşya Türü (Item Type)</label>
                  <select
                    className="select"
                    value={current.itemType}
                    onChange={(e) => updateObj(current.vnum, { ...current, itemType: e.target.value })}
                  >
                    {ITEM_TYPES.map((t) => (
                      <option key={t.id} value={t.name}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Malzeme (Material)</label>
                  <select
                    className="select"
                    value={current.material ?? ''}
                    onChange={(e) => updateObj(current.vnum, { ...current, material: e.target.value })}
                  >
                    <option value="">(Boş / ~)</option>
                    {current.material && !MATERIALS.includes(current.material) && (
                      <option value={current.material}>{current.material}</option>
                    )}
                    {MATERIALS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Seviye</label>
                  <input
                    type="number"
                    className="input input-mono"
                    value={current.level ?? 0}
                    onChange={(e) => updateObj(current.vnum, { ...current, level: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>Ağırlık (Weight)</label>
                  <input
                    type="number"
                    className="input input-mono"
                    value={current.weight ?? 0}
                    onChange={(e) => updateObj(current.vnum, { ...current, weight: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>Değer / Akçe (Cost)</label>
                  <input
                    type="number"
                    className="input input-mono"
                    value={current.cost ?? 0}
                    onChange={(e) => updateObj(current.vnum, { ...current, cost: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="form-grid" style={{ marginTop: 10 }}>
                <div className="field">
                  <label>Anahtar Kelimeler</label>
                  <input
                    className="input"
                    value={current.keywords || ''}
                    onChange={(e) => updateObj(current.vnum, { ...current, keywords: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Kısa Ad (Short Description)</label>
                  <input
                    className="input"
                    value={current.shortDescr || ''}
                    onChange={(e) => updateObj(current.vnum, { ...current, shortDescr: e.target.value })}
                  />
                </div>
                <div className="field full">
                  <label>Yerdeki Açıklama (Long Description)</label>
                  <input
                    className="input"
                    value={current.description || ''}
                    onChange={(e) => updateObj(current.vnum, { ...current, description: e.target.value })}
                  />
                </div>
                {current.format !== 'old' && (
                  <div className="field">
                    <label>Durum (Condition)</label>
                    <select
                      className="select"
                      value={current.condition || 'P'}
                      onChange={(e) => updateObj(current.vnum, { ...current, condition: e.target.value })}
                    >
                      {CONDITION_LETTERS.map((c) => (
                        <option key={c.letter} value={c.letter}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>

            {/* Item Values */}
            <div className="card">
              <div className="card-title">
                <span>Türe Özgü Değerler ({current.itemType})</span>
              </div>
              <div className="form-grid-3">
                {valueSpecs.map((spec) => (
                  <div key={spec.idx} className="field">
                    <label>{spec.label}</label>
                    {spec.kind === 'select' ? (
                      <select
                        className="select"
                        value={spec.val}
                        onChange={(e) => updateValueAt(spec.idx, e.target.value)}
                      >
                        {!spec.options.includes(spec.val) && <option value={spec.val}>{spec.val}</option>}
                        {spec.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        className="input input-mono"
                        type={spec.kind === 'number' ? 'number' : 'text'}
                        value={spec.val ?? '0'}
                        onChange={(e) => updateValueAt(spec.idx, e.target.value)}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Flags */}
            <div className="card">
              <div className="form-grid">
                <FlagPicker
                  title="Ekstra Özellikler (Extra Flags)"
                  value={current.extraFlags}
                  onChange={(val) => updateObj(current.vnum, { ...current, extraFlags: val })}
                  table={EXTRA_FLAGS}
                />
                <FlagPicker
                  title="Giyme / Alma Bayrakları (Wear Flags)"
                  value={current.wearFlags}
                  onChange={(val) => updateObj(current.vnum, { ...current, wearFlags: val })}
                  table={WEAR_FLAGS}
                />
              </div>
            </div>

            {/* Affects (A / F) */}
            <div className="card">
              <div className="card-title">
                <span>Etkiler (A / F Affects)</span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-sm btn-gold"
                    onClick={() =>
                      updateObj(current.vnum, {
                        ...current,
                        affects: [
                          ...(current.affects || []),
                          { kind: 'A', where: null, location: 18, modifier: 1, bitvector: '0' },
                        ],
                      })
                    }
                  >
                    <Plus size={12} /> Stat Etkisi (A)
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() =>
                      updateObj(current.vnum, {
                        ...current,
                        affects: [
                          ...(current.affects || []),
                          { kind: 'F', where: 'A', location: 0, modifier: 0, bitvector: 'A' },
                        ],
                      })
                    }
                  >
                    <Plus size={12} /> Bayrak Etkisi (F)
                  </button>
                </div>
              </div>

              {(current.affects || []).map((af, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: af.kind === 'F' ? '90px 1fr 1fr 90px 110px 40px' : '70px 1fr 110px 40px',
                    gap: 8,
                    alignItems: 'center',
                    marginBottom: 8,
                  }}
                >
                  <span className="badge badge-gold">{af.kind === 'F' ? 'F (Bayrak)' : 'A (Stat)'}</span>
                  {af.kind === 'F' && (
                    <select
                      className="select"
                      value={af.where || 'A'}
                      onChange={(e) => {
                        const next = [...current.affects];
                        next[idx] = { ...af, where: e.target.value };
                        updateObj(current.vnum, { ...current, affects: next });
                      }}
                    >
                      {AFFECT_WHERE.map((w) => (
                        <option key={w.code} value={w.code}>
                          {w.label}
                        </option>
                      ))}
                    </select>
                  )}
                  <select
                    className="select"
                    value={af.location}
                    onChange={(e) => {
                      const next = [...current.affects];
                      next[idx] = { ...af, location: Number(e.target.value) };
                      updateObj(current.vnum, { ...current, affects: next });
                    }}
                  >
                    {APPLY_LOCATIONS.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    className="input input-mono"
                    value={af.modifier}
                    onChange={(e) => {
                      const next = [...current.affects];
                      next[idx] = { ...af, modifier: Number(e.target.value) };
                      updateObj(current.vnum, { ...current, affects: next });
                    }}
                    title="Değişim miktarı (Modifier)"
                  />
                  {af.kind === 'F' && (
                    <input
                      className="input input-mono"
                      value={af.bitvector || '0'}
                      onChange={(e) => {
                        const next = [...current.affects];
                        next[idx] = { ...af, bitvector: e.target.value };
                        updateObj(current.vnum, { ...current, affects: next });
                      }}
                      title={`Bitvector (${
                        af.where === 'A'
                          ? AFFECT_FLAGS.map((x) => `${x.letter}:${x.name}`).slice(0, 6).join(', ')
                          : IMM_FLAGS.map((x) => `${x.letter}:${x.name}`).slice(0, 6).join(', ')
                      }...)`}
                    />
                  )}
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() =>
                      updateObj(current.vnum, {
                        ...current,
                        affects: current.affects.filter((_, i) => i !== idx),
                      })
                    }
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>

            {/* Extra Descriptions */}
            <div className="card">
              <div className="card-title">
                <span>Ekstra Açıklamalar (E)</span>
                <button
                  type="button"
                  className="btn btn-sm btn-gold"
                  onClick={() =>
                    updateObj(current.vnum, {
                      ...current,
                      extraDescr: [...(current.extraDescr || []), { keyword: 'yazı', description: '' }],
                    })
                  }
                >
                  <Plus size={12} /> Ekle
                </button>
              </div>
              {(current.extraDescr || []).map((ed, idx) => (
                <div key={idx} className="form-grid" style={{ marginBottom: 10, paddingBottom: 10, borderBottom: '1px solid var(--border-subtle)' }}>
                  <div className="field full" style={{ display: 'flex', flexDirection: 'row', gap: 8 }}>
                    <input
                      className="input"
                      placeholder="Anahtar kelimeler"
                      value={ed.keyword || ''}
                      onChange={(e) => {
                        const next = [...current.extraDescr];
                        next[idx] = { ...ed, keyword: e.target.value };
                        updateObj(current.vnum, { ...current, extraDescr: next });
                      }}
                    />
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() =>
                        updateObj(current.vnum, {
                          ...current,
                          extraDescr: current.extraDescr.filter((_, i) => i !== idx),
                        })
                      }
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                  <div className="field full">
                    <textarea
                      className="textarea"
                      rows={2}
                      value={ed.description || ''}
                      onChange={(e) => {
                        const next = [...current.extraDescr];
                        next[idx] = { ...ed, description: e.target.value };
                        updateObj(current.vnum, { ...current, extraDescr: next });
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
