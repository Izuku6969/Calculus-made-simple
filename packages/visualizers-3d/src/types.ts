export interface Visualizer3DProps {
  t: number;
  params: Record<string, number>;
  toggles: Record<string, boolean>;
  options: Record<string, string>;
  textParams: Record<string, string>;
  theme: 'dark' | 'light';
  cameraResetKey?: number;
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
}
