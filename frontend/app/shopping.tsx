import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, ShoppingItem } from '../src/lib/api';
import { COLORS, RADII, FONT, SPACING, SHADOW } from '../src/lib/theme';

export default function ShoppingScreen() {
  const router = useRouter();
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get<ShoppingItem[]>('/shopping-list');
      setItems(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const toggle = (id: string) => setChecked(p => ({ ...p, [id]: !p[id] }));
  const completedCount = Object.values(checked).filter(Boolean).length;

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} testID="shopping-back-btn">
          <Ionicons name="chevron-back" size={22} color={COLORS.charcoal} />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.label}>AGGREGATED</Text>
          <Text style={styles.title}>Shopping List</Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{completedCount}/{items.length}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {loading ? (
          <ActivityIndicator color={COLORS.red} style={{ marginTop: 40 }} />
        ) : items.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>🛒</Text>
            <Text style={styles.emptyTitle}>Nothing to buy</Text>
            <Text style={styles.emptyText}>Your planned meals turn into a shopping list automatically</Text>
          </View>
        ) : (
          items.map((it) => {
            const done = checked[it.food.id];
            return (
              <TouchableOpacity
                key={it.food.id}
                testID={`shop-${it.food.id}`}
                onPress={() => toggle(it.food.id)}
                activeOpacity={0.85}
                style={[styles.row, done && { opacity: 0.55 }]}
              >
                <View style={[styles.rowIcon, { backgroundColor: it.food.is_common_allergen ? COLORS.redLight : COLORS.sageLight }]}>
                  <Text style={styles.rowEmoji}>{it.food.emoji}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowTitle, done && { textDecorationLine: 'line-through' }]}>{it.food.name}</Text>
                  <Text style={styles.rowSub}>x{it.count} · across {it.plan_ids.length} plan{it.plan_ids.length > 1 ? 's' : ''}</Text>
                </View>
                <View style={[styles.check, done && styles.checkOn]}>
                  {done ? <Ionicons name="checkmark" size={18} color={COLORS.white} /> : null}
                </View>
              </TouchableOpacity>
            );
          })
        )}
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.offWhite },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.lg, paddingTop: SPACING.md, paddingBottom: SPACING.md },
  backBtn: { width: 44, height: 44, borderRadius: 16, backgroundColor: COLORS.white, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.borderSage },
  label: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 2, color: COLORS.sage },
  title: { fontFamily: FONT.black, fontSize: 26, color: COLORS.charcoal, marginTop: 2 },
  badge: { backgroundColor: COLORS.red, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  badgeText: { fontFamily: FONT.black, fontSize: 11, color: COLORS.white, letterSpacing: 0.5 },

  list: { paddingHorizontal: SPACING.lg },
  empty: { alignItems: 'center', padding: SPACING.xl, backgroundColor: COLORS.white, borderRadius: RADII.nested, borderWidth: 1, borderColor: COLORS.borderSage, marginTop: SPACING.md },
  emptyEmoji: { fontSize: 48, marginBottom: 8 },
  emptyTitle: { fontFamily: FONT.black, fontSize: 16, color: COLORS.charcoal },
  emptyText: { fontFamily: FONT.semibold, fontSize: 12, color: COLORS.charcoal70, marginTop: 6, textAlign: 'center' },

  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: COLORS.white, borderRadius: RADII.nested, padding: 12,
    borderWidth: 1, borderColor: COLORS.borderSage, marginBottom: 10,
  },
  rowIcon: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  rowEmoji: { fontSize: 28 },
  rowTitle: { fontFamily: FONT.black, fontSize: 16, color: COLORS.charcoal },
  rowSub: { fontFamily: FONT.semibold, fontSize: 12, color: COLORS.charcoal70, marginTop: 2 },
  check: {
    width: 40, height: 40, borderRadius: 20,
    borderWidth: 1, borderColor: COLORS.borderSageStrong,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: COLORS.offWhite,
  },
  checkOn: { backgroundColor: COLORS.red, borderColor: COLORS.red },
});
