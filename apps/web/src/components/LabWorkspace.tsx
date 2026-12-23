import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getChallengesForModule,
  getDefaultParams,
  MODULE_MAP,
  MODULES,
  type ExplanationMode,
  type ModuleId,
} from '@calculus-studio/curriculum';
import {
  CoolingVisualizer,
  MotionVisualizer,
  PendulumVisualizer,
  PopulationVisualizer,
  SolubilityVisualizer,
  TankVisualizer,
} from '@calculus-studio/visualizers-2d';
import {
  MountainVisualizer,
  RevolutionVisualizer,
} from '@calculus-studio/visualizers-3d';
import { InspectorPanel } from './InspectorPanel';
import { PlaybackBar } from './PlaybackBar';
import { exportCanvasPng } from '../lib/exportPng';

interface LabWorkspaceProps {
  moduleId: ModuleId;
  theme: 'dark' | 'light';
  explanationMode: ExplanationMode;
  completedChallenges: string[];
  onSelectModule: (id: ModuleId) => void;
  onChangeExplanationMode: (m: ExplanationMode) => void;
  onCompleteChallenge: (id: string) => void;
}

export const LabWorkspace: React.FC<LabWorkspaceProps> = ({
  moduleId,
  theme,
  explanationMode,
  completedChallenges,
  onSelectModule,
  onChangeExplanationMode,
  onCompleteChallenge,
}) => {
  const mod = MODULE_MAP[moduleId];
  const challenges = useMemo(() => getChallengesForModule(moduleId), [moduleId]);

  const [params, setParams] = useState<Record<string, number>>(() => getDefaultParams(mod).params);
  const [toggles, setToggles] = useState<Record<string, boolean>>(() => getDefaultParams(mod).toggles);
  const [options, setOptions] = useState<Record<string, string>>(() => getDefaultParams(mod).options);
  const [textParams, setTextParams] = useState<Record<string, string>>(() => getDefaultParams(mod).textParams);
  const [t, setT] = useState<number>(mod.timeDomain.defaultT);
  const [playing, setPlaying] = useState<boolean>(mod.dimension === '2D');
  const [speed, setSpeed] = useState<number>(1);
  const [cameraResetKey, setCameraResetKey] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const activeCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Reset state cleanly when switching modules
  useEffect(() => {
    const defaults = getDefaultParams(mod);
    setParams(defaults.params);
    setToggles(defaults.toggles);
    setOptions(defaults.options);
    setTextParams(defaults.textParams);
    setT(mod.timeDomain.defaultT);
    setPlaying(mod.dimension === '2D');
  }, [mod]);

  // Smooth 60fps requestAnimationFrame playback loop
  useEffect(() => {
    if (!playing) return;
    let rafId = 0;
    let last = performance.now();
    const { min, max } = mod.timeDomain;
    const span = max - min;
    // Scale simulation speed naturally per module domain
    const rateMultiplier = mod.id === 'revolution' ? 0.25 : mod.id === 'mountain' ? 2.5 : 1.0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setT((prev) => {
        const next = prev + dt * speed * rateMultiplier;
        if (next > max) return min + ((next - max) % span);
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing, speed, mod]);

  const handleReset = useCallback(() => {
    setT(mod.timeDomain.defaultT);
    setCameraResetKey((k) => k + 1);
  }, [mod]);

  // Keyboard shortcuts: Space (play/pause), R (reset), Arrows (scrub)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleReset();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        const step = (mod.timeDomain.max - mod.timeDomain.min) * (e.shiftKey ? 0.005 : 0.03);
        setT((prev) => Math.min(mod.timeDomain.max, prev + step));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const step = (mod.timeDomain.max - mod.timeDomain.min) * (e.shiftKey ? 0.005 : 0.03);
        setT((prev) => Math.max(mod.timeDomain.min, prev - step));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleReset, mod]);

  const handleExportPng = () => {
    exportCanvasPng(activeCanvasRef.current, `calculus-studio-${mod.id}.png`);
  };

  const renderViewport = () => {
    const commonProps = {
      t,
      params,
      toggles,
      options,
      textParams,
      theme,
      cameraResetKey,
      onCanvasReady: (c: HTMLCanvasElement | null) => {
        activeCanvasRef.current = c;
      },
    };
    switch (mod.id) {
      case 'motion':
        return <MotionVisualizer {...commonProps} />;
      case 'cooling':
        return <CoolingVisualizer {...commonProps} />;
      case 'solubility':
        return <SolubilityVisualizer {...commonProps} />;
      case 'tank':
        return <TankVisualizer {...commonProps} />;
      case 'pendulum':
        return <PendulumVisualizer {...commonProps} />;
      case 'population':
        return <PopulationVisualizer {...commonProps} />;
      case 'revolution':
        return <RevolutionVisualizer {...commonProps} />;
      case 'mountain':
        return <MountainVisualizer {...commonProps} />;
    }
  };

  const isDark = theme === 'dark';

  return (
    <div className="flex h-full min-h-0 flex-col lg:flex-row">
      {/* Left / Center Stage */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Compact Quick-Switch Module Strip */}
        {!isFullscreen && (
          <div
            className={`studio-scroll flex shrink-0 items-center gap-1.5 overflow-x-auto border-b px-3 py-2 ${
              isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'
            }`}
          >
            {MODULES.map((m) => {
              const active = m.id === moduleId;
              return (
                <button
                  key={m.id}
                  onClick={() => onSelectModule(m.id)}
                  data-testid={`strip-mod-${m.id}`}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? 'text-white shadow-sm'
                      : isDark
                      ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                      : 'text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                  }`}
                  style={active ? { backgroundColor: m.accentColor } : undefined}
                >
                  <span className="font-mono text-[10px] opacity-80">0{m.number}</span>
                  <span>{m.shortTitle}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Active Canvas / WebGL Viewport */}
        <div className="relative min-h-[300px] flex-1 overflow-hidden">{renderViewport()}</div>

        {/* Bottom Playback Controls */}
        <PlaybackBar
          t={t}
          tMin={mod.timeDomain.min}
          tMax={mod.timeDomain.max}
          unit={mod.timeDomain.unit}
          playing={playing}
          speed={speed}
          isFullscreen={isFullscreen}
          theme={theme}
          onTogglePlay={() => setPlaying((p) => !p)}
          onChangeT={(val) => {
            setPlaying(false);
            setT(val);
          }}
          onChangeSpeed={setSpeed}
          onReset={handleReset}
          onExportPng={handleExportPng}
          onToggleFullscreen={() => setIsFullscreen((f) => !f)}
        />
      </div>

      {/* Right Inspector Panel */}
      {!isFullscreen && (
        <div className="h-[44vh] w-full shrink-0 lg:h-full lg:w-96">
          <InspectorPanel
            module={mod}
            params={params}
            toggles={toggles}
            options={options}
            textParams={textParams}
            t={t}
            explanationMode={explanationMode}
            challenges={challenges}
            completedChallenges={completedChallenges}
            theme={theme}
            onChangeParam={(k, v) => setParams((prev) => ({ ...prev, [k]: v }))}
            onChangeToggle={(k, v) => setToggles((prev) => ({ ...prev, [k]: v }))}
            onChangeOption={(k, v) => setOptions((prev) => ({ ...prev, [k]: v }))}
            onChangeTextParam={(k, v) => setTextParams((prev) => ({ ...prev, [k]: v }))}
            onChangeExplanationMode={onChangeExplanationMode}
            onCompleteChallenge={onCompleteChallenge}
          />
        </div>
      )}
    </div>
  );
};
