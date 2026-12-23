import React from 'react';
import {
  Camera,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';

interface PlaybackBarProps {
  t: number;
  tMin: number;
  tMax: number;
  unit: string;
  playing: boolean;
  speed: number;
  isFullscreen: boolean;
  theme: 'dark' | 'light';
  onTogglePlay: () => void;
  onChangeT: (nextT: number) => void;
  onChangeSpeed: (nextSpeed: number) => void;
  onReset: () => void;
  onExportPng: () => void;
  onToggleFullscreen: () => void;
}

const SPEEDS = [0.25, 0.5, 1, 2, 4];

export const PlaybackBar: React.FC<PlaybackBarProps> = ({
  t,
  tMin,
  tMax,
  unit,
  playing,
  speed,
  isFullscreen,
  theme,
  onTogglePlay,
  onChangeT,
  onChangeSpeed,
  onReset,
  onExportPng,
  onToggleFullscreen,
}) => {
  const isDark = theme === 'dark';

  return (
    <div
      className={`flex h-14 shrink-0 items-center gap-3 border-t px-4 ${
        isDark
          ? 'border-slate-800 bg-slate-950/90 text-slate-200'
          : 'border-slate-200 bg-white/95 text-slate-800'
      }`}
    >
      {/* Play / Pause */}
      <button
        onClick={onTogglePlay}
        title="Play / Pause (Space)"
        data-testid="play-pause-btn"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white shadow shadow-blue-500/30 transition hover:bg-blue-500"
      >
        {playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
      </button>

      {/* Time scrubber */}
      <div className="flex flex-1 items-center gap-3">
        <span className="w-20 shrink-0 font-mono text-xs font-medium">
          t = {t.toFixed(2)} {unit}
        </span>
        <input
          type="range"
          min={tMin}
          max={tMax}
          step={(tMax - tMin) / 400}
          value={t}
          onChange={(e) => onChangeT(Number(e.target.value))}
          className={`studio-slider flex-1 ${isDark ? 'bg-slate-800' : 'bg-slate-300'}`}
          aria-label="Time scrubber"
        />
        <span className={`hidden w-14 shrink-0 text-right font-mono text-[11px] sm:inline ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
          {tMax} {unit}
        </span>
      </div>

      {/* Speed Selector */}
      <select
        value={speed}
        onChange={(e) => onChangeSpeed(Number(e.target.value))}
        aria-label="Playback speed"
        className={`rounded-lg border px-2 py-1 font-mono text-xs outline-none ${
          isDark
            ? 'border-slate-700 bg-slate-900 text-slate-200'
            : 'border-slate-300 bg-slate-50 text-slate-800'
        }`}
      >
        {SPEEDS.map((s) => (
          <option key={s} value={s}>
            {s}×
          </option>
        ))}
      </select>

      {/* Action buttons */}
      <div className="flex items-center gap-1">
        <button
          onClick={onReset}
          title="Reset camera & time (R)"
          className={`rounded-lg p-2 transition ${
            isDark ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-200 text-slate-600'
          }`}
        >
          <RotateCcw className="h-4 w-4" />
        </button>
        <button
          onClick={onExportPng}
          title="Export PNG snapshot"
          className={`rounded-lg p-2 transition ${
            isDark ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-200 text-slate-600'
          }`}
        >
          <Camera className="h-4 w-4" />
        </button>
        <button
          onClick={onToggleFullscreen}
          title="Toggle fullscreen viewport"
          className={`rounded-lg p-2 transition ${
            isDark ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-200 text-slate-600'
          }`}
        >
          {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
};
