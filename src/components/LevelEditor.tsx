import {
  Grid,
  Play,
  Redo2,
  Save,
  Share2,
  Trash2,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { MouseEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { drawTileToContext } from '../game/textures';
import {
  LevelData,
  LevelTheme,
  MAX_LEVEL_WIDTH,
  MIN_LEVEL_WIDTH,
  THEME_CONFIG,
  TILE_CATALOG,
  TILE_SIZE,
  TileType,
} from '../types/level';
import {
  cloneLevel,
  createBlankLevel,
  resizeLevelWidth,
  validateLevel,
} from '../utils/levelCodec';

interface TileIconProps {
  tile: TileType;
  theme: LevelTheme;
}

function TileIcon({ tile, theme }: TileIconProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 28, 28);
    if (tile === TileType.EMPTY) {
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(6, 6);
      ctx.lineTo(22, 22);
      ctx.moveTo(22, 6);
      ctx.lineTo(6, 22);
      ctx.stroke();
    } else {
      drawTileToContext(ctx, tile, 0, 0, 28, theme);
    }
  }, [tile, theme]);

  return <canvas ref={ref} width={28} height={28} className="pixel-canvas shrink-0 rounded" />;
}

interface LevelEditorProps {
  level: LevelData;
  onChangeLevel: (next: LevelData) => void;
  onTestPlay: (level: LevelData) => void;
  onSaveLevel: (level: LevelData) => void;
  onOpenShare: (level: LevelData) => void;
}

