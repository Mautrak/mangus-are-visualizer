import React, { useState, useEffect } from 'react';
import { hosted } from '../workspace/index.js';
import {
  Compass,
  FolderOpen,
  Search,
  Save,
  Download,
  Upload,
  Plus,
  RotateCcw,
} from 'lucide-react';

export default function TopBar({
  directory,
  onChangeDirectory,
  onOpenSearch,
  onUploadFile,
  onDownloadFile,
  onSaveFile,
  onRevertFile,
  onCreateNewArea,
  isDirty,
  isSaving,
  selectedFilename,
  areaCount,
}) {
  const [dirInput, setDirInput] = useState(directory || '');

  useEffect(() => {
    setDirInput(directory || '');
  }, [directory]);

  const submitDir = (e) => {
    e.preventDefault();
    if (dirInput.trim()) {
      onChangeDirectory(dirInput.trim());
    }
  };

  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-crest">
          <Compass size={19} />
        </div>
        <div>
          <div className="brand-title">MANGUS CARTOGRAPHICA</div>
          <div className="brand-sub">
            ARE Görselleştirici &amp; Editör · {areaCount} dosya yüklü
          </div>
        </div>
      </div>

      <div className="topbar-center">
        {hosted ? <span className="hosted-storage">
          Kayıt yeri: Bu tarayıcı · <a href="/world/credits.txt" target="_blank" rel="noreferrer">Kaynaklar</a>
        </span> : <form className="dir-form" onSubmit={submitDir}>
          <FolderOpen size={14} style={{ color: 'var(--gold)' }} />
          <input
            className="dir-input"
            value={dirInput}
            onChange={(e) => setDirInput(e.target.value)}
            placeholder="/yol/mangus/area"
            title="ARE dosyalarının bulunduğu dizin"
          />
          <button type="submit" className="btn btn-sm btn-ghost">
            Dizini Aç
          </button>
        </form>}

        <button
          type="button"
          className="btn btn-sm"
          onClick={onOpenSearch}
          title="Tüm diyarda ara (Ctrl/Cmd + K)"
        >
          <Search size={13} style={{ color: 'var(--gold)' }} />
          <span>Diyarda Ara</span>
          <span className="badge" style={{ padding: '0 4px', fontSize: 10 }}>⌘K</span>
        </button>
      </div>

      <div className="topbar-actions">
        <button type="button" className="btn btn-sm" onClick={onCreateNewArea}>
          <Plus size={13} />
          <span>Yeni Bölge</span>
        </button>

        <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
          <Upload size={13} />
          <span>Yükle</span>
          <input
            type="file"
            accept=".are"
            style={{ display: 'none' }}
            onChange={onUploadFile}
          />
        </label>

        {selectedFilename && (
          <>
            <button
              type="button"
              className="btn btn-sm"
              onClick={onDownloadFile}
              title="Düzenlenmiş .are dosyasını indir"
            >
              <Download size={13} />
              <span>İndir</span>
            </button>

            {isDirty && (
              <button
                type="button"
                className="btn btn-sm btn-danger"
                onClick={onRevertFile}
                title="Kaydedilmemiş değişiklikleri geri al"
              >
                <RotateCcw size={13} />
                <span>Geri Al</span>
              </button>
            )}

            <button
              type="button"
              className={`btn btn-sm ${isDirty ? 'btn-gold' : ''}`}
              onClick={onSaveFile}
              disabled={isSaving || !isDirty}
              title={hosted ? 'Bu tarayıcıya kaydet (Ctrl/Cmd + S)' : 'Diske kaydet (Ctrl/Cmd + S)'}
            >
              <Save size={13} />
              <span>{isSaving ? 'Kaydediliyor...' : isDirty ? 'Kaydet *' : 'Kaydedildi'}</span>
            </button>
          </>
        )}
      </div>
    </header>
  );
}
