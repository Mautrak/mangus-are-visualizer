import React, { useMemo, useState } from 'react';
import { Search, Shield, BookOpen, MapPin, AlertTriangle } from 'lucide-react';

export default function AreaSidebar({
  areas,
  selectedFilename,
  onSelectArea,
  dirtyFiles,
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr');
    return areas.filter((a) => {
      if (filter === 'world' && (a.counts?.rooms || 0) === 0) return false;
      if (filter === 'docs' && (a.counts?.helps || 0) === 0 && (a.counts?.socials || 0) === 0) return false;
      if (filter === 'cabal' && !(a.areaFlag || '').includes('C')) return false;
      if (filter === 'unlisted' && a.inAreaList) return false;

      if (!q) return true;
      const inName = (a.name || '').toLocaleLowerCase('tr').includes(q);
      const inFile = (a.filename || '').toLocaleLowerCase('tr').includes(q);
      const inVnum = /^\d+$/.test(q) && Number(q) >= a.minVnum && Number(q) <= a.maxVnum;
      return inName || inFile || inVnum;
    });
  }, [areas, query, filter]);

  return (
    <aside className="sidebar">
      <div className="sidebar-head">
        <div className="search-box">
          <Search size={14} style={{ color: 'var(--text-muted)' }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Bölge, dosya adı veya VNUM..."
          />
        </div>
        <div className="sidebar-filters">
          {[
            { id: 'all', label: `Tümü (${areas.length})` },
            { id: 'world', label: 'Haritalı' },
            { id: 'cabal', label: 'Kabal' },
            { id: 'docs', label: 'Yardım/Sosyal' },
            { id: 'unlisted', label: 'Liste Dışı' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              className={`chip ${filter === f.id ? 'active' : ''}`}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="area-list">
        {filtered.map((a) => {
          const isActive = a.filename === selectedFilename;
          const isDirty = dirtyFiles.has(a.filename);
          const isDoc = (a.counts?.rooms || 0) === 0 && ((a.counts?.helps || 0) > 0 || (a.counts?.socials || 0) > 0);
          const isCabal = (a.areaFlag || '').includes('C');
          return (
            <button
              key={a.filename}
              type="button"
              className={`area-item ${isActive ? 'active' : ''}`}
              onClick={() => onSelectArea(a.filename)}
            >
              <div className="area-item-top">
                <span className="area-item-name">
                  {isCabal && <Shield size={11} style={{ color: 'var(--crimson)', marginRight: 4, verticalAlign: 'middle' }} />}
                  {isDoc && <BookOpen size={11} style={{ color: 'var(--arcane)', marginRight: 4, verticalAlign: 'middle' }} />}
                  {!isCabal && !isDoc && <MapPin size={11} style={{ color: 'var(--gold-dim)', marginRight: 4, verticalAlign: 'middle' }} />}
                  {a.name || a.filename}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  {a.parseError && <AlertTriangle size={12} style={{ color: 'var(--crimson)' }} />}
                  {isDirty && <span className="dirty-dot" title="Kaydedilmemiş değişiklikler" />}
                </div>
              </div>
              <div className="area-item-meta">
                <span>{a.filename}</span>
                <span>
                  {a.counts?.rooms > 0
                    ? `${a.counts.rooms}O · ${a.counts.mobiles}Y · ${a.counts.objects}E`
                    : a.counts?.helps > 0
                      ? `${a.counts.helps} yardım`
                      : a.counts?.socials > 0
                        ? `${a.counts.socials} sosyal`
                        : 'boş'}
                </span>
              </div>
              {(a.maxVnum > 0 || a.highLevel > 0) && (
                <div className="area-item-meta" style={{ opacity: 0.78 }}>
                  <span>VNUM {a.minVnum}–{a.maxVnum}</span>
                  <span>Sv {a.lowLevel}–{a.highLevel}</span>
                </div>
              )}
            </button>
          );
        })}
        {filtered.length === 0 && (
          <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)' }}>
            Eşleşen .are dosyası bulunamadı.
          </div>
        )}
      </div>
    </aside>
  );
}
