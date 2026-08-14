import { StyleSheet, Text, View } from 'react-native';

import { COLORS, sharedStyles } from '../theme';

export function PageIntro({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <View style={styles.pageIntro}>
      <Text style={sharedStyles.eyebrow}>{eyebrow}</Text>
      <Text accessibilityRole="header" style={styles.pageTitle}>
        {title}
      </Text>
      <Text style={styles.pageDescription}>{description}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pageIntro: {
    marginBottom: 22,
  },
  pageTitle: {
    marginTop: 5,
    color: COLORS.ink,
    fontSize: 28,
    lineHeight: 36,
    fontWeight: '900',
    letterSpacing: -0.6,
  },
  pageDescription: {
    marginTop: 7,
    color: COLORS.muted,
    fontSize: 14,
    lineHeight: 22,
  },
});
