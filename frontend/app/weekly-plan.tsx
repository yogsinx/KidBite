import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, Food } from '../src/lib/api';
import { MEAL_SLOTS } from '../src/lib/mealSlots';
import { COLORS, RADII, FONT, SPACING, SHADOW } from '../src/lib/theme';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

type Plan = Record<string, Record<string, Food[]>>;
type RawPlan = Record<string, Record<string, string[]>>;

export default function WeeklyPlanScreen() {
  const router = useRouter();
  const [bracket, setBracket] = useState('');
  const [templatePlan, setTemplatePlan] = useState<Plan>({});
  const [customPlan, setCustomPlan] = useState<Plan | null>(null);
  const [customRaw, setCustomRaw] = useState<RawPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [viewMode, setViewMode] = useState<'template' | 'custom'>('template');
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const [activeDay, setActiveDay] = useState(today);

  const load = async () => {
    setLoading(true);
    try {
      const [tpl, mine] = await Promise.all([
        api.get('/weekly-plan/template'),
        api.get('/my-weekly-plan'),
      ]);
      setBracket(tpl.data.bracket);
      setTemplatePlan(tpl.data.plan);
      if (mine.data.plan) {
        setCustomPlan(mine.data.plan);
        setCustomRaw(mine.data.raw);
        setViewMode('custom');
      }
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const useTemplate = async () => {
    setSaving(true);
    try {
      // Build raw template
      const raw: RawPlan = {};
      for (const day of DAYS) {
        raw[day] = {};
        for (const s of MEAL_SLOTS) {
          raw[day][s.key] = (templatePlan[day]?.[s.key] ?? []).map(f => f.id);
        }
      }
      await api.put('/my-weekly-plan', { plan: raw });
      await load();
      Alert.alert('Saved', 'Template saved as your plan. You can edit it anytime.');
    } finally { setSaving(false); }
  };

  const displayed = viewMode === 'custom' && customPlan ? customPlan : templatePlan;
  const todaysPlan = displayed[activeDay] ?? {};

  const hasCustom = !!customPlan;

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} testID="weekly-back-btn">
          <Ionicons name="chevron-back" size={22} color={COLORS.charcoal} />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.label}>{bracket ? bracket.toUpperCase() : 'WEEKLY DIET'}</Text>
          <Text style={styles.title}>Weekly Plan</Text>
        </View>
        {hasCustom ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>CUSTOM</Text>
          </View>
        ) : null}
      </View>

      {loading ? (
        <ActivityIndicator color={COLORS.red} style={{ marginTop: 40 }} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 140 }}>
          {hasCustom ? (
            <View style={styles.toggleRow}>
              <TouchableOpacity onPress={() => setViewMode('custom')} style={[styles.toggleBtn, viewMode === 'custom' && styles.toggleBtnOn]} testID="view-custom">
                <Text style={[styles.toggleText, viewMode === 'custom' && styles.toggleTextOn]}>Your plan</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setViewMode('template')} style={[styles.toggleBtn, viewMode === 'template' && styles.toggleBtnOn]} testID="view-template">
                <Text style={[styles.toggleText, viewMode === 'template' && styles.toggleTextOn]}>{bracket}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.infoCard}>
              <View style={styles.iconBadge}><Ionicons name="sparkles" size={20} color={COLORS.red} /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.infoTitle}>Suggested {bracket} plan</Text>
                <Text style={styles.infoSub}>Tap below to make it yours, then edit any meal.</Text>
              </View>
              <TouchableOpacity onPress={useTemplate} style={styles.useBtn} disabled={saving} activeOpacity={0.85} testID="use-template-btn">
                {saving ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.useBtnText}>USE</Text>}
              </TouchableOpacity>
            </View>
          )}

          {/* Day picker */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={styles.daysRow}>
            {DAYS.map(d => {
              const on = d === activeDay;
              return (
                <TouchableOpacity
                  key={d}
                  testID={`weekly-day-${d}`}
                  onPress={() => setActiveDay(d)}
                  style={[styles.dayChip, on && styles.dayChipOn]}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.dayText, on && styles.dayTextOn]}>{d.slice(0, 3).toUpperCase()}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {MEAL_SLOTS.map(slot => {
            const items = todaysPlan[slot.key] ?? [];
            return (
              <View key={slot.key} style={styles.slotCard}>
                <View style={styles.slotHeader}>
                  <View style={styles.slotIcon}><Text style={{ fontSize: 22 }}>{slot.emoji}</Text></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.slotLabel}>{slot.label.toUpperCase()} · {slot.time}</Text>
                    <Text style={styles.slotSub}>{items.length} food{items.length === 1 ? '' : 's'}</Text>
                  </View>
                </View>
                {items.length === 0 ? (
                  <Text style={styles.slotEmpty}>— nothing planned —</Text>
                ) : (
                  <View style={styles.foodsRow}>
                    {items.map(f => (
                      <View key={f.id} style={styles.foodPill}>
                        <Text style={styles.foodPillText}>{f.emoji} {f.name}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            );
          })}

          {hasCustom ? (
            <TouchableOpacity onPress={useTemplate} style={styles.resetBtn} activeOpacity={0.85} testID="weekly-reset-btn" disabled={saving}>
              <Ionicons name="refresh" size={16} color={COLORS.charcoal70} />
              <Text style={styles.resetText}>Reset to {bracket} template</Text>
            </TouchableOpacity>
          ) : null}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.offWhite },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.lg, paddingTop: SPACING.md, paddingBottom: SPACING.md },
  backBtn: { width: 44, height: 44, borderRadius: 16, backgroundColor: COLORS.white, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.borderSage },
  label: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 2, color: COLORS.sage },
  title: { fontFamily: FONT.black, fontSize: 26, color: COLORS.charcoal, marginTop: 2, letterSpacing: -0.5 },
  badge: { backgroundColor: COLORS.red, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  badgeText: { fontFamily: FONT.black, fontSize: 9, color: COLORS.white, letterSpacing: 1 },

  toggleRow: { flexDirection: 'row', gap: 8, backgroundColor: COLORS.white, padding: 4, borderRadius: 999, borderWidth: 1, borderColor: COLORS.borderSage, marginBottom: SPACING.md },
  toggleBtn: { flex: 1, paddingVertical: 10, borderRadius: 999, alignItems: 'center' },
  toggleBtnOn: { backgroundColor: COLORS.charcoal },
  toggleText: { fontFamily: FONT.black, fontSize: 12, color: COLORS.charcoal70 },
  toggleTextOn: { color: COLORS.white },

  infoCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: RADII.nested, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderSage, marginBottom: SPACING.md },
  iconBadge: { width: 44, height: 44, borderRadius: 14, backgroundColor: COLORS.redLight, alignItems: 'center', justifyContent: 'center' },
  infoTitle: { fontFamily: FONT.black, fontSize: 14, color: COLORS.charcoal },
  infoSub: { fontFamily: FONT.semibold, fontSize: 12, color: COLORS.charcoal70, marginTop: 2 },
  useBtn: { backgroundColor: COLORS.red, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, ...SHADOW.red },
  useBtnText: { fontFamily: FONT.black, fontSize: 11, color: COLORS.white, letterSpacing: 1 },

  daysRow: { gap: 8, paddingBottom: SPACING.md },
  dayChip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderSage },
  dayChipOn: { backgroundColor: COLORS.charcoal, borderColor: COLORS.charcoal },
  dayText: { fontFamily: FONT.black, fontSize: 11, color: COLORS.charcoal70, letterSpacing: 1 },
  dayTextOn: { color: COLORS.white },

  slotCard: { backgroundColor: COLORS.white, borderRadius: RADII.nested, padding: 14, borderWidth: 1, borderColor: COLORS.borderSage, marginBottom: 10 },
  slotHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 },
  slotIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: COLORS.sageLight, alignItems: 'center', justifyContent: 'center' },
  slotLabel: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 1.5, color: COLORS.sage },
  slotSub: { fontFamily: FONT.black, fontSize: 13, color: COLORS.charcoal, marginTop: 2 },
  slotEmpty: { fontFamily: FONT.semibold, fontSize: 12, color: COLORS.charcoal30, textAlign: 'center', paddingVertical: 6 },
  foodsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  foodPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: COLORS.offWhite, borderWidth: 1, borderColor: COLORS.borderSage },
  foodPillText: { fontFamily: FONT.bold, fontSize: 11, color: COLORS.charcoal },

  resetBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 14, paddingVertical: 12, borderRadius: 999, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderSage },
  resetText: { fontFamily: FONT.bold, fontSize: 12, color: COLORS.charcoal70 },
});
