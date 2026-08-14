export type TabKey = 'home' | 'insights' | 'tasks' | 'alerts' | 'profile';
export type PeriodKey = 'week' | 'month';
export type ScenarioKey = 'normal' | 'evening-high' | 'late-night' | 'improving' | 'challenge';
export type Tone = 'positive' | 'warning' | 'calm' | 'neutral';
export type ReminderKey = 'anomaly' | 'challenge' | 'standby';
export type PrivacyKey = 'personalized' | 'reducedMotion';

export type TrendPoint = {
  label: string;
  value: number;
};

export type EnergyCategory = {
  name: string;
  value: number;
  share: number;
  color: string;
  hint: string;
};

export type Scenario = {
  key: ScenarioKey;
  name: string;
  shortName: string;
  tagline: string;
  today: number;
  baseline: number;
  delta: number;
  status: string;
  tone: Tone;
  grade: string;
  gradeCaption: string;
  points: number;
  carbon: number;
  trend: TrendPoint[];
  weekTrend: TrendPoint[];
  monthTrend: TrendPoint[];
  categories: EnergyCategory[];
  conclusion: string;
  reason: string;
  suggestion: string;
  alertTime: string;
  alertTitle: string;
  alertBody: string;
};

export type DialogState = {
  title: string;
  body: string;
  bullets?: string[];
} | null;
