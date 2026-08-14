import { Modal, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { COLORS } from '../theme';
import type { DialogState } from '../types';
import { ActionButton } from './ActionButton';
import { PressableScale } from './PressableScale';

export function InfoModal({
  dialog,
  onClose,
}: {
  dialog: DialogState;
  onClose: () => void;
}) {
  return (
    <Modal
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
      transparent
      visible={Boolean(dialog)}
    >
      <View accessibilityViewIsModal style={styles.modalRoot}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="关闭说明"
          onPress={onClose}
          pressedOpacity={1}
          scaleTo={1}
          style={styles.modalBackdrop}
        />
        <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.dialogSafeArea}>
          <View style={styles.dialog}>
            <View style={styles.dialogIcon}>
              <Text style={styles.dialogIconText}>i</Text>
            </View>
            <Text accessibilityRole="header" style={styles.dialogTitle}>
              {dialog?.title}
            </Text>
            <Text style={styles.dialogBody}>{dialog?.body}</Text>
            {dialog?.bullets?.length ? (
              <View style={styles.bulletList}>
                {dialog.bullets.map((bullet) => (
                  <View key={bullet} style={styles.bulletRow}>
                    <View style={styles.bulletDot} />
                    <Text style={styles.bulletText}>{bullet}</Text>
                  </View>
                ))}
              </View>
            ) : null}
            <ActionButton label="我知道了" onPress={onClose} />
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
  dialogSafeArea: {
    margin: 20,
  },
  dialog: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    padding: 22,
    borderRadius: 24,
    backgroundColor: COLORS.surface,
  },
  dialogIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogIconText: {
    color: COLORS.green,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '900',
  },
  dialogTitle: {
    marginTop: 15,
    color: COLORS.ink,
    fontSize: 21,
    lineHeight: 28,
    fontWeight: '900',
  },
  dialogBody: {
    marginTop: 9,
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 21,
  },
  bulletList: {
    marginTop: 15,
    marginBottom: 17,
    gap: 10,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  bulletDot: {
    width: 6,
    height: 6,
    marginTop: 7,
    borderRadius: 3,
    backgroundColor: COLORS.green,
  },
  bulletText: {
    flex: 1,
    color: COLORS.ink,
    fontSize: 12,
    lineHeight: 20,
  },
});
