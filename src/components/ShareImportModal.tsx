import { Check, Copy, Download, Upload, X } from 'lucide-react';
import { ChangeEvent, useEffect, useMemo, useState } from 'react';
import { LevelData } from '../types/level';
import {
  decodeLevelFromInput,
  encodeLevelToShareString,
  getShareUrlForLevel,
} from '../utils/levelCodec';

interface ShareImportModalProps {
  isOpen: boolean;
  initialTab?: 'share' | 'import';
  level: LevelData;
  onClose: () => void;
  onImportLevel: (level: LevelData, action: 'play' | 'edit') => void;
}

export function ShareImportModal({
  isOpen,
  initialTab = 'share',
  level,
  onClose,
  onImportLevel,
}: ShareImportModalProps) {
  const [tab, setTab] = useState<'share' | 'import'>(initialTab);
  const [copiedField, setCopiedField] = useState<'url' | 'code' | null>(null);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      setImportError(null);
    }
  }, [isOpen, initialTab]);

  const shareCode = useMemo(() => encodeLevelToShareString(level), [level]);
  const shareUrl = useMemo(() => getShareUrlForLevel(level), [level]);

  if (!isOpen) return null;

  const copyText = async (text: string, field: 'url' | 'code') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Fallback selection handled silently if clipboard blocked
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(level, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${level.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'spaghettio-level'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSubmit = (action: 'play' | 'edit') => {
    setImportError(null);
    if (!importText.trim()) {
      setImportError('Paste a share link, SPAG1 code, or level JSON first.');
      return;
    }
    try {
      const decoded = decodeLevelFromInput(importText);
      onImportLevel(decoded, action);
      setImportText('');
      onClose();
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Could not parse level data.');
    }
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      setImportText(text);
      setImportError(null);
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Share or import custom level"
    >
      <div className="w-full max-w-xl bg-[#1A2030] border border-white/10 rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-1 p-1 bg-[#111521] rounded-lg">
            <button
              type="button"
              onClick={() => setTab('share')}
              className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                tab === 'share'
                  ? 'bg-red-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Share Level
            </button>
            <button
              type="button"
              onClick={() => setTab('import')}
              className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                tab === 'import'
                  ? 'bg-red-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Import Level
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {tab === 'share' ? (
          <div className="p-6 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-white">{level.name}</h2>
              <p className="text-xs text-slate-400 mt-1">
                By {level.author} · {level.width}×{level.height} tiles · Static URL works on GitHub Pages
              </p>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-300">
                Direct Playable URL
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  onFocus={(e) => e.target.select()}
                  className="flex-1 bg-[#111521] border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="button"
                  onClick={() => copyText(shareUrl, 'url')}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  {copiedField === 'url' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copiedField === 'url' ? 'Copied' : 'Copy Link'}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-300">
                Compact Share Code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={shareCode}
                  onFocus={(e) => e.target.select()}
                  className="flex-1 bg-[#111521] border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-slate-300 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="button"
                  onClick={() => copyText(shareCode, 'code')}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white font-medium text-xs rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  {copiedField === 'code' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copiedField === 'code' ? 'Copied' : 'Copy Code'}
                </button>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between border-t border-white/10">
              <span className="text-xs text-slate-400">Export backup file</span>
              <button
                type="button"
                onClick={handleDownloadJson}
                className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-xs font-medium rounded-lg flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4" />
                Download JSON
              </button>
            </div>
          </div>
        ) : (
          <div className="p-6 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-white">Load a Custom Level</h2>
              <p className="text-xs text-slate-400 mt-1">
                Paste a shared GitHub Pages link, a SPAG1 share code, or upload a level JSON file.
              </p>
            </div>

            <textarea
              rows={5}
              value={importText}
              onChange={(e) => {
                setImportText(e.target.value);
                setImportError(null);
              }}
              placeholder="Paste https://.../#l=SPAG1:... or SPAG1:... or JSON here"
              className="w-full bg-[#111521] border border-white/10 rounded-lg p-3 text-xs font-mono text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
            />

            {importError && (
              <p className="text-xs text-red-400 font-medium">{importError}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <label className="cursor-pointer px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-xs font-medium rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0">
                <Upload className="w-4 h-4" />
                Load JSON File
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleImportSubmit('edit')}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Open in Editor
                </button>
                <button
                  type="button"
                  onClick={() => handleImportSubmit('play')}
                  className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Play Level
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
