export type ModuleId =
  | 'motion'
  | 'cooling'
  | 'solubility'
  | 'tank'
  | 'pendulum'
  | 'population'
  | 'revolution'
  | 'mountain';

export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced';
export type ModuleDimension = '2D' | '3D';
export type TopicCategory = 'Derivatives' | 'Integrals' | 'Diff Eq' | 'Multivariable';
export type ExplanationMode = 'kid' | 'exam';

export interface ParameterDef {
  key: string;
  label: string;
  symbolLatex: string;
  unit?: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  description: string;
}

export interface ToggleDef {
  key: string;
  label: string;
  defaultValue: boolean;
  description: string;
}

export interface OptionDef {
  key: string;
  label: string;
  choices: { value: string; label: string }[];
  defaultValue: string;
}

export interface TextParamDef {
  key: string;
  label: string;
  placeholder: string;
  defaultValue: string;
  presets: { label: string; value: string }[];
}

export interface ExplanationContent {
  headline: string;
  summary: string;
  analogies: string[];
  keyTakeaways: string[];
}

export interface ModuleDefinition {
  id: ModuleId;
  number: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  category: TopicCategory;
  difficulty: Difficulty;
  dimension: ModuleDimension;
  accentColor: string;
  equationLatex: string;
  secondaryLatex: string;
  timeDomain: { min: number; max: number; defaultT: number; unit: string };
  parameters: ParameterDef[];
  toggles: ToggleDef[];
  options?: OptionDef[];
  textParams?: TextParamDef[];
  kidMode: ExplanationContent;
  examMode: ExplanationContent;
  estimatedMinutes: number;
}

export interface ChallengeState {
  params: Record<string, number>;
  toggles: Record<string, boolean>;
  options: Record<string, string>;
  textParams: Record<string, string>;
  t: number;
}

export interface ChallengeValidationResult {
  passed: boolean;
  currentValueLabel: string;
  targetLabel: string;
  progress: number; // 0..1
  feedback: string;
}

export interface ChallengeDefinition {
  id: string;
  moduleId: ModuleId;
  title: string;
  badgeName: string;
  prompt: string;
  hint: string;
  difficulty: Difficulty;
  validate: (state: ChallengeState) => ChallengeValidationResult;
}
