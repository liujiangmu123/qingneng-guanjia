import { StyleSheet, Text, View } from 'react-native';

import { COLORS } from '../theme';
import { ActionButton } from './ActionButton';
import { Card } from './Card';

/** 统一的空状态卡片：说明为什么为空 + 给出下一步。 */
export function EmptyState({
  glyph,
  title,
  body,
  actionLabel,
  onAction,
}: {
  glyph: string;
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <Card style={styles.emptyCard}>
      <View style={styles.emptyGlyphWrap}>
        <Text style={styles.emptyGlyph}>{glyph}</Text>
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
      {actionLabel && onAction ? (
        <View style={styles.emptyAction}>
          <ActionButton label={actionLabel} variant="outline" onPress={onAction} />
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  emptyGlyphWrap: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: COLORS.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyGlyph: {
    color: COLORS.green,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '900',
  },
  emptyTitle: {
    marginTop: 14,
    color: COLORS.ink,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '900',
  },
  emptyBody: {
    marginTop: 6,
    maxWidth: 300,
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
  },
  emptyAction: {
    marginTop: 16,
  },
});
