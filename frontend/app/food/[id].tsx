import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, Food } from '../../src/lib/api';
import { COLORS, RADII, FONT, SPACING, SHADOW } from '../../src/lib/theme';

export default function FoodDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [food, setFood] = useState<Food | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get<Food>(`/foods/${id}`);
        setFood(data);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) {
    return (
      <SafeAreaView style={styles.root}>
        <ActivityIndicator color={COLORS.red} style={{ marginTop: 80 }} />
      </SafeAreaView>
    );
  }
  if (!food) return null;

  const ni = food.nutritional_info;

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: SPACING.lg }}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} testID="food-back-btn">
            <Ionicons name="chevron-back" size={22} color={COLORS.charcoal} />
          </TouchableOpacity>
          <View style={{ width: 44 }} />
        </View>

        <View style={styles.hero}>
          <View style={styles.blob} />
          <View style={styles.iconBig}>
            <Text style={{ fontSize: 56 }}>{food.emoji}</Text>
          </View>
          <Text style={styles.label}>{food.category.toUpperCase()}</Text>
          <Text style={styles.title}>{food.name}</Text>

          {food.is_common_allergen ? (
            <View style={styles.allergenBadge}>
              <Ionicons name="warning" size={14} color={COLORS.white} />
              <Text style={styles.allergenText}>COMMON ALLERGEN</Text>
            </View>
          ) : (
            <View style={styles.safeBadge}>
              <Text style={styles.safeText}>READY FROM {food.age_ready_months}M</Text>
            </View>
          )}

          <View style={styles.bentoRow}>
            <Bento title="CALORIES" value={`${ni.calories_per_100g}`} sub="per 100g" />
            <Bento title="PROTEIN" value={`${ni.protein_g}g`} />
            <Bento title="CARBS" value={`${ni.carbs_g}g`} />
            <Bento title="FAT" value={`${ni.fat_g}g`} />
          </View>

          {ni.key_vitamins?.length ? (
            <View style={styles.vitRow}>
              {ni.key_vitamins.map((v: string) => (
                <View key={v} style={styles.vitChip}>
                  <Text style={styles.vitText}>{v}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>

        <Text style={styles.sectionLabel}>SERVING TIPS</Text>
        <View style={styles.tipsCard}>
          {food.serving_tips.map((tip, i) => (
            <View key={i} style={styles.tipRow}>
              <View style={styles.tipDot}><Text style={styles.tipNum}>{i + 1}</Text></View>
              <Text style={styles.tipText}>{tip}</Text>
            </View>
          ))}
        </View>

        <TouchableOpacity
          testID="food-log-btn"
          onPress={() => router.push('/log-meal')}
          activeOpacity={0.85}
          style={styles.cta}
        >
          <Ionicons name="add" size={20} color={COLORS.white} />
          <Text style={styles.ctaText}>Log a meal with {food.name}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function Bento({ title, value, sub }: { title: string; value: string; sub?: string }) {
  return (
    <View style={styles.bento}>
      <Text style={styles.bentoTitle}>{title}</Text>
      <Text style={styles.bentoValue}>{value}</Text>
      {sub ? <Text style={styles.bentoSub}>{sub}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.offWhite },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: SPACING.md },
  backBtn: { width: 44, height: 44, borderRadius: 16, backgroundColor: COLORS.white, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.borderSage },

  hero: {
    backgroundColor: COLORS.white, borderRadius: RADII.main, padding: SPACING.lg,
    borderWidth: 1, borderColor: COLORS.borderSage, overflow: 'hidden',
    marginBottom: SPACING.lg, ...SHADOW.soft,
  },
  blob: { position: 'absolute', top: -40, right: -40, width: 180, height: 180, borderRadius: 90, backgroundColor: COLORS.sageLight },
  iconBig: {
    width: 96, height: 96, borderRadius: 28, backgroundColor: COLORS.offWhite,
    alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start',
    borderWidth: 1, borderColor: COLORS.borderSage,
  },
  label: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 2, color: COLORS.sage, marginTop: 14 },
  title: { fontFamily: FONT.black, fontSize: 32, color: COLORS.charcoal, letterSpacing: -0.5, marginTop: 4 },
  allergenBadge: { flexDirection: 'row', alignSelf: 'flex-start', alignItems: 'center', gap: 6, marginTop: 10, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: COLORS.red },
  allergenText: { fontFamily: FONT.black, fontSize: 10, color: COLORS.white, letterSpacing: 1 },
  safeBadge: { alignSelf: 'flex-start', marginTop: 10, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: COLORS.sageLight },
  safeText: { fontFamily: FONT.black, fontSize: 10, color: COLORS.charcoal70, letterSpacing: 1 },

  bentoRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: SPACING.md },
  bento: { flex: 1, minWidth: '45%', backgroundColor: COLORS.glass, borderRadius: 16, padding: 12, borderWidth: 1, borderColor: COLORS.borderSage },
  bentoTitle: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 1.5, color: COLORS.sage },
  bentoValue: { fontFamily: FONT.black, fontSize: 18, color: COLORS.charcoal, marginTop: 4 },
  bentoSub: { fontFamily: FONT.semibold, fontSize: 11, color: COLORS.charcoal70, marginTop: 2 },

  vitRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: SPACING.md },
  vitChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: COLORS.charcoal },
  vitText: { fontFamily: FONT.black, fontSize: 11, color: COLORS.white, letterSpacing: 0.5 },

  sectionLabel: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 2, color: COLORS.sage, marginBottom: 10 },
  tipsCard: { backgroundColor: COLORS.white, borderRadius: RADII.nested, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.borderSage, marginBottom: SPACING.lg, gap: 10 },
  tipRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  tipDot: { width: 28, height: 28, borderRadius: 14, backgroundColor: COLORS.redLight, alignItems: 'center', justifyContent: 'center' },
  tipNum: { fontFamily: FONT.black, fontSize: 12, color: COLORS.red },
  tipText: { flex: 1, fontFamily: FONT.semibold, fontSize: 14, color: COLORS.charcoal, lineHeight: 20 },

  cta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: COLORS.red, borderRadius: RADII.pill, paddingVertical: 16, ...SHADOW.red },
  ctaText: { fontFamily: FONT.black, fontSize: 14, color: COLORS.white, letterSpacing: 0.5 },
});
