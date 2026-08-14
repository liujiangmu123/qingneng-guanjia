import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from './components/AppHeader';
import { BottomNav } from './components/BottomNav';
import { InfoModal } from './components/InfoModal';
import { LaunchScreen } from './components/LaunchScreen';
import { PrototypeBanner } from './components/PrototypeBanner';
import { ScenarioModal } from './components/ScenarioModal';
import { Toast, type ToastData } from './components/Toast';
import { getScenario, withTrendTailFactor } from './data/scenarios';
import { challengeDays, CHECK_IN_POINTS, TASKS } from './data/tasks';
import { AlertsScreen } from './screens/AlertsScreen';
import { HomeScreen } from './screens/HomeScreen';
import { InsightsScreen } from './screens/InsightsScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { TasksScreen } from './screens/TasksScreen';
import {
  createDefaultAppState,
  loadAppState,
  saveAppState,
} from './storage';
import { COLORS } from './theme';
import { MotionContext } from './theme/motion';
import type {
  DialogState,
  PrivacyKey,
  ReminderKey,
  ScenarioKey,
  TabKey,
} from './types';

export function AppShell({ onReplayOnboarding }: { onReplayOnboarding: () => void }) {
  const insets = useSafeAreaInsets();
  const defaults = useMemo(createDefaultAppState, []);

  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [scenarioKey, setScenarioKey] = useState<ScenarioKey>(defaults.scenarioKey);
  const [completedTasks, setCompletedTasks] = useState<Record<string, boolean>>(
    defaults.completedTasks,
  );
  const [checkedIn, setCheckedIn] = useState(defaults.checkedIn);
  const [reminderSettings, setReminderSettings] = useState<Record<ReminderKey, boolean>>(
    defaults.reminderSettings,
  );
  const [privacySettings, setPrivacySettings] = useState<Record<PrivacyKey, boolean>>(
    defaults.privacySettings,
  );

  const [scenarioModalVisible, setScenarioModalVisible] = useState(false);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [trendTailFactors, setTrendTailFactors] = useState<Partial<Record<ScenarioKey, number>>>(
    {},
  );
  const [toast, setToast] = useState<ToastData>(null);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 启动时从本机存储恢复演示进度。
  useEffect(() => {
    let mounted = true;
    loadAppState().then((state) => {
      if (!mounted) {
        return;
      }
      setScenarioKey(state.scenarioKey);
      setCompletedTasks(state.completedTasks);
      setCheckedIn(state.checkedIn);
      setReminderSettings(state.reminderSettings);
      setPrivacySettings(state.privacySettings);
      setHydrated(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // 任一持久化字段变化后写回本机存储。
  useEffect(() => {
    if (!hydrated) {
      return;
    }
    void saveAppState({
      scenarioKey,
      completedTasks,
      checkedIn,
      reminderSettings,
      privacySettings,
    });
  }, [hydrated, scenarioKey, completedTasks, checkedIn, reminderSettings, privacySettings]);

  useEffect(
    () => () => {
      if (refreshTimer.current) {
        clearTimeout(refreshTimer.current);
      }
    },
    [],
  );

  const scenario = useMemo(
    () => withTrendTailFactor(getScenario(scenarioKey), trendTailFactors[scenarioKey]),
    [scenarioKey, trendTailFactors],
  );

  const taskBonus = TASKS.reduce(
    (sum, task) => sum + (completedTasks[task.id] ? task.points : 0),
    0,
  );
  const totalPoints = scenario.points + taskBonus + (checkedIn ? CHECK_IN_POINTS : 0);

  const showToast = (message: string) => {
    setToast({ id: Date.now(), message });
  };

  const handleScenarioSelect = (key: ScenarioKey) => {
    if (key !== scenarioKey) {
      setScenarioKey(key);
      showToast(`已切换到「${getScenario(key).name}」仿真场景`);
    }
    setScenarioModalVisible(false);
  };

  const handleRefresh = () => {
    setRefreshing(true);
    refreshTimer.current = setTimeout(() => {
      // 轻扰动当日曲线尾点（±8% 左右），保持“确定性仿真 + 演示扰动”的口径。
      const factor = 0.92 + Math.random() * 0.16;
      setTrendTailFactors((current) => ({ ...current, [scenarioKey]: factor }));
      setRefreshing(false);
      showToast('仿真数据已刷新 · 未连接真实电表');
    }, 900);
  };

  const handleReset = () => {
    const reset = createDefaultAppState();
    setScenarioKey(reset.scenarioKey);
    setCompletedTasks(reset.completedTasks);
    setCheckedIn(reset.checkedIn);
    setReminderSettings(reset.reminderSettings);
    setPrivacySettings(reset.privacySettings);
    setTrendTailFactors({});
    setDialog({
      title: '已重置演示数据',
      body: '场景、任务、打卡、提醒与隐私开关已恢复默认，本机保存的演示进度同步清除。首次引导的浏览记录保留。',
      bullets: ['没有真实账户或云端数据受到影响'],
    });
  };

  const handleRestoreReminderDefaults = () => {
    setReminderSettings(createDefaultAppState().reminderSettings);
    showToast('已恢复默认提醒设置');
  };

  if (!hydrated) {
    return <LaunchScreen />;
  }

  let screen: ReactNode;
  if (activeTab === 'insights') {
    screen = (
      <InsightsScreen
        onOpenDialog={setDialog}
        personalized={privacySettings.personalized}
        scenario={scenario}
      />
    );
  } else if (activeTab === 'tasks') {
    screen = (
      <TasksScreen
        checkedIn={checkedIn}
        completedTasks={completedTasks}
        onCheckIn={() => {
          setCheckedIn(true);
          showToast(`今日打卡成功 +${CHECK_IN_POINTS} 分`);
        }}
        onOpenDialog={setDialog}
        onToggleTask={(id) =>
          setCompletedTasks((current) => ({ ...current, [id]: !current[id] }))
        }
        totalPoints={totalPoints}
      />
    );
  } else if (activeTab === 'alerts') {
    screen = (
      <AlertsScreen
        onOpenDialog={setDialog}
        onRestoreDefaults={handleRestoreReminderDefaults}
        onToggleSetting={(key, value) =>
          setReminderSettings((current) => ({ ...current, [key]: value }))
        }
        reminderSettings={reminderSettings}
        scenario={scenario}
      />
    );
  } else if (activeTab === 'profile') {
    screen = (
      <ProfileScreen
        onOpenDialog={setDialog}
        onOpenScenario={() => setScenarioModalVisible(true)}
        onReplayOnboarding={onReplayOnboarding}
        onReset={handleReset}
        onTogglePrivacy={(key, value) =>
          setPrivacySettings((current) => ({ ...current, [key]: value }))
        }
        privacySettings={privacySettings}
      />
    );
  } else {
    screen = (
      <HomeScreen
        challengeDaysCount={challengeDays(checkedIn)}
        onNavigate={setActiveTab}
        onOpenDialog={setDialog}
        scenario={scenario}
        totalPoints={totalPoints}
      />
    );
  }

  const overlayOpen = scenarioModalVisible || dialog !== null;

  return (
    <MotionContext.Provider value={privacySettings.reducedMotion}>
      <View style={styles.root}>
        {/* 深色遮罩弹层打开时切换到浅色图标，保证状态栏可读。 */}
        <StatusBar animated style={overlayOpen ? 'light' : 'dark'} />
        <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
          <View style={styles.headerFrame}>
            <AppHeader
              onOpenScenario={() => setScenarioModalVisible(true)}
              scenario={scenario}
            />
            <PrototypeBanner />
          </View>
          <ScrollView
            key={activeTab}
            contentContainerStyle={styles.screenContent}
            contentInsetAdjustmentBehavior="never"
            keyboardShouldPersistTaps="handled"
            refreshControl={
              <RefreshControl
                colors={[COLORS.green]}
                onRefresh={handleRefresh}
                progressBackgroundColor={COLORS.surface}
                refreshing={refreshing}
                tintColor={COLORS.green}
              />
            }
            showsVerticalScrollIndicator={false}
            style={styles.scrollView}
          >
            {screen}
          </ScrollView>
          <BottomNav activeTab={activeTab} onChange={setActiveTab} />
        </SafeAreaView>
        <ScenarioModal
          onClose={() => setScenarioModalVisible(false)}
          onSelect={handleScenarioSelect}
          selectedKey={scenarioKey}
          visible={scenarioModalVisible}
        />
        <InfoModal dialog={dialog} onClose={() => setDialog(null)} />
        <Toast
          bottomOffset={Math.max(8, insets.bottom) + 84}
          onDismiss={() => setToast(null)}
          toast={toast}
        />
      </View>
    </MotionContext.Provider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.canvas,
  },
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.canvas,
  },
  headerFrame: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  scrollView: {
    flex: 1,
  },
  screenContent: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 36,
  },
});
