import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { format, parseISO, addDays, isSameDay } from 'date-fns';
import { api, MealPlan } from '../../src/lib/api';
import { COLORS, RADII, FONT, SPACING, SHADOW } from '../../src/lib/theme';

export default function PlanScreen() {
  const router = useRouter();
  const [plans, setPlans] = useState<MealPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get<MealPlan[]>('/meal-plans');
      setPlans(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const days = Array.from({ length: 14 }, (_, i) => addDays(new Date(), i));

  const filteredPlans = useMemo(() => {
    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    return plans.filter((p) => p.scheduled_date === dateStr);
  }, [plans, selectedDate]);

  const convertToLog = async (plan: MealPlan) => {
    try {
      await api.post(`/meal-plans/${plan.id}/convert`);
      await load();
      Alert.alert('Logged!', 'Plan was converted to a meal log');
    } catch (e) {
      Alert.alert('Error', 'Failed to convert plan');
    }
  };

  const removePlan = async (plan: MealPlan) => {
    try {
      await api.delete(`/meal-plans/${plan.id}`);
      await load();
    } catch {}
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.label}>SCHEDULE</Text>
          <Text style={styles.title}>Meal Planner</Text>
        </View>
        <TouchableOpacity
          testID="open-shopping-list"
          onPress={() => router.push('/shopping')}
          style={styles.shopBtn}
          activeOpacity={0.85}
        >
          <Ionicons name="basket" size={18} color={COLORS.white} />
          <Text style={styles.shopBtnText}>LIST</Text>
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.daysRow}>
        {days.map((d) => {
          const active = isSameDay(d, selectedDate);
          const dateStr = format(d, 'yyyy-MM-dd');
          const count = plans.filter(p => p.scheduled_date === dateStr).length;
          return (
            <TouchableOpacity
              key={d.toISOString()}
              testID={`plan-day-${dateStr}`}
              onPress={() => setSelectedDate(d)}
              activeOpacity={0.8}
              style={active ? styles.dayActive : styles.dayInactive}
            >
              {active ? (
                <>
                  <View style={styles.dayActiveBadge}>
                    <Text style={styles.dayActiveNum}>{format(d, 'd')}</Text>
                  </View>
                  <View style={{ marginLeft: 10 }}>
                    <Text style={styles.dayActiveLabel}>{format(d, 'EEE').toUpperCase()}</Text>
                    <Text style={styles.dayActiveMon}>
                      {count > 0 ? `${count} planned` : 'Open'}
                    </Text>
                  </View>
                </>
              ) : (
                <>
                  <Text style={styles.dayInactiveDay}>{format(d, 'EEE').toUpperCase().slice(0, 3)}</Text>
                  <Text style={styles.dayInactiveNum}>{format(d, 'd')}</Text>
                  {count > 0 ? <View style={styles.dayDot} /> : null}
                </>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.list}>
        <TouchableOpacity
          testID="open-weekly-plan"
          onPress={() => router.push('/weekly-plan')}
          activeOpacity={0.85}
          style={styles.suggestCard}
        >
          <View style={styles.suggestIcon}>
            <Ionicons name="sparkles" size={22} color={COLORS.white} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.suggestLabel}>SUGGESTED</Text>
            <Text style={styles.suggestTitle}>Age-based weekly diet plan</Text>
            <Text style={styles.suggestSub}>Curated 7-day · 5-meal template</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.white} />
        </TouchableOpacity>

        <TouchableOpacity
          testID="add-plan-btn"
          onPress={() => router.push({ pathname: '/plan-meal', params: { date: format(selectedDate, 'yyyy-MM-dd') } })}
          activeOpacity={0.85}
          style={styles.addCard}
        >
          <View style={styles.addIcon}>
            <Ionicons name="add" size={22} color={COLORS.white} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.addTitle}>Plan a meal for {format(selectedDate, 'MMM d')}</Text>
            <Text style={styles.addSub}>Breakfast · Lunch · Dinner · Snack</Text>
          </View>
        </TouchableOpacity>

        {loading ? (
          <ActivityIndicator color={COLORS.red} style={{ marginTop: 24 }} />
        ) : filteredPlans.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>📅</Text>
            <Text style={styles.emptyTitle}>No meals planned</Text>
            <Text style={styles.emptyText}>Tap above to schedule one</Text>
          </View>
        ) : (
          filteredPlans.map((p) => (
            <View key={p.id} style={styles.planCard} testID={`plan-${p.id}`}>
              <View style={[styles.planIcon, { backgroundColor: COLORS.sageLight }]}>
                <Text style={styles.planEmoji}>{p.foods[0]?.emoji ?? '🍽️'}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.planLabel}>{p.meal_type.toUpperCase()}</Text>
                <Text style={styles.planTitle} numberOfLines={2}>
                  {p.foods.map(f => f.name).join(', ') || 'Planned meal'}
                </Text>
              </View>
              <TouchableOpacity
                testID={`plan-convert-${p.id}`}
                onPress={() => convertToLog(p)}
                style={[styles.checkBtn, styles.checkBtnRed]}
                activeOpacity={0.85}
              >
                <Ionicons name="checkmark" size={18} color={COLORS.white} />
              </TouchableOpacity>
              <TouchableOpacity
                testID={`plan-delete-${p.id}`}
                onPress={() => removePlan(p)}
                style={styles.checkBtn}
                activeOpacity={0.85}
              >
                <Ionicons name="trash" size={16} color={COLORS.charcoal70} />
              </TouchableOpacity>
            </View>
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
  shopBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: COLORS.red, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999, ...SHADOW.red,
  },
  shopBtnText: { fontFamily: FONT.black, fontSize: 11, color: COLORS.white, letterSpacing: 1 },

  daysRow: { paddingHorizontal: SPACING.lg, gap: 10, paddingVertical: SPACING.md },
  dayInactive: {
    width: 56, height: 56, borderRadius: 16,
    backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderSage,
    alignItems: 'center', justifyContent: 'center', position: 'relative',
  },
  dayInactiveDay: { fontFamily: FONT.bold, fontSize: 9, color: COLORS.sage, letterSpacing: 1 },
  dayInactiveNum: { fontFamily: FONT.black, fontSize: 18, color: COLORS.charcoal, marginTop: 2 },
  dayDot: { position: 'absolute', bottom: 8, width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.red },
  dayActive: {
    width: 180, height: 56, borderRadius: 28,
    backgroundColor: COLORS.charcoal,
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8,
  },
  dayActiveBadge: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.red,
    alignItems: 'center', justifyContent: 'center',
  },
  dayActiveNum: { fontFamily: FONT.black, fontSize: 16, color: COLORS.white },
  dayActiveLabel: { fontFamily: FONT.bold, fontSize: 10, color: COLORS.sage, letterSpacing: 1.5 },
  dayActiveMon: { fontFamily: FONT.black, fontSize: 13, color: COLORS.white, marginTop: 2 },

  list: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.sm },
  addCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14,
    backgroundColor: COLORS.white, borderRadius: RADII.nested, marginBottom: 12,
    borderWidth: 1, borderColor: COLORS.borderSage,
  },
  addIcon: {
    width: 48, height: 48, borderRadius: 16, backgroundColor: COLORS.charcoal,
    alignItems: 'center', justifyContent: 'center',
  },
  addTitle: { fontFamily: FONT.black, fontSize: 15, color: COLORS.charcoal },
  addSub: { fontFamily: FONT.semibold, fontSize: 12, color: COLORS.charcoal70, marginTop: 2 },

  empty: {
    alignItems: 'center', padding: SPACING.xl, backgroundColor: COLORS.white,
    borderRadius: RADII.nested, borderWidth: 1, borderColor: COLORS.borderSage,
  },
  emptyEmoji: { fontSize: 48, marginBottom: 8 },
  emptyTitle: { fontFamily: FONT.black, fontSize: 16, color: COLORS.charcoal },
  emptyText: { fontFamily: FONT.semibold, fontSize: 13, color: COLORS.charcoal70, marginTop: 4 },

  planCard: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: COLORS.white, borderRadius: RADII.nested, padding: 12,
    borderWidth: 1, borderColor: COLORS.borderSage, marginBottom: 10,
  },
  planIcon: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  planEmoji: { fontSize: 28 },
  planLabel: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 1.5, color: COLORS.sage },
  planTitle: { fontFamily: FONT.black, fontSize: 15, color: COLORS.charcoal, marginTop: 2 },
  checkBtn: {
    width: 40, height: 40, borderRadius: 20,
    borderWidth: 1, borderColor: COLORS.borderSage,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: COLORS.offWhite,
  },
  checkBtnRed: { backgroundColor: COLORS.red, borderColor: COLORS.red },

  suggestCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14,
    backgroundColor: COLORS.charcoal, borderRadius: RADII.nested, marginBottom: 12,
  },
  suggestIcon: { width: 48, height: 48, borderRadius: 16, backgroundColor: COLORS.red, alignItems: 'center', justifyContent: 'center' },
  suggestLabel: { fontFamily: FONT.bold, fontSize: 10, color: COLORS.sage, letterSpacing: 2 },
  suggestTitle: { fontFamily: FONT.black, fontSize: 15, color: COLORS.white, marginTop: 2 },
  suggestSub: { fontFamily: FONT.semibold, fontSize: 12, color: COLORS.sage, marginTop: 2 },
});