export function LevelEditor({
  level,
  onChangeLevel,
  onTestPlay,
  onSaveLevel,
  onOpenShare,
}: LevelEditorProps) {
  const [selectedTile, setSelectedTile] = useState<TileType>(TileType.GROUND);
  const [showGrid, setShowGrid] = useState(true);
  const [zoom, setZoom] = useState<number>(1);
  const [undoStack, setUndoStack] = useState<LevelData[]>([]);
  const [redoStack, setRedoStack] = useState<LevelData[]>([]);
  const [hoverCell, setHoverCell] = useState<{ x: number; y: number } | null>(null);
  const [saveNotice, setSaveNotice] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scrollWrapRef = useRef<HTMLDivElement | null>(null);
  const isPaintingRef = useRef<boolean>(false);
  const paintModeRef = useRef<'paint' | 'erase'>('paint');
  const snapshotBeforeStrokeRef = useRef<LevelData | null>(null);

  const validation = useMemo(() => validateLevel(level), [level]);
  const selectedMeta = useMemo(
    () => TILE_CATALOG.find((t) => t.type === selectedTile) || TILE_CATALOG[0],
    [selectedTile]
  );

  const pushHistory = useCallback((snapshot: LevelData) => {
    setUndoStack((prev) => [...prev.slice(-39), cloneLevel(snapshot)]);
    setRedoStack([]);
  }, []);

  const handleUndo = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setRedoStack((r) => [...r, cloneLevel(level)]);
      onChangeLevel(last);
      return prev.slice(0, -1);
    });
  }, [level, onChangeLevel]);

  const handleRedo = useCallback(() => {
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[prev.length - 1];
      setUndoStack((u) => [...u, cloneLevel(level)]);
      onChangeLevel(next);
      return prev.slice(0, -1);
    });
  }, [level, onChangeLevel]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  // Draw live editor canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const S = TILE_SIZE;
    const w = level.width * S;
    const h = level.height * S;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    const themeCfg = THEME_CONFIG[level.theme];
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, themeCfg.skyTop);
    grad.addColorStop(1, themeCfg.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    for (let y = 0; y < level.height; y++) {
      for (let x = 0; x < level.width; x++) {
        const t = level.grid[y][x] as TileType;
        if (t !== TileType.EMPTY) {
          drawTileToContext(ctx, t, x * S, y * S, S, level.theme);
          if (t === TileType.GOAL) {
            // Visual flagpole silhouette extending upward in editor
            ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
            ctx.fillRect(x * S + S / 2 - 2, Math.max(0, (y - 4) * S), 4, 4 * S);
          }
        }
      }
    }

    if (showGrid) {
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= level.width; x++) {
        ctx.beginPath();
        ctx.moveTo(x * S + 0.5, 0);
        ctx.lineTo(x * S + 0.5, h);
        ctx.stroke();
      }
      for (let y = 0; y <= level.height; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * S + 0.5);
        ctx.lineTo(w, y * S + 0.5);
        ctx.stroke();
      }
    }

    if (hoverCell) {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.strokeRect(hoverCell.x * S + 1, hoverCell.y * S + 1, S - 2, S - 2);
    }
  }, [level, showGrid, hoverCell]);

  const getCellFromEvent = (e: MouseEvent<HTMLCanvasElement>): { x: number; y: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const cx = Math.floor(((e.clientX - rect.left) * scaleX) / TILE_SIZE);
    const cy = Math.floor(((e.clientY - rect.top) * scaleY) / TILE_SIZE);
    if (cx < 0 || cx >= level.width || cy < 0 || cy >= level.height) return null;
    return { x: cx, y: cy };
  };

  const applyTileAt = (x: number, y: number, tileToPlace: TileType) => {
    if (level.grid[y][x] === tileToPlace) return;
    const next = cloneLevel(level);

    // Ensure unique Spawn and Goal tiles
    if (tileToPlace === TileType.SPAWN || tileToPlace === TileType.GOAL) {
      for (let ry = 0; ry < next.height; ry++) {
        for (let rx = 0; rx < next.width; rx++) {
          if (next.grid[ry][rx] === tileToPlace) {
            next.grid[ry][rx] = TileType.EMPTY;
          }
        }
      }
    }

    next.grid[y][x] = tileToPlace;
    onChangeLevel(next);
  };

  const handleCanvasMouseDown = (e: MouseEvent<HTMLCanvasElement>) => {
    const cell = getCellFromEvent(e);
    if (!cell) return;
    snapshotBeforeStrokeRef.current = cloneLevel(level);
    isPaintingRef.current = true;
    const isRightClick = e.button === 2;
    paintModeRef.current = isRightClick ? 'erase' : 'paint';
    applyTileAt(cell.x, cell.y, isRightClick ? TileType.EMPTY : selectedTile);
  };

  const handleCanvasMouseMove = (e: MouseEvent<HTMLCanvasElement>) => {
    const cell = getCellFromEvent(e);
    setHoverCell(cell);
    if (!isPaintingRef.current || !cell) return;
    const tile = paintModeRef.current === 'erase' ? TileType.EMPTY : selectedTile;
    applyTileAt(cell.x, cell.y, tile);
  };

  const finishStroke = () => {
    if (isPaintingRef.current && snapshotBeforeStrokeRef.current) {
      pushHistory(snapshotBeforeStrokeRef.current);
    }
    isPaintingRef.current = false;
    snapshotBeforeStrokeRef.current = null;
  };

  const handleClearCanvas = () => {
    pushHistory(level);
    const fresh = createBlankLevel(level.width, level.name, level.author, level.theme);
    fresh.id = level.id;
    onChangeLevel(fresh);
  };

  const handleSave = () => {
    onSaveLevel(level);
    setSaveNotice(true);
    setTimeout(() => setSaveNotice(false), 1800);
  };

  const categories: Array<{ id: 'terrain' | 'items' | 'enemies' | 'special'; title: string }> = [
    { id: 'terrain', title: 'Terrain & Blocks' },
    { id: 'items', title: 'Power-Ups & Coins' },
    { id: 'enemies', title: 'Enemies & Hazards' },
    { id: 'special', title: 'Stage Markers & Tools' },
  ];

  return (
    <div className="space-y-4">
      {/* Editor Controls Bar */}
      <div className="bg-[#1A2030] border border-white/10 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              Stage Name
            </label>
            <input
              type="text"
              maxLength={40}
              value={level.name}
              onChange={(e) => onChangeLevel({ ...level, name: e.target.value })}
              className="bg-[#111521] border border-white/10 rounded-lg px-3 py-1.5 text-sm font-semibold text-white w-48 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              Creator
            </label>
            <input
              type="text"
              maxLength={28}
              value={level.author}
              onChange={(e) => onChangeLevel({ ...level, author: e.target.value })}
              className="bg-[#111521] border border-white/10 rounded-lg px-3 py-1.5 text-sm text-slate-200 w-36 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              World Theme
            </label>
            <select
              value={level.theme}
              onChange={(e) =>
                onChangeLevel({ ...level, theme: e.target.value as LevelTheme })
              }
              className="bg-[#111521] border border-white/10 rounded-lg px-3 py-1.5 text-sm text-slate-200 focus:outline-none focus:border-amber-400"
            >
              <option value="meadow">Marinara Meadows</option>
              <option value="bistro">Sunset Bistro</option>
              <option value="fortress">Al Dente Fortress</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              Width ({level.width} tiles)
            </label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  pushHistory(level);
                  onChangeLevel(resizeLevelWidth(level, Math.max(MIN_LEVEL_WIDTH, level.width - 12)));
                }}
                className="px-2.5 py-1.5 bg-[#111521] border border-white/10 rounded-lg text-xs text-slate-300 hover:text-white"
              >
                -12
              </button>
              <button
                type="button"
                onClick={() => {
                  pushHistory(level);
                  onChangeLevel(resizeLevelWidth(level, Math.min(MAX_LEVEL_WIDTH, level.width + 12)));
                }}
                className="px-2.5 py-1.5 bg-[#111521] border border-white/10 rounded-lg text-xs text-slate-300 hover:text-white"
              >
                +12
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            title="Undo (Ctrl+Z)"
            className="p-2 bg-[#111521] border border-white/10 rounded-lg text-slate-300 hover:text-white disabled:opacity-35 transition-colors"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            title="Redo (Ctrl+Y)"
            className="p-2 bg-[#111521] border border-white/10 rounded-lg text-slate-300 hover:text-white disabled:opacity-35 transition-colors"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            title="Toggle Gridlines"
            className={`p-2 border rounded-lg transition-colors ${
              showGrid
                ? 'bg-white/10 border-amber-400/50 text-amber-300'
                : 'bg-[#111521] border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            <Grid className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
            title="Zoom Out"
            className="p-2 bg-[#111521] border border-white/10 rounded-lg text-slate-300 hover:text-white transition-colors"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.35, Number((z + 0.15).toFixed(2))))}
            title="Zoom In"
            className="p-2 bg-[#111521] border border-white/10 rounded-lg text-slate-300 hover:text-white transition-colors"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleClearCanvas}
            title="Reset to Blank Stage"
            className="p-2 bg-[#111521] border border-white/10 rounded-lg text-slate-300 hover:text-red-400 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>

          <div className="h-6 w-px bg-white/10 mx-1" />

          <button
            type="button"
            onClick={handleSave}
            className="px-3.5 py-2 bg-slate-700 hover:bg-slate-600 text-white text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Save className="w-4 h-4" />
            {saveNotice ? 'Saved!' : 'Save'}
          </button>
          <button
            type="button"
            onClick={() => onOpenShare(level)}
            className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Share2 className="w-4 h-4" />
            Share Link
          </button>
          <button
            type="button"
            onClick={() => onTestPlay(level)}
            disabled={!validation.valid}
            className="px-4 py-2 bg-red-600 hover:bg-red-500 disabled:opacity-45 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4 fill-current" />
            Test Level
          </button>
        </div>
      </div>

      {/* Main Editor Workspace: Tile Palette + Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-[270px_1fr] gap-4 items-start">
        {/* Palette Sidebar */}
        <aside className="bg-[#1A2030] border border-white/10 rounded-xl p-4 space-y-4">
          <div className="pb-3 border-b border-white/10">
            <div className="text-xs font-semibold text-white">{selectedMeta.label}</div>
            <div className="text-xs text-slate-400 mt-0.5">{selectedMeta.description}</div>
          </div>

          {categories.map((cat) => {
            const items = TILE_CATALOG.filter((t) => t.category === cat.id);
            return (
              <div key={cat.id} className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-400">{cat.title}</h3>
                <div className="grid grid-cols-2 gap-1.5">
                  {items.map((item) => {
                    const active = selectedTile === item.type;
                    return (
                      <button
                        key={item.type}
                        type="button"
                        onClick={() => setSelectedTile(item.type)}
                        className={`flex items-center gap-2 px-2.5 py-2 rounded-lg text-left text-xs font-medium border transition-colors ${
                          active
                            ? 'bg-red-600/20 border-red-500 text-white'
                            : 'bg-[#111521] border-white/5 text-slate-300 hover:border-white/20 hover:text-white'
                        }`}
                      >
                        <TileIcon tile={item.type} theme={level.theme} />
                        <span className="truncate">{item.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {!validation.valid && (
            <div className="p-3 bg-red-950/60 border border-red-500/40 rounded-lg text-xs text-red-200 space-y-1">
              {validation.warnings.map((w) => (
                <div key={w}>{w}</div>
              ))}
            </div>
          )}
        </aside>

        {/* Scrollable Grid Canvas */}
        <div className="bg-[#1A2030] border border-white/10 rounded-xl p-3 space-y-2.5 min-w-0">
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <span>
              Left-drag to paint · Right-drag to erase · Hover:{' '}
              <span className="font-mono text-slate-200">
                {hoverCell ? `${hoverCell.x}, ${hoverCell.y}` : '—'}
              </span>
            </span>
            <span className="font-mono tabular-nums">
              {level.width} × {level.height} · {Math.round(zoom * 100)}%
            </span>
          </div>

          <div
            ref={scrollWrapRef}
            className="overflow-x-auto overflow-y-hidden rounded-lg border border-white/10 bg-[#0B0E17]"
          >
            <canvas
              ref={canvasRef}
              onContextMenu={(e) => e.preventDefault()}
              onMouseDown={handleCanvasMouseDown}
              onMouseMove={handleCanvasMouseMove}
              onMouseUp={finishStroke}
              onMouseLeave={() => {
                setHoverCell(null);
                finishStroke();
              }}
              style={{
                width: `${level.width * TILE_SIZE * zoom}px`,
                height: `${level.height * TILE_SIZE * zoom}px`,
              }}
              className="pixel-canvas block cursor-crosshair select-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
