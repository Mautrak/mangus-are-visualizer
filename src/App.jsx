import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { parseAreFile } from '../shared/areParser.js';
import { serializeAreFile } from '../shared/areSerializer.js';
import { AREA_FLAGS, decodeFlagNames } from '../shared/mangusTables.js';
import TopBar from './components/TopBar.jsx';
import AreaSidebar from './components/AreaSidebar.jsx';
import MapExplorer from './components/MapExplorer.jsx';
import MobilesView from './components/MobilesView.jsx';
import ObjectsView from './components/ObjectsView.jsx';
import ResetsView from './components/ResetsView.jsx';
import AuxiliaryView from './components/AuxiliaryView.jsx';
import HelpsSocialsView from './components/HelpsSocialsView.jsx';
import AreaOverview from './components/AreaOverview.jsx';
import RawDiffView from './components/RawDiffView.jsx';
import GlobalSearchModal from './components/GlobalSearchModal.jsx';
import {
  Map as MapIcon,
  Skull,
  Sword,
  RefreshCw,
  Store,
  BookOpen,
  ScrollText,
  Code2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

export default function App() {
  const [directory, setDirectory] = useState('');
  const [diskAreas, setAreas] = useState([]);
  const [worldIndex, setWorldIndex] = useState({ rooms: {}, mobiles: {}, objects: {} });

  const [selectedFilename, setSelectedFilename] = useState('');
  const [loadedMap, setLoadedMap] = useState({}); // filename -> { parsed, originalRaw, localOnly }
  const dirtyFiles = useMemo(() => new Set(Object.keys(loadedMap).filter((name) => loadedMap[name].dirty)), [loadedMap]);
  const areas = useMemo(() => [
    ...Object.values(loadedMap).filter((entry) => entry.localOnly).map(({ parsed }) => ({
      filename: parsed.filename, name: parsed.areaData?.Name || parsed.filename,
      counts: { rooms: parsed.rooms.length, mobiles: parsed.mobiles.length, objects: parsed.objects.length,
        helps: parsed.helps.length, socials: parsed.socials.length },
    })),
    ...diskAreas,
  ], [diskAreas, loadedMap]);
  const [helpTarget, setHelpTarget] = useState({ idx: 0, revision: 0 });
  const saving = useRef(false);

  const [activeTab, setActiveTab] = useState('map');
  const [selectedRoomVnum, setSelectedRoomVnum] = useState(null);
  const [selectedMobVnum, setSelectedMobVnum] = useState(null);
  const [selectedObjVnum, setSelectedObjVnum] = useState(null);

  const [searchOpen, setSearchOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((msg, kind = 'ok') => {
    setToast({ msg, kind });
    setTimeout(() => setToast(null), 3200);
  }, []);

  const applySnapshot = useCallback((snap) => {
    setDirectory(snap.directory || '');
    setAreas(snap.areas || []);
    setWorldIndex(snap.worldIndex || { rooms: {}, mobiles: {}, objects: {} });
  }, []);

  const loadDirectory = useCallback(async () => {
    try {
      const res = await fetch('/api/areas');
      const snap = await res.json();
      if (!res.ok) throw new Error(snap.error || 'Dizin okunamadı');
      applySnapshot(snap);
      if (snap.areas?.length > 0) {
        const preferred = snap.areas.find((a) => a.filename === 'selenge.are') || snap.areas[0];
        setSelectedFilename((prev) => prev || preferred.filename);
      }
    } catch (err) {
      showToast(`Dizin yüklenemedi: ${err.message}`, 'err');
    }
  }, [applySnapshot, showToast]);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  const currentEntry = loadedMap[selectedFilename] || null;
  const currentArea = currentEntry?.parsed || null;
  useEffect(() => {
    if (!selectedFilename || currentEntry) return;
    const controller = new AbortController();
    async function loadSelected() {
      try {
        const res = await fetch(`/api/areas/${encodeURIComponent(selectedFilename)}?directory=${encodeURIComponent(directory)}`, { signal: controller.signal });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        if (controller.signal.aborted) return;
        setLoadedMap((prev) => prev[selectedFilename] ? prev : ({
          ...prev, [selectedFilename]: { parsed: data.parsed, originalRaw: data.raw },
        }));
      } catch (err) {
        if (!controller.signal.aborted) showToast(`${selectedFilename} açılamadı: ${err.message}`, 'err');
      }
    }
    loadSelected();
    return () => controller.abort();
  }, [selectedFilename, currentEntry, directory, showToast]);

  useEffect(() => {
    if (!dirtyFiles.size) return;
    const warn = (event) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirtyFiles]);

  const updateCurrentArea = useCallback(
    (updater, sourceRaw) => {
      if (!selectedFilename) return;
      setLoadedMap((prev) => {
        const entry = prev[selectedFilename];
        if (!entry) return prev;
        const nextParsed = typeof updater === 'function' ? updater(entry.parsed) : updater;
        return {
          ...prev,
          [selectedFilename]: { ...entry, parsed: nextParsed, sourceRaw: sourceRaw ?? entry.sourceRaw, dirty: true },
        };
      });
    },
    [selectedFilename]
  );

  const handleSave = useCallback(async () => {
    if (!selectedFilename || !currentEntry || saving.current) return;
    saving.current = true;
    setIsSaving(true);
    try {
      const res = await fetch(`/api/areas/${encodeURIComponent(selectedFilename)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          directory,
          expectedRaw: currentEntry.localOnly ? null : currentEntry.originalRaw,
          raw: serializeAreFile(currentEntry.parsed, currentEntry.sourceRaw ?? currentEntry.originalRaw),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Kaydetme hatası');
      setLoadedMap((prev) => {
        const latest = prev[selectedFilename];
        if (!latest) return prev;
        const saved = latest === currentEntry
          ? { parsed: data.parsed, originalRaw: data.raw }
          : { ...latest, originalRaw: data.raw, localOnly: false, dirty: true };
        return { ...prev, [selectedFilename]: saved };
      });
      // Refresh directory summary
      const snapRes = await fetch('/api/areas');
      applySnapshot(await snapRes.json());
      showToast(`${selectedFilename} diske kaydedildi.`);
    } catch (err) {
      showToast(err.message, 'err');
    } finally {
      saving.current = false;
      setIsSaving(false);
    }
  }, [selectedFilename, currentEntry, directory, applySnapshot, showToast]);

  const handleRevert = useCallback(() => {
    if (!selectedFilename || !currentEntry) return;
    if (currentEntry.localOnly) {
      setLoadedMap((prev) => {
        const remaining = { ...prev };
        delete remaining[selectedFilename];
        return remaining;
      });
      setSelectedFilename(diskAreas[0]?.filename || '');
      return;
    }
    const restored = parseAreFile(currentEntry.originalRaw, selectedFilename);
    setLoadedMap((prev) => ({
      ...prev,
      [selectedFilename]: { ...currentEntry, parsed: restored, sourceRaw: undefined, dirty: false },
    }));
    showToast(`${selectedFilename} geri alındı.`);
  }, [selectedFilename, currentEntry, diskAreas, showToast]);

  // Global keyboard shortcuts (Cmd/Ctrl+K search, Cmd/Ctrl+S save)
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (dirtyFiles.has(selectedFilename)) handleSave();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dirtyFiles, selectedFilename, handleSave]);

  const handleChangeDirectory = async (nextDir) => {
    if (saving.current) return;
    if (dirtyFiles.size && !window.confirm('Kaydedilmemiş değişiklikler bırakılsın mı?')) return;
    try {
      const res = await fetch('/api/directory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ directory: nextDir }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setLoadedMap({});
      setActiveTab(data.areas?.[0]?.counts.rooms ? 'map' : 'helps');
      applySnapshot(data);
      if (data.areas?.length > 0) {
        setSelectedFilename(data.areas[0].filename);
      } else {
        setSelectedFilename('');
      }
      showToast(`Dizin açıldı: ${data.directory}`);
    } catch (err) {
      showToast(err.message, 'err');
    }
  };

  const handleUploadFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    if (!file.name.toLowerCase().endsWith('.are')) {
      showToast('Bir .are dosyası seçin.', 'err');
      return;
    }
    if (areas.some((area) => area.filename === file.name)) {
      showToast('Bu ad dizinde zaten var. Dosyayı listeden açın veya farklı adla yükleyin.', 'err');
      return;
    }
    try {
      const raw = await file.text();
      const parsed = parseAreFile(raw, file.name);
      setLoadedMap((prev) => ({
        ...prev,
        [file.name]: { parsed, originalRaw: raw, localOnly: true, dirty: true },
      }));
      setActiveTab(parsed.rooms.length ? 'map' : parsed.helps.length || parsed.socials.length ? 'helps' : 'overview');
      setSelectedFilename(file.name);
      showToast(`${file.name} yüklendi.`);
    } catch (err) {
      showToast(`Dosya okunamadı: ${err.message}`, 'err');
    }
  };

  const handleDownloadFile = () => {
    if (!currentArea) return;
    const text = serializeAreFile(currentArea, currentEntry.sourceRaw ?? currentEntry.originalRaw);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = selectedFilename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateNewArea = async () => {
    const name = window.prompt('Yeni bölge dosya adı (ör. ejder_vadisi.are):', 'yeni_bolge.are');
    if (!name) return;
    try {
      const res = await fetch('/api/areas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: name, directory }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setLoadedMap((prev) => ({
        ...prev,
        [data.filename]: { parsed: data.parsed, originalRaw: data.raw, localOnly: false },
      }));
      const snapRes = await fetch('/api/areas');
      applySnapshot(await snapRes.json());
      setSelectedFilename(data.filename);
      setActiveTab('overview');
      showToast(`${data.filename} oluşturuldu.`);
    } catch (err) {
      showToast(err.message, 'err');
    }
  };

  const jumpToTarget = (target) => {
    setSelectedFilename(target.filename);

    if (target.kind === 'room') {
      setSelectedRoomVnum(target.vnum);
      setActiveTab('map');
    } else if (target.kind === 'mobile') {
      setSelectedMobVnum(target.vnum);
      setActiveTab('mobiles');
    } else if (target.kind === 'object') {
      setSelectedObjVnum(target.vnum);
      setActiveTab('objects');
    } else if (target.kind === 'help') {
      setHelpTarget((prev) => ({ idx: target.vnum, revision: prev.revision + 1 }));
      setActiveTab('helps');
    }
  };

  const areaFlagNames = useMemo(
    () => decodeFlagNames(currentArea?.areaFlag || '', AREA_FLAGS),
    [currentArea?.areaFlag]
  );

  const tabs = currentArea
    ? [
        { id: 'map', label: 'Harita & Odalar', icon: <MapIcon size={14} />, count: currentArea.rooms?.length || 0 },
        { id: 'mobiles', label: 'Yaratıklar', icon: <Skull size={14} />, count: currentArea.mobiles?.length || 0 },
        { id: 'objects', label: 'Eşyalar', icon: <Sword size={14} />, count: currentArea.objects?.length || 0 },
        { id: 'resets', label: 'Resetler', icon: <RefreshCw size={14} />, count: currentArea.resets?.length || 0 },
        {
          id: 'aux',
          label: 'Dükkan / Spec / Prog',
          icon: <Store size={14} />,
          count:
            (currentArea.shops?.length || 0) +
            (currentArea.specials?.filter((s) => !s.isComment).length || 0) +
            (currentArea.omprogs?.filter((p) => !p.isComment).length || 0) +
            (currentArea.practicers?.filter((p) => !p.isComment).length || 0) +
            (currentArea.olimits?.filter((l) => !l.isComment).length || 0),
        },
        {
          id: 'helps',
          label: 'Yardım & Sosyal',
          icon: <BookOpen size={14} />,
          count: (currentArea.helps?.length || 0) + (currentArea.socials?.length || 0),
        },
        { id: 'overview', label: 'Bölge Bilgisi', icon: <ScrollText size={14} /> },
        { id: 'raw', label: 'Denetim / Diff / Ham', icon: <Code2 size={14} /> },
      ]
    : [];

  return (
    <div className="app-shell">
      <TopBar
        directory={directory}
        onChangeDirectory={handleChangeDirectory}
        onOpenSearch={() => setSearchOpen(true)}
        onUploadFile={handleUploadFile}
        onDownloadFile={handleDownloadFile}
        onSaveFile={handleSave}
        onRevertFile={handleRevert}
        onCreateNewArea={handleCreateNewArea}
        isDirty={dirtyFiles.has(selectedFilename)}
        isSaving={isSaving}
        selectedFilename={selectedFilename}
        areaCount={areas.length}
      />

      <div className="workspace-body">
        <AreaSidebar
          areas={areas}
          selectedFilename={selectedFilename}
          onSelectArea={(fn) => {
            setSelectedFilename(fn);
            setSelectedRoomVnum(null);
            setSelectedMobVnum(null);
            setSelectedObjVnum(null);
            setHelpTarget({ idx: 0, revision: 0 });
            const summary = areas.find((row) => row.filename === fn);
            setActiveTab(summary?.counts.rooms ? 'map' : summary?.counts.helps || summary?.counts.socials ? 'helps' : 'overview');
          }}
          dirtyFiles={dirtyFiles}
        />

        <main className="stage">
          {!currentArea ? (
            <div style={{ flex: 1, display: 'grid', placeItems: 'center', color: 'var(--text-muted)' }}>
              Sol taraftan bir .are dosyası seçin veya yeni bölge oluşturun.
            </div>
          ) : (
            <>
              <div className="area-banner">
                <div className="area-banner-row">
                  <div>
                    <h1 className="area-heading">
                      <span>{currentArea.areaData?.Name || selectedFilename}</span>
                      {dirtyFiles.has(selectedFilename) && (
                        <span className="badge" style={{ color: 'var(--amber)', borderColor: 'var(--amber)' }}>
                          Kaydedilmemiş
                        </span>
                      )}
                    </h1>
                    <div className="area-subline">
                      <span className="badge badge-gold">{selectedFilename}</span>
                      {currentArea.areaData?.Builder && (
                        <span>Yazar: <strong>{currentArea.areaData.Builder}</strong></span>
                      )}
                      {currentArea.areaData?.Translator && (
                        <span>Çeviri: {currentArea.areaData.Translator}</span>
                      )}
                      {currentArea.areaData?.Maxvnum > 0 && (
                        <span className="badge">
                          VNUM {currentArea.areaData.Minvnum}–{currentArea.areaData.Maxvnum}
                        </span>
                      )}
                      {currentArea.areaData?.Highlevel > 0 && (
                        <span className="badge badge-emerald">
                          Seviye {currentArea.areaData.Lowlevel}–{currentArea.areaData.Highlevel}
                        </span>
                      )}
                      {areaFlagNames.map((fn) => (
                        <span key={fn} className="badge badge-crimson">
                          {fn}
                        </span>
                      ))}
                      {currentArea.areaData?.Path && (
                        <span className="badge badge-arcane" title="Yol tarifi">
                          Yol: {currentArea.areaData.Path}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="tabs-bar">
                  {tabs.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`tab-btn ${activeTab === t.id ? 'active' : ''}`}
                      onClick={() => setActiveTab(t.id)}
                    >
                      {t.icon}
                      <span>{t.label}</span>
                      {t.count !== undefined && <span className="tab-count">{t.count}</span>}
                    </button>
                  ))}
                </div>
              </div>

              <div className="stage-content" key={selectedFilename}>
                {activeTab === 'map' && (
                  <MapExplorer
                    area={currentArea}
                    selectedRoomVnum={selectedRoomVnum}
                    onSelectRoom={setSelectedRoomVnum}
                    onUpdateArea={updateCurrentArea}
                    worldIndex={worldIndex}
                    onNavigateExternal={(fn, vnum) =>
                      jumpToTarget({ kind: 'room', filename: fn, vnum })
                    }
                  />
                )}
                {activeTab === 'mobiles' && (
                  <MobilesView
                    area={currentArea}
                    selectedMobVnum={selectedMobVnum}
                    onSelectMob={setSelectedMobVnum}
                    onUpdateArea={updateCurrentArea}
                    onJumpToRoom={(vnum) => {
                      setSelectedRoomVnum(vnum);
                      setActiveTab('map');
                    }}
                  />
                )}
                {activeTab === 'objects' && (
                  <ObjectsView
                    area={currentArea}
                    selectedObjVnum={selectedObjVnum}
                    onSelectObj={setSelectedObjVnum}
                    onUpdateArea={updateCurrentArea}
                  />
                )}
                {activeTab === 'resets' && (
                  <ResetsView
                    area={currentArea}
                    onUpdateArea={updateCurrentArea}
                    worldIndex={worldIndex}
                    onJumpToRoom={(vnum) => {
                      setSelectedRoomVnum(vnum);
                      setActiveTab('map');
                    }}
                  />
                )}
                {activeTab === 'aux' && (
                  <AuxiliaryView area={currentArea} onUpdateArea={updateCurrentArea} />
                )}
                {activeTab === 'helps' && (
                  <HelpsSocialsView key={helpTarget.revision} initialIdx={helpTarget.idx} area={currentArea} onUpdateArea={updateCurrentArea} />
                )}
                {activeTab === 'overview' && (
                  <AreaOverview area={currentArea} onUpdateArea={updateCurrentArea} />
                )}
                {activeTab === 'raw' && (
                  <RawDiffView
                    area={currentArea}
                    originalRaw={currentEntry.originalRaw}
                    sourceRaw={currentEntry.sourceRaw ?? currentEntry.originalRaw}
                    worldIndex={worldIndex}
                    onReplaceArea={updateCurrentArea}
                    onJumpIssue={(iss) => {
                      if (iss.section === 'ROOMS') {
                        setSelectedRoomVnum(iss.vnum);
                        setActiveTab('map');
                      } else if (iss.section === 'MOBILES') {
                        setSelectedMobVnum(iss.vnum);
                        setActiveTab('mobiles');
                      } else if (iss.section === 'OBJECTS') {
                        setSelectedObjVnum(iss.vnum);
                        setActiveTab('objects');
                      }
                    }}
                  />
                )}
              </div>
            </>
          )}
        </main>
      </div>

      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onJump={jumpToTarget}
      />

      {toast && (
        <div
          className="toast"
          style={{
            borderColor: toast.kind === 'err' ? 'var(--crimson)' : 'var(--emerald)',
          }}
        >
          {toast.kind === 'err' ? (
            <AlertCircle size={16} style={{ color: 'var(--crimson)' }} />
          ) : (
            <CheckCircle2 size={16} style={{ color: 'var(--emerald)' }} />
          )}
          <span>{toast.msg}</span>
        </div>
      )}
    </div>
  );
}
