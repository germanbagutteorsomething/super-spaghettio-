import {
  ArrowLeft,
  ArrowRight,
  Copy,
  Edit3,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { LevelEditor } from './components/LevelEditor';
import { LevelPreviewThumb } from './components/LevelPreviewThumb';
import { PhaserGameCanvas, PhaserGameHandle } from './components/PhaserGameCanvas';
import { ShareImportModal } from './components/ShareImportModal';
import { CAMPAIGN_LEVELS, FEATURED_COMMUNITY_LEVELS } from './data/campaignLevels';
import { GameHudState, LevelData, THEME_CONFIG } from './types/level';
import { cloneLevel, createBlankLevel, readLevelFromUrlHash } from './utils/levelCodec';

type ActiveView = 'play' | 'editor' | 'shared' | 'controls';

const STORAGE_KEY = 'super_spaghettio_saved_levels_v1';

function loadSavedLevels(): LevelData[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [view, setView] = useState<ActiveView>('play');
  const [activeLevel, setActiveLevel] = useState<LevelData>(() => {
    const sharedFromHash = readLevelFromUrlHash();
    return sharedFromHash || CAMPAIGN_LEVELS[0];
  });
  const [isTestingEditorLevel, setIsTestingEditorLevel] = useState(false);
  const [loadedFromShareLink, setLoadedFromShareLink] = useState<boolean>(() =>
    Boolean(readLevelFromUrlHash())
  );

  const [editorLevel, setEditorLevel] = useState<LevelData>(() =>
    createBlankLevel(80, 'Pasta Paradise', 'Chef Player', 'meadow')
  );
  const [savedLevels, setSavedLevels] = useState<LevelData[]>(() => loadSavedLevels());

  const [runKey, setRunKey] = useState(1);
  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [showTouchControls, setShowTouchControls] = useState(false);

  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareModalTab, setShareModalTab] = useState<'share' | 'import'>('share');
  const [shareTargetLevel, setShareTargetLevel] = useState<LevelData>(CAMPAIGN_LEVELS[0]);

  const [hud, setHud] = useState<GameHudState>({
    score: 0,
    coins: 0,
    lives: 3,
    timeLeft: activeLevel.timeLimit,
    sauceRemaining: 0,
    sauceDuration: 10,
    gameState: 'PLAYING',
    stompCombo: 0,
  });

  const gameRef = useRef<PhaserGameHandle | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedLevels));
    } catch {
      // ignore storage quota errors
    }
  }, [savedLevels]);

  useEffect(() => {
    const onHashChange = () => {
      const shared = readLevelFromUrlHash();
      if (shared) {
        setActiveLevel(shared);
        setIsTestingEditorLevel(false);
        setLoadedFromShareLink(true);
        setRunKey((k) => k + 1);
        setView('play');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleSelectCampaignLevel = useCallback((lvl: LevelData) => {
    setActiveLevel(cloneLevel(lvl));
    setIsTestingEditorLevel(false);
    setLoadedFromShareLink(false);
    setRunKey((k) => k + 1);
    setView('play');
  }, []);

  const handleTestEditorLevel = useCallback((lvl: LevelData) => {
    setActiveLevel(cloneLevel(lvl));
    setIsTestingEditorLevel(true);
    setLoadedFromShareLink(false);
    setRunKey((k) => k + 1);
    setView('play');
  }, []);

  const handleSaveCustomLevel = useCallback((lvl: LevelData) => {
    const copy = cloneLevel(lvl);
    setSavedLevels((prev) => {
      const idx = prev.findIndex((item) => item.id === copy.id);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = copy;
        return updated;
      }
      return [copy, ...prev];
    });
  }, []);

  const handleDeleteSavedLevel = useCallback((id: string) => {
    setSavedLevels((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleRemixInEditor = useCallback((lvl: LevelData) => {
    const copy = cloneLevel(lvl);
    copy.id = `custom-${Date.now().toString(36)}`;
    copy.name = `${lvl.name} Remix`.slice(0, 40);
    setEditorLevel(copy);
    setView('editor');
  }, []);

  const openShareModal = useCallback((lvl: LevelData, tab: 'share' | 'import' = 'share') => {
    setShareTargetLevel(cloneLevel(lvl));
    setShareModalTab(tab);
    setShareModalOpen(true);
  }, []);

  const handleImportLevel = useCallback(
    (imported: LevelData, action: 'play' | 'edit') => {
      if (action === 'edit') {
        setEditorLevel(cloneLevel(imported));
        setView('editor');
      } else {
        setActiveLevel(cloneLevel(imported));
        setIsTestingEditorLevel(false);
        setLoadedFromShareLink(true);
        setRunKey((k) => k + 1);
        setView('play');
      }
    },
    []
  );

  const handleToggleMute = () => {
    setMuted(soundEngine.toggleMute());
  };

  const currentCampaignIdx = CAMPAIGN_LEVELS.findIndex((l) => l.id === activeLevel.id);
  const nextCampaignLevel =
    currentCampaignIdx >= 0 && currentCampaignIdx < CAMPAIGN_LEVELS.length - 1
      ? CAMPAIGN_LEVELS[currentCampaignIdx + 1]
      : null;

  const saucePct =
    hud.sauceDuration > 0 ? Math.min(100, (hud.sauceRemaining / hud.sauceDuration) * 100) : 0;

  return (
    <div className="min-h-screen bg-[#111521] text-slate-100 flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="border-b border-white/10 bg-[#141927]">
        <div className="max-w-[1280px] mx-auto px-6 py-4 flex items-center justify-between gap-8">
          {/* Zone 1: Single text wordmark */}
          <button
            type="button"
            onClick={() => setView('play')}
            className="font-display text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-amber-400 transition-colors"
          >
            Super Spaghettio
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            <button
              type="button"
              onClick={() => setView('play')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                view === 'play'
                  ? 'border-red-500 text-white'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              Campaign
            </button>
            <button
              type="button"
              onClick={() => setView('editor')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                view === 'editor'
                  ? 'border-red-500 text-white'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              Level Editor
            </button>
            <button
              type="button"
              onClick={() => setView('shared')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                view === 'shared'
                  ? 'border-red-500 text-white'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              Shared Levels
            </button>
            <button
              type="button"
              onClick={() => setView('controls')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                view === 'controls'
                  ? 'border-red-500 text-white'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              How to Play
            </button>
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() =>
                openShareModal(view === 'editor' ? editorLevel : activeLevel, 'import')
              }
              className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Import / Share
            </button>
          </div>
        </div>

        {/* Mobile navigation row */}
        <div className="flex md:hidden items-center justify-around border-t border-white/5 px-3 py-2 text-xs font-medium">
          {(
            [
              ['play', 'Campaign'],
              ['editor', 'Editor'],
              ['shared', 'Shared'],
              ['controls', 'Guide'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              className={`px-2 py-1 rounded ${
                view === id ? 'text-white font-semibold' : 'text-slate-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-6">
        {view === 'play' && (
          <div className="space-y-5">
            {loadedFromShareLink && (
              <div className="bg-[#1A2030] border border-amber-500/30 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm text-slate-200">
                  Loaded shared stage <span className="font-semibold text-white">{activeLevel.name}</span> by {activeLevel.author}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleRemixInEditor(activeLevel)}
                    className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    Remix in Editor
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoadedFromShareLink(false)}
                    className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}

            {/* Game Stage Card + Clean Unobtrusive HUD */}
            <section className="bg-[#1A2030] border border-white/10 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-lg sm:text-xl font-bold text-white">
                    {activeLevel.name}
                  </h1>
                  <p className="text-xs text-slate-400">
                    By {activeLevel.author} · {THEME_CONFIG[activeLevel.theme].label} ·{' '}
                    {isTestingEditorLevel ? 'Editor Test Run' : 'Arcade Stage'}
                  </p>
                </div>

                {/* Tabular Telemetry Readout */}
                <div className="flex flex-wrap items-center gap-5 text-sm">
                  <div>
                    <span className="text-xs text-slate-400 mr-1.5">Score</span>
                    <span className="font-mono font-bold text-white tabular-nums">
                      {hud.score.toString().padStart(6, '0')}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 mr-1.5">Coins</span>
                    <span className="font-mono font-bold text-amber-400 tabular-nums">
                      {hud.coins}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 mr-1.5">Lives</span>
                    <span className="font-mono font-bold text-white tabular-nums">
                      {hud.lives}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 mr-1.5">Time</span>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        hud.timeLeft <= 25 ? 'text-red-400' : 'text-white'
                      }`}
                    >
                      {hud.timeLeft}s
                    </span>
                  </div>
                </div>

                {/* Stage Toolbar Controls */}
                <div className="flex items-center gap-2">
                  {isTestingEditorLevel && (
                    <button
                      type="button"
                      onClick={() => setView('editor')}
                      className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Back to Editor
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openShareModal(activeLevel, 'share')}
                    className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    Share
                  </button>
                  <button
                    type="button"
                    onClick={() => gameRef.current?.togglePause()}
                    title="Pause (P)"
                    className="p-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-slate-200 transition-colors"
                  >
                    <Pause className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => gameRef.current?.restart()}
                    title="Restart Stage (R)"
                    className="p-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-slate-200 transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleMute}
                    title={muted ? 'Unmute Sound' : 'Mute Sound'}
                    className="p-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-slate-200 transition-colors"
                  >
                    {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Tomato Sauce Invincibility Bar */}
              <div className="flex items-center gap-3 bg-[#111521] border border-white/5 rounded-lg px-3 py-2">
                <span
                  className={`text-xs font-semibold whitespace-nowrap ${
                    hud.sauceRemaining > 0 ? 'text-red-400' : 'text-slate-400'
                  }`}
                >
                  Tomato Sauce Power
                </span>
                <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-100 ${
                      hud.sauceRemaining > 0
                        ? 'bg-gradient-to-r from-red-600 via-red-500 to-amber-400'
                        : 'bg-slate-700'
                    }`}
                    style={{ width: `${saucePct}%` }}
                  />
                </div>
                <span className="font-mono text-xs tabular-nums text-slate-300 w-24 text-right">
                  {hud.sauceRemaining > 0
                    ? `INVINCIBLE ${hud.sauceRemaining.toFixed(1)}s`
                    : 'Ready'}
                </span>
              </div>

              {/* Phaser Viewport + State Overlays */}
              <div className="relative rounded-lg overflow-hidden border border-white/10">
                <PhaserGameCanvas
                  ref={gameRef}
                  level={activeLevel}
                  runKey={runKey}
                  onHudUpdate={setHud}
                />

                {hud.gameState === 'PAUSED' && (
                  <div className="absolute inset-0 bg-slate-950/75 flex items-center justify-center p-4">
                    <div className="bg-[#1A2030] border border-white/15 rounded-xl p-6 max-w-sm w-full text-center space-y-4">
                      <h2 className="font-display text-2xl font-bold text-white">Paused</h2>
                      <p className="text-sm text-slate-300">
                        Press P or click Resume to jump back in.
                      </p>
                      <div className="flex items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => gameRef.current?.togglePause()}
                          className="px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
                        >
                          Resume
                        </button>
                        <button
                          type="button"
                          onClick={() => gameRef.current?.restart()}
                          className="px-4 py-2.5 bg-slate-700 hover:bg-slate-600 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
                        >
                          Restart
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {hud.gameState === 'CLEARED' && (
                  <div className="absolute inset-0 bg-slate-950/75 flex items-center justify-center p-4">
                    <div className="bg-[#1A2030] border border-amber-400/35 rounded-xl p-6 max-w-md w-full text-center space-y-4">
                      <h2 className="font-display text-2xl font-extrabold text-amber-400">
                        Stage Clear!
                      </h2>
                      <p className="text-sm text-slate-300">
                        Super Spaghettio reached the Colander Flagpole in {activeLevel.name}.
                      </p>
                      <div className="grid grid-cols-3 gap-3 bg-[#111521] rounded-lg p-3 text-center">
                        <div>
                          <div className="text-[11px] text-slate-400">Final Score</div>
                          <div className="font-mono font-bold text-white tabular-nums">
                            {hud.score}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-slate-400">Coins</div>
                          <div className="font-mono font-bold text-amber-400 tabular-nums">
                            {hud.coins}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-slate-400">Time Left</div>
                          <div className="font-mono font-bold text-emerald-400 tabular-nums">
                            {hud.timeLeft}s
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => gameRef.current?.restart()}
                          className="px-4 py-2.5 bg-slate-700 hover:bg-slate-600 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
                        >
                          Play Again
                        </button>
                        {isTestingEditorLevel ? (
                          <button
                            type="button"
                            onClick={() => setView('editor')}
                            className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
                          >
                            Back to Editor
                          </button>
                        ) : nextCampaignLevel ? (
                          <button
                            type="button"
                            onClick={() => handleSelectCampaignLevel(nextCampaignLevel)}
                            className="px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
                          >
                            Next Stage
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setView('editor')}
                            className="px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
                          >
                            Build Your Own Stage
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {hud.gameState === 'GAME_OVER' && (
                  <div className="absolute inset-0 bg-slate-950/80 flex items-center justify-center p-4">
                    <div className="bg-[#1A2030] border border-red-500/40 rounded-xl p-6 max-w-md w-full text-center space-y-4">
                      <h2 className="font-display text-2xl font-extrabold text-red-400">
                        Out of Lives
                      </h2>
                      <p className="text-sm text-slate-300">
                        {hud.endReason || 'Super Spaghettio took too many hits.'}
                      </p>
                      <div className="text-xs text-slate-400">
                        Final Score: <span className="font-mono text-white">{hud.score}</span> ·
                        Coins: <span className="font-mono text-amber-400">{hud.coins}</span>
                      </div>
                      <div className="flex items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => gameRef.current?.restart()}
                          className="px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
                        >
                          Play Again
                        </button>
                        {isTestingEditorLevel && (
                          <button
                            type="button"
                            onClick={() => setView('editor')}
                            className="px-4 py-2.5 bg-slate-700 hover:bg-slate-600 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
                          >
                            Back to Editor
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Controls Footer & Optional On-Screen Touch Pad */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-slate-400">
                <span>
                  Move: Arrow Keys or A/D · Jump: Space, W, or Up · Sprint: Shift or Z · Pause: P ·
                  Restart: R
                </span>
                <button
                  type="button"
                  onClick={() => setShowTouchControls((v) => !v)}
                  className="text-slate-300 hover:text-white underline underline-offset-4"
                >
                  {showTouchControls ? 'Hide Touch Controls' : 'Show Touch Controls'}
                </button>
              </div>

              {showTouchControls && (
                <div className="flex items-center justify-between gap-4 pt-2 border-t border-white/10 select-none">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onPointerDown={() => gameRef.current?.setVirtualControl('left', true)}
                      onPointerUp={() => gameRef.current?.setVirtualControl('left', false)}
                      onPointerLeave={() => gameRef.current?.setVirtualControl('left', false)}
                      className="w-14 h-12 bg-[#111521] active:bg-red-600 border border-white/15 rounded-lg flex items-center justify-center text-white"
                      aria-label="Move Left"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onPointerDown={() => gameRef.current?.setVirtualControl('right', true)}
                      onPointerUp={() => gameRef.current?.setVirtualControl('right', false)}
                      onPointerLeave={() => gameRef.current?.setVirtualControl('right', false)}
                      className="w-14 h-12 bg-[#111521] active:bg-red-600 border border-white/15 rounded-lg flex items-center justify-center text-white"
                      aria-label="Move Right"
                    >
                      <ArrowRight className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onPointerDown={() => gameRef.current?.setVirtualControl('sprint', true)}
                      onPointerUp={() => gameRef.current?.setVirtualControl('sprint', false)}
                      onPointerLeave={() => gameRef.current?.setVirtualControl('sprint', false)}
                      className="px-4 h-12 bg-[#111521] active:bg-amber-500 active:text-slate-950 border border-white/15 rounded-lg text-xs font-semibold text-slate-200"
                    >
                      Sprint
                    </button>
                    <button
                      type="button"
                      onPointerDown={() => gameRef.current?.setVirtualControl('jump', true)}
                      onPointerUp={() => gameRef.current?.setVirtualControl('jump', false)}
                      onPointerLeave={() => gameRef.current?.setVirtualControl('jump', false)}
                      className="px-6 h-12 bg-red-600 active:bg-red-500 rounded-lg text-sm font-bold text-white"
                    >
                      Jump
                    </button>
                  </div>
                </div>
              )}
            </section>

            {/* Campaign World Selector */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-white">Campaign Stages</h2>
                <button
                  type="button"
                  onClick={() => setView('editor')}
                  className="text-xs font-medium text-amber-400 hover:text-amber-300"
                >
                  Create Custom Stage →
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {CAMPAIGN_LEVELS.map((lvl) => {
                  const isCurrent = activeLevel.id === lvl.id;
                  return (
                    <div
                      key={lvl.id}
                      className={`bg-[#1A2030] border rounded-xl overflow-hidden transition-colors ${
                        isCurrent ? 'border-red-500' : 'border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="aspect-[16/7] bg-slate-900 overflow-hidden">
                        <LevelPreviewThumb level={lvl} />
                      </div>
                      <div className="p-4 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-semibold text-white text-sm truncate">
                            {lvl.name}
                          </h3>
                          <p className="text-xs text-slate-400 mt-0.5 truncate">
                            {THEME_CONFIG[lvl.theme].label} · {lvl.width} tiles
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleRemixInEditor(lvl)}
                            title="Open copy in Level Editor"
                            className="p-2 bg-white/5 hover:bg-white/10 rounded-lg text-slate-300 hover:text-white transition-colors"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSelectCampaignLevel(lvl)}
                            className="px-3.5 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            Play
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {view === 'editor' && (
          <LevelEditor
            level={editorLevel}
            onChangeLevel={setEditorLevel}
            onTestPlay={handleTestEditorLevel}
            onSaveLevel={handleSaveCustomLevel}
            onOpenShare={(lvl) => openShareModal(lvl, 'share')}
          />
        )}

        {view === 'shared' && (
          <div className="space-y-8">
            {/* My Saved Custom Creations */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl font-bold text-white">
                    My Saved Stages
                  </h1>
                  <p className="text-sm text-slate-400 mt-0.5">
                    Saved locally in your browser · Share any stage as a static GitHub Pages URL
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openShareModal(editorLevel, 'import')}
                    className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    Import Code / File
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditorLevel(createBlankLevel(80, 'New Custom Stage', 'Chef Player', 'meadow'));
                      setView('editor');
                    }}
                    className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    New Stage
                  </button>
                </div>
              </div>

              {savedLevels.length === 0 ? (
                <div className="bg-[#1A2030] border border-white/10 rounded-xl p-8 text-center space-y-3">
                  <p className="text-sm text-slate-300">
                    You have not saved any custom stages yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => setView('editor')}
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold rounded-lg transition-colors"
                  >
                    Open Level Editor
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {savedLevels.map((lvl) => (
                    <div
                      key={lvl.id}
                      className="bg-[#1A2030] border border-white/10 rounded-xl overflow-hidden"
                    >
                      <div className="aspect-[16/7] bg-slate-900">
                        <LevelPreviewThumb level={lvl} />
                      </div>
                      <div className="p-4 space-y-3">
                        <div>
                          <h3 className="font-semibold text-white text-sm truncate">
                            {lvl.name}
                          </h3>
                          <p className="text-xs text-slate-400 mt-0.5">
                            By {lvl.author} · {lvl.width}×{lvl.height} ·{' '}
                            {THEME_CONFIG[lvl.theme].label}
                          </p>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditorLevel(cloneLevel(lvl));
                                setView('editor');
                              }}
                              className="p-2 bg-white/5 hover:bg-white/10 rounded-lg text-slate-300 hover:text-white"
                              title="Edit Stage"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openShareModal(lvl, 'share')}
                              className="p-2 bg-white/5 hover:bg-white/10 rounded-lg text-slate-300 hover:text-amber-400"
                              title="Get Share Link"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSavedLevel(lvl.id)}
                              className="p-2 bg-white/5 hover:bg-white/10 rounded-lg text-slate-300 hover:text-red-400"
                              title="Delete Stage"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveLevel(cloneLevel(lvl));
                              setIsTestingEditorLevel(false);
                              setRunKey((k) => k + 1);
                              setView('play');
                            }}
                            className="px-3.5 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            Play
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Featured Showcase Creations */}
            <section className="space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  Featured Community Showcase
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Play these showcase stages or open them in the editor to remix and share your own twist
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {FEATURED_COMMUNITY_LEVELS.map((lvl) => (
                  <div
                    key={lvl.id}
                    className="bg-[#1A2030] border border-white/10 rounded-xl overflow-hidden flex flex-col sm:flex-row"
                  >
                    <div className="sm:w-48 aspect-[16/10] sm:aspect-auto bg-slate-900 shrink-0">
                      <LevelPreviewThumb level={lvl} />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-white text-sm">{lvl.name}</h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          By {lvl.author} · {lvl.width} tiles · {THEME_CONFIG[lvl.theme].label}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSelectCampaignLevel(lvl)}
                          className="px-3.5 py-1.5 bg-red-600 hover:bg-red-500 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          Play
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemixInEditor(lvl)}
                          className="px-3.5 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-xs font-medium rounded-lg whitespace-nowrap shrink-0"
                        >
                          Remix
                        </button>
                        <button
                          type="button"
                          onClick={() => openShareModal(lvl, 'share')}
                          className="px-3.5 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-xs font-medium rounded-lg whitespace-nowrap shrink-0"
                        >
                          Share Link
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {view === 'controls' && (
          <div className="max-w-3xl space-y-6">
            <div>
              <h1 className="font-display text-2xl font-bold text-white">
                How to Play Super Spaghettio
              </h1>
              <p className="text-sm text-slate-400 mt-1">
                Classic 2D platforming built with Phaser.js and static URL level sharing for GitHub Pages.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-[#1A2030] border border-white/10 rounded-xl p-5 space-y-3">
                <h2 className="font-display text-base font-bold text-white">Controls</h2>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-400">Move Left / Right</dt>
                    <dd className="font-mono text-white">A / D or Arrow Keys</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-400">Jump (hold for higher)</dt>
                    <dd className="font-mono text-white">Space, W, or Up</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-400">Sprint</dt>
                    <dd className="font-mono text-white">Shift or Z</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-400">Pause / Restart</dt>
                    <dd className="font-mono text-white">P / R</dd>
                  </div>
                </dl>
              </div>

              <div className="bg-[#1A2030] border border-white/10 rounded-xl p-5 space-y-3">
                <h2 className="font-display text-base font-bold text-red-400">
                  Tomato Sauce Power-Up
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Bump red-trimmed <span className="font-semibold text-white">? Sauce</span> blocks
                  or grab floating Tomato Sauce bottles to unleash 10 seconds of invincible pasta
                  power. While glowing, Super Spaghettio runs faster, ignores fork spikes, and
                  launches Meatballs, Spiky Chilis, and Flying Garlics off-screen for escalating
                  combo points.
                </p>
              </div>
            </div>

            <div className="bg-[#1A2030] border border-white/10 rounded-xl p-5 space-y-2">
              <h2 className="font-display text-base font-bold text-white">
                Sharing Levels on GitHub Pages
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Every custom stage you create in the Level Editor encodes into a compact{' '}
                <span className="font-mono text-amber-400">#l=SPAG1:...</span> URL hash or JSON
                file. Because no server database is required, you can host the built static files
                directly on GitHub Pages and share playable level links with anyone.
              </p>
            </div>
          </div>
        )}
      </main>

      <ShareImportModal
        isOpen={shareModalOpen}
        initialTab={shareModalTab}
        level={shareTargetLevel}
        onClose={() => setShareModalOpen(false)}
        onImportLevel={handleImportLevel}
      />
    </div>
  );
}
