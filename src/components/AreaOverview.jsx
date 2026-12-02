import React from 'react';
import { createEmptyArea } from '../../shared/areParser.js';
import { AREA_FLAGS } from '../../shared/mangusTables.js';
import FlagPicker from './FlagPicker.jsx';
import { ScrollText } from 'lucide-react';

export default function AreaOverview({ area, onUpdateArea }) {
  const ad = area.areaData || {};

  const updateAd = (key, val) => {
    onUpdateArea((prev) => ({
      ...prev,
      areaData: { ...(prev.areaData ?? createEmptyArea(area.filename).areaData), [key]: val },
    }));
  };

  const iyi = Number(ad.Yonelim_iyi ?? 0);
  const yansiz = Number(ad.Yonelim_yansiz ?? 0);
  const kem = Number(ad.Yonelim_kem ?? 0);
  const totalAlign = iyi + yansiz + kem || 1;

  return (
    <div className="scroll-pane">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 920 }}>
        <div className="card">
          <div className="card-title">
            <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <ScrollText size={16} /> Bölge Bilgileri (#AREADATA)
            </span>
            <span className="badge badge-gold">Nesne Formatı: #{area.objectSectionKind}</span>
          </div>

          <div className="form-grid">
            <div className="field">
              <label>Bölge Adı (Name)</label>
              <input
                className="input"
                value={ad.Name || ''}
                onChange={(e) => updateAd('Name', e.target.value)}
              />
            </div>
            <div className="field">
              <label>Dosya Adı (Filename)</label>
              <input
                className="input input-mono"
                value={ad.Filename || ''}
                onChange={(e) => updateAd('Filename', e.target.value)}
              />
            </div>
            <div className="field">
              <label>Yazar (Builder)</label>
              <input
                className="input"
                value={ad.Builder || ''}
                onChange={(e) => updateAd('Builder', e.target.value)}
              />
            </div>
            <div className="field">
              <label>Çevirmen (Translator)</label>
              <input
                className="input"
                value={ad.Translator || ''}
                onChange={(e) => updateAd('Translator', e.target.value)}
              />
            </div>
            <div className="field">
              <label>Dil (Language)</label>
              <input
                className="input"
                value={ad.Language || ''}
                onChange={(e) => updateAd('Language', e.target.value)}
              />
            </div>
            <div className="field">
              <label>Yol Tarifi (Path)</label>
              <input
                className="input input-mono"
                value={ad.Path || ''}
                onChange={(e) => updateAd('Path', e.target.value)}
                placeholder="ör. 6d 10k a 6k 2b g"
              />
            </div>
          </div>

          <div className="form-grid" style={{ marginTop: 10 }}>
            <div className="form-grid">
              <div className="field">
                <label>Alt Seviye (Lowlevel)</label>
                <input
                  type="number"
                  className="input input-mono"
                  value={ad.Lowlevel ?? 0}
                  onChange={(e) => updateAd('Lowlevel', Number(e.target.value))}
                />
              </div>
              <div className="field">
                <label>Üst Seviye (Highlevel)</label>
                <input
                  type="number"
                  className="input input-mono"
                  value={ad.Highlevel ?? 0}
                  onChange={(e) => updateAd('Highlevel', Number(e.target.value))}
                />
              </div>
            </div>
            <div className="form-grid">
              <div className="field">
                <label>Min VNUM</label>
                <input
                  type="number"
                  className="input input-mono"
                  value={ad.Minvnum ?? 0}
                  onChange={(e) => updateAd('Minvnum', Number(e.target.value))}
                />
              </div>
              <div className="field">
                <label>Max VNUM</label>
                <input
                  type="number"
                  className="input input-mono"
                  value={ad.Maxvnum ?? 0}
                  onChange={(e) => updateAd('Maxvnum', Number(e.target.value))}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-title">
            <span>Yönelim Dağılımı (Yonelim_*)</span>
            <span className="badge">Toplam: %{iyi + yansiz + kem}</span>
          </div>
          <div className="align-bar" style={{ marginBottom: 12 }}>
            <div style={{ width: `${(iyi / totalAlign) * 100}%`, background: 'var(--emerald)' }} title={`İyi: %${iyi}`} />
            <div style={{ width: `${(yansiz / totalAlign) * 100}%`, background: 'var(--gold)' }} title={`Yansız: %${yansiz}`} />
            <div style={{ width: `${(kem / totalAlign) * 100}%`, background: 'var(--crimson)' }} title={`Kem: %${kem}`} />
          </div>
          <div className="form-grid-3">
            <div className="field">
              <label style={{ color: 'var(--emerald)' }}>İyi (%)</label>
              <input
                type="number"
                className="input input-mono"
                value={iyi}
                onChange={(e) => updateAd('Yonelim_iyi', Number(e.target.value))}
              />
            </div>
            <div className="field">
              <label style={{ color: 'var(--gold)' }}>Yansız (%)</label>
              <input
                type="number"
                className="input input-mono"
                value={yansiz}
                onChange={(e) => updateAd('Yonelim_yansiz', Number(e.target.value))}
              />
            </div>
            <div className="field">
              <label style={{ color: 'var(--crimson)' }}>Kem (%)</label>
              <input
                type="number"
                className="input input-mono"
                value={kem}
                onChange={(e) => updateAd('Yonelim_kem', Number(e.target.value))}
              />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="form-grid">
            <FlagPicker
              title="Bölge Bayrakları (#FLAG)"
              value={area.areaFlag || '0'}
              onChange={(val) =>
                onUpdateArea((prev) => ({
                  ...prev,
                  areaFlag: val === '0' ? '' : val,
                }))
              }
              table={AREA_FLAGS}
            />
            <div className="field full">
              <label>Reset Mesajı (#RESETMESSAGE)</label>
              <input
                className="input"
                value={area.resetMessage || ''}
                onChange={(e) =>
                  onUpdateArea((prev) => ({ ...prev, resetMessage: e.target.value }))
                }
                placeholder="Örn: Yaşamın yeni seslerini duyuyorsun..."
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
