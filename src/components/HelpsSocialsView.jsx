import React, { useMemo, useState } from 'react';
import { Plus, Trash2, Search, BookOpen, MessageCircle } from 'lucide-react';

export default function HelpsSocialsView({ area, onUpdateArea, initialIdx = 0 }) {
  const helps = area.helps || [];
  const socials = area.socials || [];
  const [mode, setMode] = useState(helps.length > 0 || socials.length === 0 ? 'helps' : 'socials');
  const [query, setQuery] = useState('');
  const [selectedHelpIdx, setSelectedHelpIdx] = useState(initialIdx);
  const [selectedSocialIdx, setSelectedSocialIdx] = useState(0);

  const filteredHelps = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr');
    return helps
      .map((h, idx) => ({ ...h, idx }))
      .filter((h) => !q || (h.keyword || '').toLocaleLowerCase('tr').includes(q) || (h.text || '').toLocaleLowerCase('tr').includes(q));
  }, [helps, query]);

  const filteredSocials = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr');
    return socials
      .map((s, idx) => ({ ...s, idx }))
      .filter((s) => !q || (s.name || '').toLocaleLowerCase('tr').includes(q));
  }, [socials, query]);

  const currentHelp = helps[selectedHelpIdx] || helps[0] || null;
  const currentSocial = socials[selectedSocialIdx] || socials[0] || null;

  return (
    <div className="split-view">
      <div className="entity-list">
        <div className="sidebar-head">
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              type="button"
              className={`chip ${mode === 'helps' ? 'active' : ''}`}
              onClick={() => setMode('helps')}
            >
              Yardım (#HELPS · {helps.length})
            </button>
            <button
              type="button"
              className={`chip ${mode === 'socials' ? 'active' : ''}`}
              onClick={() => setMode('socials')}
            >
              Sosyal (#SOCIALS · {socials.length})
            </button>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <div className="search-box" style={{ flex: 1 }}>
              <Search size={13} style={{ color: 'var(--text-muted)' }} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={mode === 'helps' ? 'Yardım başlığı ara...' : 'Sosyal komut ara...'}
              />
            </div>
            <button
              type="button"
              className="btn btn-sm btn-gold"
              onClick={() => {
                if (mode === 'helps') {
                  const next = [...helps, { level: -1, keyword: 'yeni_yardım', text: 'Yardım metni...' }];
                  onUpdateArea((prev) => ({ ...prev, helps: next }));
                  setSelectedHelpIdx(next.length - 1);
                } else {
                  const next = [
                    ...socials,
                    {
                      name: 'yeni_sosyal',
                      headerExtra: '0 0',
                      charNoArg: 'Yeni sosyal eylem.',
                      othersNoArg: '$n yeni bir sosyal eylem yapıyor.',
                      charFound: '$E doğru yapıyorsun.',
                      othersFound: '$n $E doğru yapıyor.',
                      victFound: '$n sana doğru yapıyor.',
                      charNotFound: 'Burada yok.',
                      charAuto: 'Kendine yapıyorsun.',
                      othersAuto: '$n kendisine yapıyor.',
                      fieldCount: 8,
                      earlyStop: false,
                    },
                  ];
                  onUpdateArea((prev) => ({ ...prev, socials: next }));
                  setSelectedSocialIdx(next.length - 1);
                }
              }}
            >
              <Plus size={13} /> Ekle
            </button>
          </div>
        </div>

        <div className="entity-list-scroll">
          {mode === 'helps'
            ? filteredHelps.map((h) => (
                <button
                  key={h.idx}
                  type="button"
                  className={`entity-row ${selectedHelpIdx === h.idx ? 'active' : ''}`}
                  onClick={() => setSelectedHelpIdx(h.idx)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 600 }}>{h.keyword || '(başlıksız)'}</span>
                    <span className="badge">Sv.{h.level}</span>
                  </div>
                </button>
              ))
            : filteredSocials.map((s) => (
                <button
                  key={s.idx}
                  type="button"
                  className={`entity-row ${selectedSocialIdx === s.idx ? 'active' : ''}`}
                  onClick={() => setSelectedSocialIdx(s.idx)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 600 }}>{s.name}</span>
                    <span className="badge">{s.headerExtra || '—'}</span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {s.charNoArg}
                  </div>
                </button>
              ))}
        </div>
      </div>

      <div className="entity-editor-pane">
        {mode === 'helps' ? (
          currentHelp ? (
            <div className="card" style={{ maxWidth: 820 }}>
              <div className="card-title">
                <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <BookOpen size={15} style={{ color: 'var(--gold)' }} />
                  {currentHelp.keyword}
                </span>
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={() => {
                    onUpdateArea((prev) => ({
                      ...prev,
                      helps: prev.helps.filter((_, i) => i !== selectedHelpIdx),
                    }));
                    setSelectedHelpIdx(0);
                  }}
                >
                  <Trash2 size={12} /> Sil
                </button>
              </div>
              <div className="form-grid">
                <div className="field">
                  <label>Anahtar Kelimeler</label>
                  <input
                    className="input"
                    value={currentHelp.keyword}
                    onChange={(e) => {
                      const next = [...helps];
                      next[selectedHelpIdx] = { ...currentHelp, keyword: e.target.value };
                      onUpdateArea((prev) => ({ ...prev, helps: next }));
                    }}
                  />
                </div>
                <div className="field">
                  <label>Minimum Seviye (-1 = Herkes)</label>
                  <input
                    type="number"
                    className="input input-mono"
                    value={currentHelp.level}
                    onChange={(e) => {
                      const next = [...helps];
                      next[selectedHelpIdx] = { ...currentHelp, level: Number(e.target.value) };
                      onUpdateArea((prev) => ({ ...prev, helps: next }));
                    }}
                  />
                </div>
                <div className="field full">
                  <label>Yardım Metni</label>
                  <textarea
                    className="textarea textarea-mono"
                    rows={16}
                    value={currentHelp.text}
                    onChange={(e) => {
                      const next = [...helps];
                      next[selectedHelpIdx] = { ...currentHelp, text: e.target.value };
                      onUpdateArea((prev) => ({ ...prev, helps: next }));
                    }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div style={{ color: 'var(--text-muted)', padding: 30 }}>Yardım kaydı yok.</div>
          )
        ) : currentSocial ? (
          <div className="card" style={{ maxWidth: 820 }}>
            <div className="card-title">
              <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <MessageCircle size={15} style={{ color: 'var(--gold)' }} />
                {currentSocial.name}
              </span>
              <button
                type="button"
                className="btn btn-sm btn-danger"
                onClick={() => {
                  onUpdateArea((prev) => ({
                    ...prev,
                    socials: prev.socials.filter((_, i) => i !== selectedSocialIdx),
                  }));
                  setSelectedSocialIdx(0);
                }}
              >
                <Trash2 size={12} /> Sil
              </button>
            </div>
            <div className="form-grid">
              <div className="field">
                <label>Komut Adı</label>
                <input
                  className="input"
                  value={currentSocial.name}
                  onChange={(e) => {
                    const next = [...socials];
                    next[selectedSocialIdx] = { ...currentSocial, name: e.target.value };
                    onUpdateArea((prev) => ({ ...prev, socials: next }));
                  }}
                />
              </div>
              <div className="field">
                <label>Pozisyon Parametreleri</label>
                <input
                  className="input input-mono"
                  value={currentSocial.headerExtra || ''}
                  onChange={(e) => {
                    const next = [...socials];
                    next[selectedSocialIdx] = { ...currentSocial, headerExtra: e.target.value };
                    onUpdateArea((prev) => ({ ...prev, socials: next }));
                  }}
                />
              </div>
              {[
                ['charNoArg', 'Hedefsiz (Oyuncu)'],
                ['othersNoArg', 'Hedefsiz (Odadakiler)'],
                ['charFound', 'Hedefli (Oyuncu)'],
                ['othersFound', 'Hedefli (Odadakiler)'],
                ['victFound', 'Hedefli (Hedef)'],
                ['charNotFound', 'Hedef Bulunamadı'],
                ['charAuto', 'Kendine (Oyuncu)'],
                ['othersAuto', 'Kendine (Odadakiler)'],
              ].map(([key, label]) => (
                <div key={key} className="field full">
                  <label>{label}</label>
                  <input
                    className="input"
                    value={currentSocial[key] || ''}
                    onChange={(e) => {
                      const next = [...socials];
                      next[selectedSocialIdx] = { ...currentSocial, [key]: e.target.value, earlyStop: false, fieldCount: 8 };
                      onUpdateArea((prev) => ({ ...prev, socials: next }));
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div style={{ color: 'var(--text-muted)', padding: 30 }}>Sosyal komut yok.</div>
        )}
      </div>
    </div>
  );
}
