import { StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { APP_NAME, SIMULATION_NOTICE } from '../data/about';
import { COLORS } from '../theme';

/** 读取本机存储时的过渡页（通常一闪而过）。 */
export function LaunchScreen() {
  return (
    <View style={styles.root}>
      <StatusBar animated style="dark" />
      <View style={styles.brandMark}>
        <Text style={styles.brandMarkText}>青</Text>
        <View style={styles.brandSeed} />
      </View>
      <Text style={styles.name}>{APP_NAME}</Text>
      <Text style={styles.caption}>正在载入演示数据…</Text>
      <Text style={styles.notice}>{SIMULATION_NOTICE}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.canvas,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  brandMark: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: COLORS.green,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  brandMarkText: {
    color: COLORS.white,
    fontSize: 28,
    lineHeight: 36,
    fontWeight: '900',
  },
  brandSeed: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 12,
    right: 6,
    top: 6,
    backgroundColor: COLORS.lime,
    borderWidth: 2,
    borderColor: COLORS.green,
  },
  name: {
    marginTop: 16,
    color: COLORS.ink,
    fontSize: 20,
    lineHeight: 27,
    fontWeight: '900',
  },
  caption: {
    marginTop: 6,
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
  },
  notice: {
    position: 'absolute',
    bottom: 42,
    color: COLORS.subtle,
    fontSize: 10,
    lineHeight: 15,
  },
});
