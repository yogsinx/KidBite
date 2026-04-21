import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, Food } from '../../src/lib/api';
import { COLORS, RADII, FONT, SPACING, SHADOW } from '../../src/lib/theme';

const CATEGORIES = ['All', 'Fruits', 'Vegetables', 'Grains', 'Proteins', 'Dairy', 'Allergens', 'Extras'];

export default function FoodsScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [foods, setFoods] = useState<Food[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (query) params.q = query;
      if (category !== 'All') params.category = category;
      const { data } = await api.get<Food[]>('/foods', { params });
      setFoods(data);
    } finally {
      setLoading(false);
    }
  }, [query, category]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const allergenCount = useMemo(() => foods.filter(f => f.is_common_allergen).length, [foods]);

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.label}>DISCOVER</Text>
          <Text style={styles.title}>Food Explorer</Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{foods.length} FOODS</Text>
        </View>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={COLORS.charcoal70} />
        <TextInput
          testID="food-search-input"
          value={query}
          onChangeText={setQuery}
          placeholder="Search foods..."
          placeholderTextColor={COLORS.charcoal30}
          style={styles.searchInput}
          returnKeyType="search"
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.catsRow}
        style={styles.catsScroll}
      >
        {CATEGORIES.map((c) => {
          const active = c === category;
          return (
            <TouchableOpacity
              key={c}
              testID={`cat-${c}`}
              onPress={() => setCategory(c)}
              activeOpacity={0.8}
              style={[styles.cat, active && styles.catActive]}
            >
              <Text style={[styles.catText, active && styles.catTextActive]}>{c}</Text>
              {c === 'Allergens' && allergenCount > 0 ? (
                <View style={styles.catDot} />
              ) : null}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.list}>
        {loading ? (
          <ActivityIndicator color={COLORS.red} style={{ marginTop: 40 }} />
        ) : foods.length === 0 ? (
          <Text style={styles.emptyText}>No foods match that search</Text>
        ) : (
          foods.map((f) => (
            <TouchableOpacity
              key={f.id}
              testID={`food-row-${f.id}`}
              onPress={() => router.push(`/food/${f.id}`)}
              activeOpacity={0.85}
              style={styles.row}
            >
              <View style={[styles.rowIcon, { backgroundColor: f.is_common_allergen ? COLORS.redLight : COLORS.sageLight }]}>
                <Text style={styles.rowEmoji}>{f.emoji}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>{f.name}</Text>
                <Text style={styles.rowSub}>
                  {f.category} · {f.age_ready_months}m+ · {f.nutritional_info.calories_per_100g} kcal
                </Text>
              </View>
              {f.is_common_allergen ? (
                <View style={styles.allergenPill}>
                  <Text style={styles.allergenPillText}>ALLERGEN</Text>
                </View>
              ) : (
                <Ionicons name="chevron-forward" size={18} color={COLORS.sage} />
              )}
            </TouchableOpacity>
          ))
        )}
        <View style={{ height: 140 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.offWhite },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end',
    paddingHorizontal: SPACING.lg, paddingTop: SPACING.md, paddingBottom: SPACING.md,
  },
  label: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 2, color: COLORS.sage },
  title: { fontFamily: FONT.black, fontSize: 30, color: COLORS.charcoal, marginTop: 4, letterSpacing: -0.5 },
  badge: {
    backgroundColor: COLORS.charcoal, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999,
  },
  badgeText: { fontFamily: FONT.black, fontSize: 10, color: COLORS.white, letterSpacing: 1 },

  searchWrap: {
    marginHorizontal: SPACING.lg, marginBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: COLORS.white, borderRadius: RADII.nested, paddingHorizontal: 16, paddingVertical: 12,
    borderWidth: 1, borderColor: COLORS.borderSage,
  },
  searchInput: { flex: 1, fontFamily: FONT.semibold, fontSize: 14, color: COLORS.charcoal, paddingVertical: 0 },

  catsScroll: { flexGrow: 0, flexShrink: 0, marginBottom: SPACING.sm },
  catsRow: { paddingHorizontal: SPACING.lg, gap: 8, paddingVertical: 4, alignItems: 'center' },
  cat: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999,
    backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderSage,
  },
  catActive: { backgroundColor: COLORS.charcoal, borderColor: COLORS.charcoal },
  catText: { fontFamily: FONT.bold, fontSize: 12, color: COLORS.charcoal70, letterSpacing: 0.5 },
  catTextActive: { color: COLORS.white },
  catDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.red },

  list: { paddingHorizontal: SPACING.lg },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: COLORS.white, borderRadius: RADII.nested, padding: 12,
    borderWidth: 1, borderColor: COLORS.borderSage, marginBottom: 10,
  },
  rowIcon: {
    width: 56, height: 56, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center',
  },
  rowEmoji: { fontSize: 28 },
  rowTitle: { fontFamily: FONT.black, fontSize: 16, color: COLORS.charcoal },
  rowSub: { fontFamily: FONT.semibold, fontSize: 12, color: COLORS.charcoal70, marginTop: 2 },
  allergenPill: {
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: COLORS.red,
  },
  allergenPillText: { fontFamily: FONT.black, fontSize: 9, color: COLORS.white, letterSpacing: 1 },
  emptyText: { textAlign: 'center', marginTop: 40, fontFamily: FONT.semibold, color: COLORS.charcoal70 },
});
