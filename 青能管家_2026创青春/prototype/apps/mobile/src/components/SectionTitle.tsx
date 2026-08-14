import { StyleSheet, Text, View } from 'react-native';

import { COLORS, sharedStyles } from '../theme';
import { PressableScale } from './PressableScale';

export function SectionTitle({
  eyebrow,
  title,
  actionLabel,
  onAction,
}: {
  eyebrow?: string;
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionHeading}>
      <View style={styles.sectionHeadingCopy}>
        {eyebrow ? <Text style={sharedStyles.eyebrow}>{eyebrow}</Text> : null}
        <Text accessibilityRole="header" style={styles.sectionTitle}>
          {title}
        </Text>
      </View>
      {actionLabel && onAction ? (
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          hitSlop={8}
          onPress={onAction}
          pressedOpacity={0.55}
          scaleTo={0.98}
        >
          <Text style={styles.sectionAction}>{actionLabel}  ›</Text>
        </PressableScale>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHeading: {
    marginTop: 28,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  sectionHeadingCopy: {
    flex: 1,
  },
  sectionTitle: {
    marginTop: 3,
    color: COLORS.ink,
    fontSize: 19,
    lineHeight: 26,
    fontWeight: '900',
    letterSpacing: -0.2,
  },
  sectionAction: {
    paddingVertical: 3,
    color: COLORS.green,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '800',
  },
});
