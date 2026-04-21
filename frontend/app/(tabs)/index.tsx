import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, RefreshControl, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { useAuth } from '../../src/context/AuthContext';
import { api, MealLog } from '../../src/lib/api';
import { ARTICLES } from '../../src/lib/articles';
import { MEAL_SLOTS, getNextSlot } from '../../src/lib/mealSlots';
import { COLORS, RADII, FONT, SPACING, SHADOW } from '../../src/lib/theme';
import { Coachmark, TipButton, TipModal } from '../../src/components/Coachmark';

type Nutrition = {
  calories: number; protein_g: number; carbs_g: number; fat_g: number; iron_mg: number;
  targets: { calories: number; protein_g: number; carbs_g: number; fat_g: number; iron_mg: number };
  mode: 'who' | 'pediatrician';
  slots_completed: string[];
  meals_logged: number;
};

type WeekDay = { date: string; day: string; calories: number; meals: number };

export default function HomeScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [logs, setLogs] = useState<MealLog[]>([]);
  const [nutrition, setNutrition] = useState<Nutrition | null>(null);
  const [week, setWeek] = useState<WeekDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tipOpen, setTipOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const today = format(new Date(), 'yyyy-MM-dd');
      const [logR, nutR, wkR] = await Promise.all([
        api.get<MealLog[]>('/meal-logs', { params: { date: today } }),
        api.get<Nutrition>('/stats/today-nutrition'),
        api.get<{ days: WeekDay[] }>('/stats/week-nutrition'),
      ]);
      setLogs(logR.data);
      setNutrition(nutR.data);
      setWeek(wkR.data.days);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const nextSlot = getNextSlot();
  const slotsDone = new Set(nutrition?.slots_completed ?? []);
  const maxWeekCal = Math.max(1, ...week.map(d => d.calories));

  const goToLog = (slotKey?: string) => {
    if (slotKey) router.push({ pathname: '/log-meal', params: { slot: slotKey } });
    else router.push('/log-meal');
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <Coachmark id="home" />
      <TipModal visible={tipOpen} onClose={() => setTipOpen(false)} tipId="home" />

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.red} />}
        testID="home-scroll"
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.greetingLabel}>HELLO PARENT</Text>
            <Text style={styles.greetingName} testID="home-baby-name">{user?.baby_name ?? 'Baby'}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TipButton onPress={() => setTipOpen(true)} testID="home-tip-btn" />
            <TouchableOpacity onPress={() => router.push('/profile')} testID="home-profile-btn">
              <View style={styles.avatarWrap}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarInitial}>{(user?.baby_name ?? 'B')[0].toUpperCase()}</Text>
                </View>
                <View style={styles.avatarBadge} />
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {nextSlot && !slotsDone.has(nextSlot.key) ? (
          <TouchableOpacity onPress={() => goToLog(nextSlot.key)} activeOpacity={0.85} style={styles.reminderCard} testID="meal-reminder">
            <Text style={styles.reminderEmoji}>{nextSlot.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.reminderLabel}>UP NEXT · {nextSlot.time}</Text>
              <Text style={styles.reminderTitle}>{nextSlot.label} is coming up</Text>
            </View>
            <View style={styles.reminderBtn}>
              <Ionicons name="add" size={18} color={COLORS.white} />
              <Text style={styles.reminderBtnText}>LOG</Text>
            </View>
          </TouchableOpacity>
        ) : null}

        {/* Hero with progress + macros */}
        <View style={styles.hero}>
          <View style={styles.heroBlob} />
          <View style={styles.heroHeader}>
            <View style={styles.iconHolder}><Text style={{ fontSize: 30 }}>🍽️</Text></View>
            <View style={styles.heroBadge}><Text style={styles.heroBadgeText}>TODAY</Text></View>
          </View>
          <Text style={styles.heroLabel}>DAILY PROGRESS</Text>
          <Text style={styles.heroTitle}>
            {slotsDone.size}/5 meals · {Math.round(nutrition?.calories ?? 0)} kcal
          </Text>

          <View style={styles.macrosRow}>
            <Macro label="PROTEIN" value={nutrition?.protein_g ?? 0} target={nutrition?.targets.protein_g ?? 1} unit="g" />
            <Macro label="CARBS"   value={nutrition?.carbs_g ?? 0}   target={nutrition?.targets.carbs_g ?? 1}   unit="g" />
            <Macro label="FAT"     value={nutrition?.fat_g ?? 0}     target={nutrition?.targets.fat_g ?? 1}     unit="g" />
            <Macro label="IRON"    value={nutrition?.iron_mg ?? 0}   target={nutrition?.targets.iron_mg ?? 1}   unit="mg" />
          </View>

          {nutrition ? (
            <View style={styles.modeRow}>
              <Ionicons name={nutrition.mode === 'pediatrician' ? 'medkit' : 'globe'} size={12} color={COLORS.charcoal70} />
              <Text style={styles.modeText}>
                {nutrition.mode === 'pediatrician' ? 'PEDIATRICIAN TARGETS' : 'WHO COMPLEMENTARY FEEDING TARGETS'}
              </Text>
            </View>
          ) : null}

          {/* Calorie bar */}
          <View style={styles.calBarWrap}>
            <View style={[styles.calBar, { width: `${Math.min(100, ((nutrition?.calories ?? 0) / (nutrition?.targets.calories ?? 1)) * 100)}%` }]} />
          </View>
          <Text style={styles.calBarLabel}>
            {Math.round(nutrition?.calories ?? 0)} / {nutrition?.targets.calories ?? 0} kcal target
          </Text>
        </View>

        {/* Meal slots */}
        <Text style={styles.sectionLabel}>TODAY'S PLATE</Text>
        <View style={styles.slotsList}>
          {MEAL_SLOTS.map((s) => {
            const done = slotsDone.has(s.key);
            const slotLog = logs.find(l => l.meal_slot === s.key);
            return (
              <TouchableOpacity
                key={s.key}
                testID={`slot-${s.key}`}
                onPress={() => goToLog(s.key)}
                activeOpacity={0.85}
                style={[styles.slotCard, done && styles.slotCardDone]}
              >
                <View style={[styles.slotIcon, { backgroundColor: done ? COLORS.sageLight : COLORS.offWhite }]}>
                  <Text style={{ fontSize: 24 }}>{s.emoji}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.slotLabel}>{s.label.toUpperCase()} · {s.time}</Text>
                  <Text style={styles.slotTitle} numberOfLines={1}>
                    {slotLog ? slotLog.foods.map(f => f.name).join(', ') : 'Tap to log'}
                  </Text>
                </View>
                <View style={[styles.slotCheck, done && styles.slotCheckDone]}>
                  <Ionicons name={done ? 'checkmark' : 'add'} size={16} color={done ? COLORS.white : COLORS.charcoal} />
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Week chart */}
        <Text style={styles.sectionLabel}>THIS WEEK · CALORIES</Text>
        <View style={styles.weekCard}>
          <View style={styles.chartRow}>
            {week.map((d, i) => {
              const h = Math.max(6, (d.calories / maxWeekCal) * 120);
              const isToday = i === week.length - 1;
              return (
                <View key={d.date} style={styles.barCol}>
                  <View style={[styles.bar, { height: h, backgroundColor: isToday ? COLORS.red : COLORS.sage }]} />
                  <Text style={[styles.barLabel, isToday && { color: COLORS.charcoal, fontFamily: FONT.black }]}>{d.day}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Articles */}
        <View style={[styles.sectionHeader, { marginTop: SPACING.lg }]}>
          <View>
            <Text style={styles.sectionLabelSmall}>LEARN</Text>
            <Text style={styles.sectionTitle}>Guides for new parents</Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/(tabs)/learn')}>
            <Text style={styles.sectionLink}>All ›</Text>
          </TouchableOpacity>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.articlesScroll} contentContainerStyle={styles.articlesRow}>
          {ARTICLES.slice(0, 4).map((a) => (
            <TouchableOpacity
              key={a.id}
              testID={`article-${a.id}`}
              onPress={() => router.push(`/article/${a.id}`)}
              activeOpacity={0.9}
              style={styles.articleCard}
            >
              <View style={[styles.articleTag, { backgroundColor: a.tag === 'SAFETY' ? COLORS.red : COLORS.charcoal }]}>
                <Text style={styles.articleTagText}>{a.tag}</Text>
              </View>
              <Text style={styles.articleEmoji}>{a.emoji}</Text>
              <Text style={styles.articleTitle} numberOfLines={2}>{a.title}</Text>
              <Text style={styles.articleReadTime}>{a.readTime} READ</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={{ height: 140 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Macro({ label, value, target, unit }: { label: string; value: number; target: number; unit: string }) {
  const pct = Math.min(100, (value / target) * 100);
  return (
    <View style={styles.macro}>
      <Text style={styles.macroLabel}>{label}</Text>
      <Text style={styles.macroValue}>{Math.round(value)}{unit}</Text>
      <View style={styles.macroBarWrap}>
        <View style={[styles.macroBar, { width: `${pct}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.offWhite },
  content: { padding: SPACING.lg, paddingTop: SPACING.sm },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.md, marginTop: SPACING.sm },
  greetingLabel: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 2, color: COLORS.sage },
  greetingName: { fontFamily: FONT.black, fontSize: 30, color: COLORS.charcoal, marginTop: 4, letterSpacing: -0.5 },
  avatarWrap: { width: 48, height: 48 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.charcoal, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: COLORS.white },
  avatarInitial: { fontFamily: FONT.black, fontSize: 18, color: COLORS.white },
  avatarBadge: { position: 'absolute', right: -2, bottom: -2, width: 16, height: 16, borderRadius: 8, backgroundColor: COLORS.red, borderWidth: 2, borderColor: COLORS.offWhite },

  reminderCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: RADII.nested, backgroundColor: COLORS.charcoal, marginBottom: SPACING.md },
  reminderEmoji: { fontSize: 28 },
  reminderLabel: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 2, color: COLORS.sage },
  reminderTitle: { fontFamily: FONT.black, fontSize: 15, color: COLORS.white, marginTop: 2 },
  reminderBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.red, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  reminderBtnText: { fontFamily: FONT.black, fontSize: 10, color: COLORS.white, letterSpacing: 1 },

  hero: { backgroundColor: COLORS.white, borderRadius: RADII.main, padding: SPACING.lg, borderWidth: 1, borderColor: COLORS.borderSage, marginBottom: SPACING.lg, overflow: 'hidden', ...SHADOW.soft },
  heroBlob: { position: 'absolute', top: -30, right: -30, width: 160, height: 160, borderRadius: 80, backgroundColor: COLORS.sageLight },
  heroHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md },
  iconHolder: { width: 64, height: 64, borderRadius: 20, backgroundColor: COLORS.offWhite, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.borderSage },
  heroBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: COLORS.charcoal },
  heroBadgeText: { fontFamily: FONT.black, fontSize: 10, color: COLORS.white, letterSpacing: 1 },
  heroLabel: { fontFamily: FONT.bold, fontSize: 10, color: COLORS.sage, letterSpacing: 2 },
  heroTitle: { fontFamily: FONT.black, fontSize: 22, color: COLORS.charcoal, marginTop: 4, marginBottom: SPACING.md },

  macrosRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 10 },
  macro: { flex: 1, minWidth: '45%', backgroundColor: COLORS.glass, borderRadius: 16, padding: 10, borderWidth: 1, borderColor: COLORS.borderSage },
  macroLabel: { fontFamily: FONT.bold, fontSize: 9, letterSpacing: 1.5, color: COLORS.sage },
  macroValue: { fontFamily: FONT.black, fontSize: 16, color: COLORS.charcoal, marginTop: 4 },
  macroBarWrap: { height: 4, borderRadius: 2, backgroundColor: COLORS.borderSage, marginTop: 8, overflow: 'hidden' },
  macroBar: { height: 4, backgroundColor: COLORS.red },

  modeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  modeText: { fontFamily: FONT.bold, fontSize: 9, letterSpacing: 1.5, color: COLORS.charcoal70 },

  calBarWrap: { height: 8, borderRadius: 4, backgroundColor: COLORS.borderSage, overflow: 'hidden' },
  calBar: { height: 8, backgroundColor: COLORS.red },
  calBarLabel: { fontFamily: FONT.bold, fontSize: 11, color: COLORS.charcoal70, marginTop: 6, letterSpacing: 0.5 },

  sectionLabel: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 2, color: COLORS.sage, marginBottom: 10, marginTop: SPACING.sm },
  slotsList: { gap: 8, marginBottom: SPACING.lg },
  slotCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: RADII.nested, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderSage },
  slotCardDone: { backgroundColor: COLORS.sageLight },
  slotIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  slotLabel: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 1.5, color: COLORS.sage },
  slotTitle: { fontFamily: FONT.black, fontSize: 14, color: COLORS.charcoal, marginTop: 2 },
  slotCheck: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: COLORS.borderSageStrong, alignItems: 'center', justifyContent: 'center' },
  slotCheckDone: { backgroundColor: COLORS.red, borderColor: COLORS.red },

  weekCard: { backgroundColor: COLORS.white, borderRadius: RADII.nested, padding: 14, borderWidth: 1, borderColor: COLORS.borderSage, marginBottom: SPACING.md },
  chartRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 140 },
  barCol: { alignItems: 'center', flex: 1 },
  bar: { width: 22, borderRadius: 12 },
  barLabel: { fontFamily: FONT.bold, fontSize: 10, color: COLORS.sage, marginTop: 6, letterSpacing: 0.5 },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionLabelSmall: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 2, color: COLORS.sage },
  sectionTitle: { fontFamily: FONT.black, fontSize: 20, color: COLORS.charcoal, marginTop: 2 },
  sectionLink: { fontFamily: FONT.black, fontSize: 12, color: COLORS.red, letterSpacing: 0.5 },

  articlesScroll: { marginHorizontal: -SPACING.lg, flexGrow: 0, flexShrink: 0 },
  articlesRow: { paddingHorizontal: SPACING.lg, gap: 12 },
  articleCard: { width: 220, padding: 14, borderRadius: RADII.nested, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderSage },
  articleTag: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  articleTagText: { fontFamily: FONT.black, fontSize: 9, color: COLORS.white, letterSpacing: 1 },
  articleEmoji: { fontSize: 32, marginTop: 12 },
  articleTitle: { fontFamily: FONT.black, fontSize: 14, color: COLORS.charcoal, marginTop: 8, lineHeight: 18 },
  articleReadTime: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 1, color: COLORS.charcoal70, marginTop: 8 },
});
