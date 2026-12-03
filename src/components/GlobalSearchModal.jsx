import React, { useEffect, useRef, useState } from 'react';
import { workspace } from '../workspace/index.js';
import { Search, X, MapPin, Skull, Sword, BookOpen } from 'lucide-react';

export default function GlobalSearchModal({ open, onClose, onJump }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    setLoading(Boolean(q));
    if (!q) {
      setResults([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await workspace.search(q, controller.signal);
        if (!controller.signal.aborted) setResults(data.results || []);
      } catch {
        if (!controller.signal.aborted) setResults([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 180);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, open]);

  if (!open) return null;

  const iconFor = (kind) => {
    if (kind === 'room') return <MapPin size={14} style={{ color: 'var(--emerald)' }} />;
    if (kind === 'mobile') return <Skull size={14} style={{ color: 'var(--crimson)' }} />;
    if (kind === 'object') return <Sword size={14} style={{ color: 'var(--arcane)' }} />;
    return <BookOpen size={14} style={{ color: 'var(--gold)' }} />;
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" role="dialog" aria-label="Diyarda ara" onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }} onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 14px',
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <Search size={16} style={{ color: 'var(--gold)' }} />
          <input
            ref={inputRef}
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              fontSize: 14,
              color: 'var(--text-parchment)',
            }}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tüm bölgedeki oda, yaratık, eşya veya yardım başlığı ara (VNUM veya isim)..."
          />
          <button type="button" className="btn btn-sm btn-ghost" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 8 }}>
          {loading && (
            <div style={{ padding: 18, color: 'var(--text-muted)', textAlign: 'center' }}>
              Diyar taranıyor...
            </div>
          )}
          {!loading && query.trim() && results.length === 0 && (
            <div style={{ padding: 18, color: 'var(--text-muted)', textAlign: 'center' }}>
              Sonuç bulunamadı.
            </div>
          )}
          {!loading &&
            results.map((r, i) => (
              <button
                key={`${r.kind}-${r.filename}-${r.vnum}-${i}`}
                type="button"
                className="entity-row"
                onClick={() => {
                  onJump(r);
                  onClose();
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 600 }}>
                    {iconFor(r.kind)}
                    {r.title}
                  </span>
                  <span className="badge badge-gold">{r.areaName}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--text-muted)' }}>
                  <span>{r.subtitle}</span>
                  <span style={{ fontFamily: 'var(--font-mono)' }}>{r.filename}</span>
                </div>
              </button>
            ))}
        </div>
      </div>
    </div>
  );
}
