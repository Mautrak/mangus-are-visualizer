import React, { useEffect, useMemo, useState } from 'react';
import { serializeAreFile } from '../../shared/areSerializer.js';
import { parseAreFile } from '../../shared/areParser.js';
import { lintArea } from '../utils/linter.js';
import { AlertTriangle, CheckCircle2, Info, XCircle, Code, GitCompare } from 'lucide-react';

function computeSimpleDiff(oldText, newText) {
  const a = oldText.split('\n');
  const b = newText.split('\n');
  const out = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    // Find next resync point within window
    let found = false;
    for (let win = 1; win <= 18 && !found; win++) {
      for (let da = 0; da <= win && !found; da++) {
        const db = win - da;
        if (i + da < a.length && j + db < b.length && a[i + da] === b[j + db]) {
          for (let k = 0; k < da; k++) out.push({ type: 'del', line: i + k + 1, text: a[i + k] });
          for (let k = 0; k < db; k++) out.push({ type: 'add', line: j + k + 1, text: b[j + k] });
          i += da;
          j += db;
          found = true;
        }
      }
    }
    if (!found) {
      if (i < a.length) {
        out.push({ type: 'del', line: i + 1, text: a[i] });
        i++;
      }
      if (j < b.length) {
        out.push({ type: 'add', line: j + 1, text: b[j] });
        j++;
      }
    }
    if (out.length > 600) {
      out.push({ type: 'ctx', line: 0, text: '... (fark çok uzun, kısaltıldı)' });
      break;
    }
  }
  return out;
}

export default function RawDiffView({
  area,
  originalRaw,
  sourceRaw,
  worldIndex,
  onReplaceArea,
  onJumpIssue,
}) {
  const [subMode, setSubMode] = useState('lint'); // 'lint' | 'diff' | 'raw'
  const generatedRaw = useMemo(() => serializeAreFile(area, sourceRaw), [area, sourceRaw]);
  const [rawDraft, setRawDraft] = useState(generatedRaw);
  const [parseErr, setParseErr] = useState('');

  useEffect(() => {
    setRawDraft(generatedRaw);
    setParseErr('');
  }, [generatedRaw]);

  const issues = useMemo(() => lintArea(area, worldIndex), [area, worldIndex]);
  const diffLines = useMemo(
    () => computeSimpleDiff(originalRaw || '', generatedRaw),
    [originalRaw, generatedRaw]
  );

  const applyRawEdits = () => {
    try {
      const nextParsed = parseAreFile(rawDraft, area.filename);
      setParseErr('');
      onReplaceArea(nextParsed, rawDraft);
    } catch (err) {
      setParseErr(err.message);
    }
  };

  return (
    <div className="scroll-pane" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div className="sidebar-filters">
          <button
            type="button"
            className={`chip ${subMode === 'lint' ? 'active' : ''}`}
            onClick={() => setSubMode('lint')}
          >
            Bölge Denetimi ({issues.length})
          </button>
          <button
            type="button"
            className={`chip ${subMode === 'diff' ? 'active' : ''}`}
            onClick={() => setSubMode('diff')}
          >
            <GitCompare size={11} style={{ marginRight: 4, verticalAlign: 'middle' }} />
            Değişiklik Farkı ({diffLines.length})
          </button>
          <button
            type="button"
            className={`chip ${subMode === 'raw' ? 'active' : ''}`}
            onClick={() => setSubMode('raw')}
          >
            <Code size={11} style={{ marginRight: 4, verticalAlign: 'middle' }} />
            Ham .are Metni
          </button>
        </div>
      </div>

      {subMode === 'lint' && (
        <div className="card">
          <div className="card-title">
            <span>Bütünlük &amp; Tutarlılık Denetimi</span>
            {issues.length === 0 && (
              <span className="badge badge-emerald">
                <CheckCircle2 size={12} /> Sorun yok
              </span>
            )}
          </div>
          {issues.length === 0 ? (
            <div style={{ color: 'var(--text-secondary)' }}>
              Tüm çıkışlar, VNUM aralıkları ve reset hedefleri geçerli görünüyor.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {issues.map((iss, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '7px 10px',
                    borderRadius: 6,
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {iss.level === 'error' && <XCircle size={14} style={{ color: 'var(--crimson)' }} />}
                    {iss.level === 'warn' && <AlertTriangle size={14} style={{ color: 'var(--amber)' }} />}
                    {iss.level === 'info' && <Info size={14} style={{ color: 'var(--arcane)' }} />}
                    <span className="badge">{iss.section}</span>
                    <span>{iss.msg}</span>
                  </span>
                  {iss.vnum !== undefined && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => onJumpIssue(iss)}
                    >
                      Git
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {subMode === 'diff' && (
        <div className="card">
          <div className="card-title">
            <span>Orijinal Dosyaya Göre Fark (Unified Diff)</span>
          </div>
          {diffLines.length === 0 ? (
            <div style={{ color: 'var(--text-secondary)' }}>Orijinal dosya ile birebir aynı.</div>
          ) : (
            <pre className="raw-pre">
              {diffLines.map((d, i) => (
                <span key={i} className={`diff-${d.type}`}>
                  {d.type === 'add' ? '+ ' : d.type === 'del' ? '- ' : '  '}
                  {d.line ? `[${d.line}] ` : ''}
                  {d.text}
                </span>
              ))}
            </pre>
          )}
        </div>
      )}

      {subMode === 'raw' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="card-title">
            <span>Ham .are Editörü</span>
            <button type="button" className="btn btn-sm btn-gold" onClick={applyRawEdits}>
              Ham Metni Uygula
            </button>
          </div>
          {parseErr && (
            <div className="badge badge-crimson" style={{ padding: '6px 10px' }}>
              Ayrıştırma Hatası: {parseErr}
            </div>
          )}
          <textarea
            className="textarea textarea-mono"
            style={{ minHeight: 520 }}
            value={rawDraft}
            onChange={(e) => setRawDraft(e.target.value)}
          />
        </div>
      )}
    </div>
  );
}
