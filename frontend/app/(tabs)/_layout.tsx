import React from 'react';
import { Tabs } from 'expo-router';
import { View, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SHADOW } from '../../src/lib/theme';

function FloatingTabBar({ state, navigation }: any) {
  const router = useRouter();

  const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
    index: 'home',
    foods: 'leaf',
    plan: 'calendar',
    profile: 'person',
  };

  // 4 tabs + 1 center FAB
  const visibleRoutes = state.routes.filter((r: any) => icons[r.name]);
  const left = visibleRoutes.slice(0, 2);
  const right = visibleRoutes.slice(2);

  const renderTab = (route: any, isFocused: boolean) => {
    const icon = icons[route.name];
    return (
      <TouchableOpacity
        key={route.key}
        testID={`tab-${route.name}`}
        style={styles.tabBtn}
        onPress={() => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!isFocused && !event.defaultPrevented) navigation.navigate(route.name);
        }}
        activeOpacity={0.7}
      >
        <Ionicons
          name={icon}
          size={22}
          color={isFocused ? COLORS.white : COLORS.sage}
        />
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.wrap} pointerEvents="box-none">
      <View style={styles.pill}>
        {left.map((r: any) => renderTab(r, state.index === state.routes.findIndex((x: any) => x.key === r.key)))}
        <View style={styles.fabSpacer} />
        {right.map((r: any) => renderTab(r, state.index === state.routes.findIndex((x: any) => x.key === r.key)))}
      </View>

      <TouchableOpacity
        testID="fab-log-meal"
        onPress={() => router.push('/log-meal')}
        activeOpacity={0.85}
        style={styles.fab}
      >
        <Ionicons name="add" size={28} color={COLORS.white} />
      </TouchableOpacity>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <FloatingTabBar {...props} />}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="foods" options={{ title: 'Foods' }} />
      <Tabs.Screen name="plan" options={{ title: 'Plan' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute', left: 0, right: 0,
    bottom: Platform.OS === 'ios' ? 24 : 16,
    alignItems: 'center',
  },
  pill: {
    flexDirection: 'row',
    backgroundColor: COLORS.charcoal,
    borderRadius: 999,
    height: 64,
    paddingHorizontal: 8,
    alignItems: 'center',
    marginHorizontal: 8,
    width: 320,
    maxWidth: '94%',
    justifyContent: 'space-between',
    ...SHADOW.soft,
  },
  tabBtn: {
    width: 48, height: 48, borderRadius: 24,
    alignItems: 'center', justifyContent: 'center',
  },
  fabSpacer: { width: 72 },
  fab: {
    position: 'absolute',
    top: -28,
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: COLORS.red,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 4, borderColor: COLORS.offWhite,
    ...SHADOW.red,
  },
});
