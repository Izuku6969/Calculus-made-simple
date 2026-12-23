export interface VisualizerProps {
  t: number;
  params: Record<string, number>;
  toggles: Record<string, boolean>;
  options: Record<string, string>;
  textParams: Record<string, string>;
  theme: 'dark' | 'light';
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
}

export interface Palette {
  bg: string;
  panelBg: string;
  grid: string;
  gridMajor: string;
  axis: string;
  text: string;
  textMuted: string;
  border: string;
}

export function getPalette(theme: 'dark' | 'light'): Palette {
  if (theme === 'dark') {
    return {
      bg: '#090d16',
      panelBg: 'rgba(15, 23, 42, 0.72)',
      grid: 'rgba(148, 163, 184, 0.08)',
      gridMajor: 'rgba(148, 163, 184, 0.16)',
      axis: 'rgba(226, 232, 240, 0.45)',
      text: '#f1f5f9',
      textMuted: '#94a3b8',
      border: 'rgba(148, 163, 184, 0.18)',
    };
  }
  return {
    bg: '#f8fafc',
    panelBg: 'rgba(255, 255, 255, 0.85)',
    grid: 'rgba(15, 23, 42, 0.06)',
    gridMajor: 'rgba(15, 23, 42, 0.12)',
    axis: 'rgba(15, 23, 42, 0.45)',
    text: '#0f172a',
    textMuted: '#475569',
    border: 'rgba(15, 23, 42, 0.14)',
  };
}
