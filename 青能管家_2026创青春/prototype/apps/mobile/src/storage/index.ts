import AsyncStorage from '@react-native-async-storage/async-storage';

import { SCENARIOS } from '../data/scenarios';
import type { PrivacyKey, ReminderKey, ScenarioKey } from '../types';

const APP_STATE_KEY = 'qingneng.appState.v1';
const ONBOARDING_KEY = 'qingneng.onboardingSeen.v1';

export type PersistedState = {
  scenarioKey: ScenarioKey;
  completedTasks: Record<string, boolean>;
  checkedIn: boolean;
  reminderSettings: Record<ReminderKey, boolean>;
  privacySettings: Record<PrivacyKey, boolean>;
};

export function createDefaultAppState(): PersistedState {
  return {
    scenarioKey: 'normal',
    completedTasks: {},
    checkedIn: false,
    reminderSettings: { anomaly: true, challenge: true, standby: false },
    privacySettings: { personalized: true, reducedMotion: false },
  };
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

/** 对读到的 JSON 做宽松校验：字段缺失或类型不符时回退到默认值。 */
function sanitizeAppState(raw: unknown): PersistedState {
  const defaults = createDefaultAppState();
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }
  const source = raw as Record<string, unknown>;

  if (SCENARIOS.some((scenario) => scenario.key === source.scenarioKey)) {
    defaults.scenarioKey = source.scenarioKey as ScenarioKey;
  }

  if (source.completedTasks && typeof source.completedTasks === 'object') {
    const tasks: Record<string, boolean> = {};
    for (const [id, done] of Object.entries(source.completedTasks as Record<string, unknown>)) {
      if (typeof done === 'boolean') {
        tasks[id] = done;
      }
    }
    defaults.completedTasks = tasks;
  }

  defaults.checkedIn = asBoolean(source.checkedIn, defaults.checkedIn);

  if (source.reminderSettings && typeof source.reminderSettings === 'object') {
    const reminders = source.reminderSettings as Record<string, unknown>;
    defaults.reminderSettings = {
      anomaly: asBoolean(reminders.anomaly, defaults.reminderSettings.anomaly),
      challenge: asBoolean(reminders.challenge, defaults.reminderSettings.challenge),
      standby: asBoolean(reminders.standby, defaults.reminderSettings.standby),
    };
  }

  if (source.privacySettings && typeof source.privacySettings === 'object') {
    const privacy = source.privacySettings as Record<string, unknown>;
    defaults.privacySettings = {
      personalized: asBoolean(privacy.personalized, defaults.privacySettings.personalized),
      reducedMotion: asBoolean(privacy.reducedMotion, defaults.privacySettings.reducedMotion),
    };
  }

  return defaults;
}

export async function loadAppState(): Promise<PersistedState> {
  try {
    const raw = await AsyncStorage.getItem(APP_STATE_KEY);
    if (!raw) {
      return createDefaultAppState();
    }
    return sanitizeAppState(JSON.parse(raw));
  } catch {
    return createDefaultAppState();
  }
}

export async function saveAppState(state: PersistedState): Promise<void> {
  try {
    await AsyncStorage.setItem(APP_STATE_KEY, JSON.stringify(state));
  } catch {
    // 演示应用：存储失败时静默降级为内存态。
  }
}

export async function clearAppState(): Promise<void> {
  try {
    await AsyncStorage.removeItem(APP_STATE_KEY);
  } catch {
    // 同上，静默降级。
  }
}

export async function loadOnboardingSeen(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(ONBOARDING_KEY)) === 'true';
  } catch {
    return false;
  }
}

export async function saveOnboardingSeen(seen: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(ONBOARDING_KEY, seen ? 'true' : 'false');
  } catch {
    // 同上，静默降级。
  }
}
