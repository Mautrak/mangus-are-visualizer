import React from 'react';
import {
  ITEM_TYPES,
  MPROG_FUNS,
  MPROG_TYPES,
  OPROG_FUNS,
  OPROG_TYPES,
  PRAC_GROUPS,
  SPEC_FUNS,
} from '../../shared/mangusTables.js';
import { Plus, Trash2, Store, Sparkles, Code2, GraduationCap, ShieldAlert } from 'lucide-react';

export default function AuxiliaryView({ area, onUpdateArea }) {
  const mobMap = new Map((area.mobiles || []).map((m) => [m.vnum, m.shortDescr]));
  const objMap = new Map((area.objects || []).map((o) => [o.vnum, o.shortDescr]));

  const shops = area.shops || [];
  const specials = area.specials || [];
  const omprogs = area.omprogs || [];
  const practicers = area.practicers || [];
  const olimits = area.olimits || [];

  return (
    <div className="scroll-pane" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* #SHOPS */}
      <div className="card">
        <div className="card-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Store size={15} /> Dükkanlar (#SHOPS · {shops.length})
          </span>
          <button
            type="button"
            className="btn btn-sm btn-gold"
            onClick={() =>
              onUpdateArea((prev) => ({
                ...prev,
                shops: [
                  ...(prev.shops || []),
                  {
                    keeper: prev.mobiles?.[0]?.vnum || 0,
                    buyTypes: [0, 0, 0, 0, 0],
                    profitBuy: 120,
                    profitSell: 80,
                    openHour: 0,
                    closeHour: 23,
                    comment: '',
                  },
                ],
              }))
            }
          >
            <Plus size={12} /> Dükkan Ekle
          </button>
        </div>
        {shops.length > 0 && (
          <table className="data-table">
            <thead>
              <tr>
                <th>Dükkancı VNUM</th>
                <th>Aldığı Eşya Türleri (5 Slot)</th>
                <th>Alış %</th>
                <th>Satış %</th>
                <th>Açılış</th>
                <th>Kapanış</th>
                <th>Yorum</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {shops.map((s, idx) => (
                <tr key={idx}>
                  <td>
                    <input
                      type="number"
                      className="input input-mono"
                      style={{ width: 85 }}
                      value={s.keeper}
                      onChange={(e) => {
                        const next = [...shops];
                        next[idx] = { ...s, keeper: Number(e.target.value) };
                        onUpdateArea((prev) => ({ ...prev, shops: next }));
                      }}
                    />
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {mobMap.get(s.keeper) || '—'}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      {(s.buyTypes || [0, 0, 0, 0, 0]).map((bt, bi) => (
                        <select
                          key={bi}
                          className="select"
                          style={{ width: 105, padding: '3px 5px', fontSize: 11 }}
                          value={bt}
                          onChange={(e) => {
                            const nextBt = [...(s.buyTypes || [0, 0, 0, 0, 0])];
                            nextBt[bi] = Number(e.target.value);
                            const next = [...shops];
                            next[idx] = { ...s, buyTypes: nextBt };
                            onUpdateArea((prev) => ({ ...prev, shops: next }));
                          }}
                        >
                          <option value={0}>0: Yok</option>
                          {ITEM_TYPES.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.id}: {t.name}
                            </option>
                          ))}
                        </select>
                      ))}
                    </div>
                  </td>
                  <td>
                    <input
                      type="number"
                      className="input input-mono"
                      style={{ width: 65 }}
                      value={s.profitBuy}
                      onChange={(e) => {
                        const next = [...shops];
                        next[idx] = { ...s, profitBuy: Number(e.target.value) };
                        onUpdateArea((prev) => ({ ...prev, shops: next }));
                      }}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      className="input input-mono"
                      style={{ width: 65 }}
                      value={s.profitSell}
                      onChange={(e) => {
                        const next = [...shops];
                        next[idx] = { ...s, profitSell: Number(e.target.value) };
                        onUpdateArea((prev) => ({ ...prev, shops: next }));
                      }}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      className="input input-mono"
                      style={{ width: 55 }}
                      value={s.openHour}
                      onChange={(e) => {
                        const next = [...shops];
                        next[idx] = { ...s, openHour: Number(e.target.value) };
                        onUpdateArea((prev) => ({ ...prev, shops: next }));
                      }}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      className="input input-mono"
                      style={{ width: 55 }}
                      value={s.closeHour}
                      onChange={(e) => {
                        const next = [...shops];
                        next[idx] = { ...s, closeHour: Number(e.target.value) };
                        onUpdateArea((prev) => ({ ...prev, shops: next }));
                      }}
                    />
                  </td>
                  <td>
                    <input
                      className="input"
                      value={s.comment || ''}
                      onChange={(e) => {
                        const next = [...shops];
                        next[idx] = { ...s, comment: e.target.value };
                        onUpdateArea((prev) => ({ ...prev, shops: next }));
                      }}
                    />
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() =>
                        onUpdateArea((prev) => ({
                          ...prev,
                          shops: prev.shops.filter((_, i) => i !== idx),
                        }))
                      }
                    >
                      <Trash2 size={12} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* #SPECIALS */}
      <div className="card">
        <div className="card-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Sparkles size={15} /> Özel İşlevler (#SPECIALS · {specials.filter((s) => !s.isComment).length})
          </span>
          <button
            type="button"
            className="btn btn-sm btn-gold"
            onClick={() =>
              onUpdateArea((prev) => ({
                ...prev,
                specials: [
                  ...(prev.specials || []),
                  { isComment: false, vnum: prev.mobiles?.[0]?.vnum || 0, specFun: 'spec_guard', comment: '' },
                ],
              }))
            }
          >
            <Plus size={12} /> Özel İşlev Ekle
          </button>
        </div>
        {specials.map((sp, idx) =>
          sp.isComment ? null : (
            <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 7 }}>
              <input
                type="number"
                className="input input-mono"
                style={{ width: 95 }}
                value={sp.vnum}
                onChange={(e) => {
                  const next = [...specials];
                  next[idx] = { ...sp, vnum: Number(e.target.value) };
                  onUpdateArea((prev) => ({ ...prev, specials: next }));
                }}
              />
              <span style={{ width: 170, fontSize: 12, color: 'var(--text-secondary)' }}>
                {mobMap.get(sp.vnum) || `Yaratık #${sp.vnum}`}
              </span>
              <select
                className="select"
                style={{ width: 220 }}
                value={sp.specFun}
                onChange={(e) => {
                  const next = [...specials];
                  next[idx] = { ...sp, specFun: e.target.value };
                  onUpdateArea((prev) => ({ ...prev, specials: next }));
                }}
              >
                {!SPEC_FUNS.includes(sp.specFun) && <option value={sp.specFun}>{sp.specFun}</option>}
                {SPEC_FUNS.map((fn) => (
                  <option key={fn} value={fn}>
                    {fn}
                  </option>
                ))}
              </select>
              <input
                className="input"
                placeholder="Yorum..."
                value={sp.comment || ''}
                onChange={(e) => {
                  const next = [...specials];
                  next[idx] = { ...sp, comment: e.target.value };
                  onUpdateArea((prev) => ({ ...prev, specials: next }));
                }}
              />
              <button
                type="button"
                className="btn btn-sm btn-danger"
                onClick={() =>
                  onUpdateArea((prev) => ({
                    ...prev,
                    specials: prev.specials.filter((_, i) => i !== idx),
                  }))
                }
              >
                <Trash2 size={12} />
              </button>
            </div>
          )
        )}
      </div>

      {/* #OMPROGS */}
      <div className="card">
        <div className="card-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Code2 size={15} /> Nesne &amp; Yaratık Programları (#OMPROGS · {omprogs.filter((p) => !p.isComment).length})
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn btn-sm btn-gold"
              onClick={() =>
                onUpdateArea((prev) => ({
                  ...prev,
                  omprogs: [
                    ...(prev.omprogs || []),
                    {
                      isComment: false,
                      kind: 'M',
                      vnum: prev.mobiles?.[0]?.vnum || 0,
                      progType: 'greet_prog',
                      progName: 'greet_prog_keeper',
                      comment: '',
                    },
                  ],
                }))
              }
            >
              <Plus size={12} /> MProg Ekle
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() =>
                onUpdateArea((prev) => ({
                  ...prev,
                  omprogs: [
                    ...(prev.omprogs || []),
                    {
                      isComment: false,
                      kind: 'O',
                      vnum: prev.objects?.[0]?.vnum || 0,
                      progType: 'wear_prog',
                      progName: 'wear_prog_excalibur',
                      comment: '',
                    },
                  ],
                }))
              }
            >
              <Plus size={12} /> OProg Ekle
            </button>
          </div>
        </div>
        {omprogs.map((op, idx) =>
          op.isComment ? null : (
            <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 7, flexWrap: 'wrap' }}>
              <select
                className="select"
                style={{ width: 85 }}
                value={op.kind}
                onChange={(e) => {
                  const next = [...omprogs];
                  next[idx] = { ...op, kind: e.target.value };
                  onUpdateArea((prev) => ({ ...prev, omprogs: next }));
                }}
              >
                <option value="M">M (Mob)</option>
                <option value="O">O (Obj)</option>
              </select>
              <input
                type="number"
                className="input input-mono"
                style={{ width: 88 }}
                value={op.vnum}
                onChange={(e) => {
                  const next = [...omprogs];
                  next[idx] = { ...op, vnum: Number(e.target.value) };
                  onUpdateArea((prev) => ({ ...prev, omprogs: next }));
                }}
              />
              <span style={{ width: 145, fontSize: 12, color: 'var(--text-secondary)' }}>
                {(op.kind === 'O' ? objMap.get(op.vnum) : mobMap.get(op.vnum)) || `#${op.vnum}`}
              </span>
              <select
                className="select"
                style={{ width: 140 }}
                value={op.progType}
                onChange={(e) => {
                  const next = [...omprogs];
                  next[idx] = { ...op, progType: e.target.value };
                  onUpdateArea((prev) => ({ ...prev, omprogs: next }));
                }}
              >
                {(op.kind === 'O' ? OPROG_TYPES : MPROG_TYPES).map((pt) => (
                  <option key={pt} value={pt}>
                    {pt}
                  </option>
                ))}
              </select>
              <select
                className="select"
                style={{ width: 220 }}
                value={op.progName}
                onChange={(e) => {
                  const next = [...omprogs];
                  next[idx] = { ...op, progName: e.target.value };
                  onUpdateArea((prev) => ({ ...prev, omprogs: next }));
                }}
              >
                {!(op.kind === 'O' ? OPROG_FUNS : MPROG_FUNS).includes(op.progName) && (
                  <option value={op.progName}>{op.progName}</option>
                )}
                {(op.kind === 'O' ? OPROG_FUNS : MPROG_FUNS).map((fn) => (
                  <option key={fn} value={fn}>
                    {fn}
                  </option>
                ))}
              </select>
              <input
                className="input"
                style={{ flex: 1, minWidth: 110 }}
                placeholder="Yorum..."
                value={op.comment || ''}
                onChange={(e) => {
                  const next = [...omprogs];
                  next[idx] = { ...op, comment: e.target.value };
                  onUpdateArea((prev) => ({ ...prev, omprogs: next }));
                }}
              />
              <button
                type="button"
                className="btn btn-sm btn-danger"
                onClick={() =>
                  onUpdateArea((prev) => ({
                    ...prev,
                    omprogs: prev.omprogs.filter((_, i) => i !== idx),
                  }))
                }
              >
                <Trash2 size={12} />
              </button>
            </div>
          )
        )}
      </div>

      {/* #PRACTICERS & #OLIMITS */}
      <div className="form-grid">
        <div className="card">
          <div className="card-title">
            <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <GraduationCap size={15} /> Eğitmenler (#PRACTICERS · {practicers.filter((p) => !p.isComment).length})
            </span>
            <button
              type="button"
              className="btn btn-sm btn-gold"
              onClick={() =>
                onUpdateArea((prev) => ({
                  ...prev,
                  practicers: [
                    ...(prev.practicers || []),
                    { isComment: false, vnum: prev.mobiles?.[0]?.vnum || 0, group: 'group_combat', comment: '' },
                  ],
                }))
              }
            >
              <Plus size={12} /> Ekle
            </button>
          </div>
          {practicers.map((pr, idx) =>
            pr.isComment ? null : (
              <div key={idx} style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 6 }}>
                <input
                  type="number"
                  className="input input-mono"
                  style={{ width: 85 }}
                  value={pr.vnum}
                  onChange={(e) => {
                    const next = [...practicers];
                    next[idx] = { ...pr, vnum: Number(e.target.value) };
                    onUpdateArea((prev) => ({ ...prev, practicers: next }));
                  }}
                />
                <select
                  className="select"
                  value={pr.group}
                  onChange={(e) => {
                    const next = [...practicers];
                    next[idx] = { ...pr, group: e.target.value };
                    onUpdateArea((prev) => ({ ...prev, practicers: next }));
                  }}
                >
                  {!PRAC_GROUPS.includes(pr.group) && <option value={pr.group}>{pr.group}</option>}
                  {PRAC_GROUPS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={() =>
                    onUpdateArea((prev) => ({
                      ...prev,
                      practicers: prev.practicers.filter((_, i) => i !== idx),
                    }))
                  }
                >
                  <Trash2 size={12} />
                </button>
              </div>
            )
          )}
        </div>

        <div className="card">
          <div className="card-title">
            <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <ShieldAlert size={15} /> Eşya Limitleri (#OLIMITS · {olimits.filter((o) => !o.isComment).length})
            </span>
            <button
              type="button"
              className="btn btn-sm btn-gold"
              onClick={() =>
                onUpdateArea((prev) => ({
                  ...prev,
                  olimits: [
                    ...(prev.olimits || []),
                    { isComment: false, vnum: prev.objects?.[0]?.vnum || 0, limit: 1, comment: '' },
                  ],
                }))
              }
            >
              <Plus size={12} /> Ekle
            </button>
          </div>
          {olimits.map((ol, idx) =>
            ol.isComment ? null : (
              <div key={idx} style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 6 }}>
                <input
                  type="number"
                  className="input input-mono"
                  style={{ width: 90 }}
                  value={ol.vnum}
                  onChange={(e) => {
                    const next = [...olimits];
                    next[idx] = { ...ol, vnum: Number(e.target.value) };
                    onUpdateArea((prev) => ({ ...prev, olimits: next }));
                  }}
                />
                <span style={{ flex: 1, fontSize: 12, color: 'var(--text-secondary)' }}>
                  {objMap.get(ol.vnum) || `Eşya #${ol.vnum}`}
                </span>
                <input
                  type="number"
                  className="input input-mono"
                  style={{ width: 70 }}
                  value={ol.limit}
                  onChange={(e) => {
                    const next = [...olimits];
                    next[idx] = { ...ol, limit: Number(e.target.value) };
                    onUpdateArea((prev) => ({ ...prev, olimits: next }));
                  }}
                />
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={() =>
                    onUpdateArea((prev) => ({
                      ...prev,
                      olimits: prev.olimits.filter((_, i) => i !== idx),
                    }))
                  }
                >
                  <Trash2 size={12} />
                </button>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
