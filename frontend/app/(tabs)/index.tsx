import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, RefreshControl, ActivityIndicator, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { format, parseISO, startOfWeek, addDays, isSameDay } from 'date-fns';
import { useAuth } from '../../src/context/AuthContext';
import { api, MealLog, Food } from '../../src/lib/api';
import { ARTICLES } from '../../src/lib/articles';
import { COLORS, RADII, FONT, SPACING, SHADOW } from '../../src/lib/theme';

export default function HomeScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [logs, setLogs] = useState<MealLog[]>([]);
  const [stats, setStats] = useState<{ total_meals: number; today_meals: number; allergens_tracked: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const load = useCallback(async () => {
    try {
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      const [logRes, statsRes] = await Promise.all([
        api.get<MealLog[]>('/meal-logs', { params: { date: dateStr } }),
        api.get('/meal-logs/stats/summary'),
      ]);
      setLogs(logRes.data);
      setStats(statsRes.data);
    } catch (e) {
      // silent
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const hero = logs[0];

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.red} />}
        testID="home-scroll"
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greetingLabel}>HELLO PARENT</Text>
            <Text style={styles.greetingName} testID="home-baby-name">{user?.baby_name ?? 'Baby'}</Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/(tabs)/profile')} testID="home-profile-btn">
            <View style={styles.avatarWrap}>
              <View style={styles.avatar}>
                <Text style={styles.avatarInitial}>{(user?.baby_name ?? 'B')[0].toUpperCase()}</Text>
              </View>
              <View style={styles.avatarBadge} />
            </View>
          </TouchableOpacity>
        </View>

        {/* Day selector */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.daysRow}
          style={{ marginBottom: SPACING.lg }}
        >
          {days.map((d) => {
            const active = isSameDay(d, selectedDate);
            return (
              <TouchableOpacity
                key={d.toISOString()}
                testID={`day-${format(d, 'yyyy-MM-dd')}`}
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
                      <Text style={styles.dayActiveMon}>{format(d, 'MMM')}</Text>
                    </View>
                  </>
                ) : (
                  <>
                    <Text style={styles.dayInactiveDay}>{format(d, 'EEE').toUpperCase().slice(0, 3)}</Text>
                    <Text style={styles.dayInactiveNum}>{format(d, 'd')}</Text>
                  </>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Hero card */}
        <View style={styles.heroCard}>
          <View style={styles.heroBlob} />
          <View style={styles.heroHeader}>
            <View style={styles.iconHolder}>
              <Text style={styles.iconEmoji}>{hero?.foods?.[0]?.emoji ?? '🍽️'}</Text>
            </View>
            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>{hero ? format(parseISO(hero.timestamp), 'h:mm a') : 'NO MEAL YET'}</Text>
            </View>
          </View>
          <Text style={styles.heroLabel}>
            {hero ? 'LATEST MEAL' : 'TODAY\'S PLATE'}
          </Text>
          <Text style={styles.heroTitle} testID="home-hero-title">
            {hero ? hero.foods.map(f => f.name).join(', ') : `Log ${user?.baby_name ?? 'baby'}'s first meal today`}
          </Text>

          <View style={styles.bentoRow}>
            <BentoCard title="PORTION" value={hero?.portion_size ?? '—'} icon="restaurant" />
            <BentoCard title="TEXTURE" value={hero?.texture ?? '—'} icon="layers" />
          </View>

          {hero?.reaction_type && hero.reaction_type !== 'none' ? (
            <View style={[styles.alertBox, { backgroundColor: COLORS.redLight }]}>
              <Ionicons name="warning" size={18} color={COLORS.red} />
              <Text style={[styles.alertText, { color: COLORS.red }]}>
                {hero.reaction_type.toUpperCase()} reaction noted
              </Text>
            </View>
          ) : (
            <View style={styles.alertBox}>
              <Ionicons name="information-circle" size={18} color={COLORS.charcoal70} />
              <Text style={styles.alertText}>
                {stats?.allergens_tracked ?? 0} allergens tracked · {stats?.total_meals ?? 0} total meals
              </Text>
            </View>
          )}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Today's meals</Text>
          <TouchableOpacity onPress={() => router.push('/allergens')} testID="home-allergens-link">
            <Text style={styles.sectionLink}>Allergens ›</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator color={COLORS.red} style={{ marginTop: 24 }} />
        ) : logs.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>🍼</Text>
            <Text style={styles.emptyTitle}>No meals logged</Text>
            <Text style={styles.emptyText}>Tap the red + button below to log one</Text>
          </View>
        ) : (
          logs.map((log) => <MealCard key={log.id} log={log} onPress={() => {}} />)
        )}

        {/* Articles */}
        <View style={[styles.sectionHeader, { marginTop: SPACING.lg }]}>
          <View>
            <Text style={styles.sectionLabelSmall}>LEARN</Text>
            <Text style={styles.sectionTitle}>Guides for new parents</Text>
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.articlesScroll}
          contentContainerStyle={styles.articlesRow}
        >
          {ARTICLES.map((a) => (
            <TouchableOpacity
              key={a.id}
              testID={`article-${a.id}`}
              onPress={() => router.push(`/article/${a.id}`)}
              activeOpacity={0.9}
              style={styles.articleCard}
            >
              <Image source={{ uri: a.cover }} style={styles.articleImg} />
              <View style={styles.articleOverlay} />
              <View style={styles.articleTag}>
                <Text style={styles.articleTagText}>{a.tag}</Text>
              </View>
              <View style={styles.articleFooter}>
                <View style={styles.articleEmoji}><Text style={{ fontSize: 22 }}>{a.emoji}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.articleTitle} numberOfLines={2}>{a.title}</Text>
                  <Text style={styles.articleReadTime}>{a.readTime} READ</Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={{ height: 140 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function BentoCard({ title, value, icon }: { title: string; value: string; icon: keyof typeof Ionicons.glyphMap }) {
  return (
    <View style={styles.bento}>
      <View style={styles.bentoIcon}>
        <Ionicons name={icon} size={14} color={COLORS.red} />
      </View>
      <Text style={styles.bentoTitle}>{title}</Text>
      <Text style={styles.bentoValue} numberOfLines={1}>{value}</Text>
    </View>
  );
}

function MealCard({ log, onPress }: { log: MealLog; onPress: () => void }) {
  const hasAllergen = log.foods.some(f => f.is_common_allergen);
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={styles.mealCard} testID={`meal-card-${log.id}`}>
      <View style={[styles.mealIcon, { backgroundColor: hasAllergen ? COLORS.redLight : COLORS.sageLight }]}>
        <Text style={styles.mealEmoji}>{log.foods[0]?.emoji ?? '🍽️'}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.mealTitle} numberOfLines={1}>
          {log.foods.map((f) => f.name).join(', ') || 'Meal'}
        </Text>
        <Text style={styles.mealSub}>
          {format(parseISO(log.timestamp), 'h:mm a')} · {log.portion_size} · {log.texture}
        </Text>
      </View>
      <View style={[styles.checkBtn, hasAllergen ? { backgroundColor: COLORS.red } : null]}>
        <Ionicons name={hasAllergen ? 'alert' : 'checkmark'} size={18} color={hasAllergen ? COLORS.white : COLORS.charcoal} />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.offWhite },
  content: { padding: SPACING.lg, paddingTop: SPACING.md },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: SPACING.lg, marginTop: SPACING.sm,
  },
  greetingLabel: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 2, color: COLORS.sage },
  greetingName: { fontFamily: FONT.black, fontSize: 30, color: COLORS.charcoal, marginTop: 4, letterSpacing: -0.5 },
  avatarWrap: { width: 48, height: 48 },
  avatar: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.charcoal,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: COLORS.white,
  },
  avatarInitial: { fontFamily: FONT.black, fontSize: 18, color: COLORS.white },
  avatarBadge: {
    position: 'absolute', right: -2, bottom: -2, width: 16, height: 16,
    borderRadius: 8, backgroundColor: COLORS.red, borderWidth: 2, borderColor: COLORS.offWhite,
  },
  daysRow: { gap: 10, paddingVertical: 4 },
  dayInactive: {
    width: 56, height: 56, borderRadius: 16,
    backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderSage,
    alignItems: 'center', justifyContent: 'center',
  },
  dayInactiveDay: { fontFamily: FONT.bold, fontSize: 9, color: COLORS.sage, letterSpacing: 1 },
  dayInactiveNum: { fontFamily: FONT.black, fontSize: 18, color: COLORS.charcoal, marginTop: 2 },
  dayActive: {
    width: 160, height: 56, borderRadius: 28,
    backgroundColor: COLORS.charcoal,
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8,
  },
  dayActiveBadge: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.red,
    alignItems: 'center', justifyContent: 'center',
  },
  dayActiveNum: { fontFamily: FONT.black, fontSize: 16, color: COLORS.white },
  dayActiveLabel: { fontFamily: FONT.bold, fontSize: 10, color: COLORS.sage, letterSpacing: 1.5 },
  dayActiveMon: { fontFamily: FONT.black, fontSize: 14, color: COLORS.white, marginTop: 2 },

  heroCard: {
    backgroundColor: COLORS.white, borderRadius: RADII.main, padding: SPACING.lg,
    borderWidth: 1, borderColor: COLORS.borderSage, marginBottom: SPACING.lg,
    overflow: 'hidden', ...SHADOW.soft,
  },
  heroBlob: {
    position: 'absolute', top: -30, right: -30, width: 160, height: 160, borderRadius: 80,
    backgroundColor: COLORS.sageLight,
  },
  heroHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md },
  iconHolder: {
    width: 64, height: 64, borderRadius: 20, backgroundColor: COLORS.offWhite,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: COLORS.borderSage,
  },
  iconEmoji: { fontSize: 32 },
  heroBadge: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999,
    backgroundColor: COLORS.charcoal,
  },
  heroBadgeText: { fontFamily: FONT.black, fontSize: 10, color: COLORS.white, letterSpacing: 1 },
  heroLabel: { fontFamily: FONT.bold, fontSize: 10, color: COLORS.sage, letterSpacing: 2 },
  heroTitle: { fontFamily: FONT.black, fontSize: 22, color: COLORS.charcoal, marginTop: 4, marginBottom: SPACING.md, lineHeight: 28 },
  bentoRow: { flexDirection: 'row', gap: 12, marginBottom: SPACING.md },
  bento: {
    flex: 1, backgroundColor: COLORS.glass, borderRadius: 16, padding: 12,
    borderWidth: 1, borderColor: COLORS.borderSage,
  },
  bentoIcon: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: COLORS.redLight,
    alignItems: 'center', justifyContent: 'center', marginBottom: 6,
  },
  bentoTitle: { fontFamily: FONT.bold, fontSize: 10, color: COLORS.sage, letterSpacing: 1.5 },
  bentoValue: { fontFamily: FONT.black, fontSize: 14, color: COLORS.charcoal, marginTop: 2, textTransform: 'capitalize' },

  alertBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: COLORS.sageLight, borderRadius: 16, padding: 12,
  },
  alertText: { fontFamily: FONT.bold, fontSize: 12, color: COLORS.charcoal70, flex: 1 },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontFamily: FONT.black, fontSize: 20, color: COLORS.charcoal },
  sectionLink: { fontFamily: FONT.bold, fontSize: 13, color: COLORS.red },

  empty: {
    alignItems: 'center', padding: SPACING.xl, backgroundColor: COLORS.white,
    borderRadius: RADII.nested, borderWidth: 1, borderColor: COLORS.borderSage,
  },
  emptyEmoji: { fontSize: 48, marginBottom: 8 },
  emptyTitle: { fontFamily: FONT.black, fontSize: 16, color: COLORS.charcoal },
  emptyText: { fontFamily: FONT.semibold, fontSize: 13, color: COLORS.charcoal70, marginTop: 4 },

  mealCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: COLORS.white, borderRadius: RADII.nested, padding: 12,
    borderWidth: 1, borderColor: COLORS.borderSage, marginBottom: 10,
  },
  mealIcon: {
    width: 56, height: 56, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center',
  },
  mealEmoji: { fontSize: 28 },
  mealTitle: { fontFamily: FONT.black, fontSize: 16, color: COLORS.charcoal },
  mealSub: { fontFamily: FONT.semibold, fontSize: 12, color: COLORS.charcoal70, marginTop: 2, textTransform: 'capitalize' },
  checkBtn: {
    width: 40, height: 40, borderRadius: 20,
    borderWidth: 1, borderColor: COLORS.borderSage,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: COLORS.offWhite,
  },

  sectionLabelSmall: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 2, color: COLORS.sage },
  articlesScroll: { marginHorizontal: -SPACING.lg, flexGrow: 0, flexShrink: 0 },
  articlesRow: { paddingHorizontal: SPACING.lg, gap: 12 },
  articleCard: {
    width: 260, height: 200, borderRadius: RADII.main, overflow: 'hidden',
    backgroundColor: COLORS.sageLight, position: 'relative',
  },
  articleImg: { width: '100%', height: '100%' },
  articleOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(23,30,25,0.35)' },
  articleTag: {
    position: 'absolute', top: 14, left: 14,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: COLORS.red,
  },
  articleTagText: { fontFamily: FONT.black, fontSize: 9, color: COLORS.white, letterSpacing: 1.2 },
  articleFooter: {
    position: 'absolute', left: 12, right: 12, bottom: 12,
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: COLORS.glass, borderRadius: RADII.nested, padding: 10,
  },
  articleEmoji: {
    width: 40, height: 40, borderRadius: 14, backgroundColor: COLORS.white,
    alignItems: 'center', justifyContent: 'center',
  },
  articleTitle: { fontFamily: FONT.black, fontSize: 13, color: COLORS.charcoal, lineHeight: 17 },
  articleReadTime: { fontFamily: FONT.bold, fontSize: 9, color: COLORS.charcoal70, letterSpacing: 1, marginTop: 3 },
});
