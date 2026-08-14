import { useEffect, useState } from 'react';

import { LaunchScreen } from './components/LaunchScreen';
import { AppShell } from './AppShell';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { loadOnboardingSeen, saveOnboardingSeen } from './storage';

/**
 * 根组件：读取“是否看过首次引导”，
 * 未看过 → 引导页；看过 → 主界面（可从“我的”页重看）。
 */
export function AppRoot() {
  const [onboardingSeen, setOnboardingSeen] = useState<boolean | null>(null);

  useEffect(() => {
    let mounted = true;
    loadOnboardingSeen().then((seen) => {
      if (mounted) {
        setOnboardingSeen(seen);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const handleFinishOnboarding = () => {
    setOnboardingSeen(true);
    void saveOnboardingSeen(true);
  };

  if (onboardingSeen === null) {
    return <LaunchScreen />;
  }

  if (!onboardingSeen) {
    return <OnboardingScreen onFinish={handleFinishOnboarding} />;
  }

  return <AppShell onReplayOnboarding={() => setOnboardingSeen(false)} />;
}
