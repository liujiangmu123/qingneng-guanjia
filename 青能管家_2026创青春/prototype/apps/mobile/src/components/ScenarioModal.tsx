import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SCENARIOS } from '../data/scenarios';
import { COLORS, sharedStyles, toneColors } from '../theme';
import type { ScenarioKey } from '../types';
import { PressableScale } from './PressableScale';
import { Tag } from './Tag';

export function ScenarioModal({
  visible,
  selectedKey,
  onSelect,
  onClose,
}: {
  visible: boolean;
  selectedKey: ScenarioKey;
  onSelect: (key: ScenarioKey) => void;
  onClose: () => void;
}) {
  return (
    <Modal
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
      transparent
      visible={visible}
    >
      <View accessibilityViewIsModal style={styles.modalRoot}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="关闭场景选择"
          onPress={onClose}
          pressedOpacity={1}
          scaleTo={1}
          style={styles.modalBackdrop}
        />
        <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.sheetSafeArea}>
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <View>
                <Text style={sharedStyles.eyebrow}>演示控制台</Text>
                <Text style={styles.sheetTitle}>切换仿真场景</Text>
              </View>
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel="关闭"
                hitSlop={8}
                onPress={onClose}
                style={styles.closeButton}
              >
                <Text style={styles.closeButtonText}>×</Text>
              </PressableScale>
            </View>
            <Text style={styles.sheetDescription}>
              所有数值与结论均为本地预设，用于展示不同用电状态下的产品体验。
            </Text>
            <ScrollView
              contentContainerStyle={styles.scenarioList}
              showsVerticalScrollIndicator={false}
            >
              {SCENARIOS.map((scenario) => {
                const selected = scenario.key === selectedKey;
                const colors = toneColors(scenario.tone);
                return (
                  <PressableScale
                    key={scenario.key}
                    accessibilityRole="radio"
                    accessibilityLabel={`${scenario.name}：${scenario.tagline}`}
                    accessibilityState={{ checked: selected }}
                    onPress={() => onSelect(scenario.key)}
                    style={[styles.scenarioOption, selected && styles.scenarioOptionSelected]}
                  >
                    <View style={[styles.scenarioOptionIcon, { backgroundColor: colors.background }]}>
                      <Text style={[styles.scenarioOptionIconText, { color: colors.foreground }]}>
                        {scenario.grade}
                      </Text>
                    </View>
                    <View style={sharedStyles.flexOne}>
                      <View style={styles.scenarioOptionTitleRow}>
                        <Text style={styles.scenarioOptionTitle}>{scenario.name}</Text>
                        {selected ? <Tag label="当前" tone="positive" /> : null}
                      </View>
                      <Text style={styles.scenarioOptionBody}>{scenario.tagline}</Text>
                    </View>
                    <View style={[styles.radioOuter, selected && styles.radioOuterSelected]}>
                      {selected ? <View style={styles.radioInner} /> : null}
                    </View>
                  </PressableScale>
                );
              })}
            </ScrollView>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(12, 31, 25, 0.55)',
  },
  sheetSafeArea: {
    maxHeight: '88%',
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  sheet: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 10,
  },
  sheetHandle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    backgroundColor: '#D5DFDA',
  },
  sheetHeader: {
    marginTop: 17,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    marginTop: 4,
    color: COLORS.ink,
    fontSize: 23,
    lineHeight: 30,
    fontWeight: '900',
  },
  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#EFF3F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    color: COLORS.ink,
    fontSize: 25,
    lineHeight: 27,
    fontWeight: '400',
  },
  sheetDescription: {
    marginTop: 9,
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 19,
  },
  scenarioList: {
    paddingTop: 16,
    paddingBottom: 8,
    gap: 9,
  },
  scenarioOption: {
    padding: 14,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: COLORS.line,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  scenarioOptionSelected: {
    borderColor: COLORS.green,
    backgroundColor: '#F4F9F6',
  },
  scenarioOptionIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scenarioOptionIconText: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '900',
  },
  scenarioOptionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  scenarioOptionTitle: {
    color: COLORS.ink,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '900',
  },
  scenarioOptionBody: {
    marginTop: 3,
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 15,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#BECBC4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterSelected: {
    borderColor: COLORS.green,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.green,
  },
});
