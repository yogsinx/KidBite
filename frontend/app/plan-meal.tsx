import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { format, parseISO } from 'date-fns';
import { api, Food } from '../src/lib/api';
import { COLORS, RADII, FONT, SPACING, SHADOW } from '../src/lib/theme';

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'];

export default function PlanMealScreen() {
  const { date } = useLocalSearchParams<{ date?: string }>();
  const router = useRouter();
  const [foods, setFoods] = useState<Food[]>([]);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [mealType, setMealType] = useState('breakfast');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get<Food[]>('/foods');
        setFoods(data);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return q ? foods.filter(f => f.name.toLowerCase().includes(q)) : foods;
  }, [foods, query]);

  const toggle = (id: string) => setSelected(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]);

  const submit = async () => {
    if (!date) return;
    if (selected.length === 0) {
      Alert.alert('Select food', 'Pick at least one food');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/meal-plans', {
        scheduled_date: date, meal_type: mealType, notes, food_ids: selected,
      });
      router.back();
    } catch {
      Alert.alert('Error', 'Failed to save plan');
    } finally {
      setSubmitting(false);
    }
  };

  const dateLabel = date ? format(parseISO(date), 'EEE, MMM d') : '';

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn} testID="plan-close-btn">
          <Ionicons name="close" size={22} color={COLORS.charcoal} />
        </TouchableOpacity>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.smallLabel}>SCHEDULE · {dateLabel}</Text>
          <Text style={styles.title}>Plan a meal</Text>
        </View>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.sectionLabel}>MEAL</Text>
        <View style={styles.pillRow}>
          {MEAL_TYPES.map(m => (
            <TouchableOpacity
              key={m}
              testID={`meal-type-${m}`}
              onPress={() => setMealType(m)}
              style={[styles.pill, mealType === m && styles.pillOn]}
              activeOpacity={0.8}
            >
              <Text style={[styles.pillText, mealType === m && styles.pillTextOn]}>{m}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.sectionLabel, { marginTop: 20 }]}>PICK FOODS</Text>
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={16} color={COLORS.charcoal70} />
          <TextInput
            testID="plan-search-input"
            placeholder="Search foods..."
            placeholderTextColor={COLORS.charcoal30}
            value={query}
            onChangeText={setQuery}
            style={styles.searchInput}
          />
        </View>

        {loading ? (
          <ActivityIndicator color={COLORS.red} style={{ marginVertical: 20 }} />
        ) : (
          <View style={{ gap: 8 }}>
            {filtered.slice(0, 20).map(f => {
              const on = selected.includes(f.id);
              return (
                <TouchableOpacity
                  key={f.id}
                  testID={`plan-pick-${f.id}`}
                  onPress={() => toggle(f.id)}
                  activeOpacity={0.85}
                  style={[styles.foodRow, on && styles.foodRowOn]}
                >
                  <View style={[styles.foodIcon, { backgroundColor: f.is_common_allergen ? COLORS.redLight : COLORS.sageLight }]}>
                    <Text style={styles.foodEmoji}>{f.emoji}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.foodName}>{f.name}</Text>
                    <Text style={styles.foodSub}>{f.category} · {f.age_ready_months}m+</Text>
                  </View>
                  <View style={[styles.check, on && styles.checkOn]}>
                    {on ? <Ionicons name="checkmark" size={16} color={COLORS.white} /> : null}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <Text style={[styles.sectionLabel, { marginTop: 20 }]}>NOTES</Text>
        <TextInput
          testID="plan-notes-input"
          placeholder="Optional notes"
          placeholderTextColor={COLORS.charcoal30}
          value={notes}
          onChangeText={setNotes}
          style={styles.notes}
        />

        <TouchableOpacity
          testID="plan-submit-btn"
          onPress={submit}
          activeOpacity={0.85}
          disabled={submitting}
          style={[styles.submit, submitting && { opacity: 0.7 }]}
        >
          {submitting ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.submitText}>Schedule meal</Text>}
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.offWhite },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SPACING.lg, paddingTop: SPACING.md, paddingBottom: SPACING.md },
  closeBtn: { width: 44, height: 44, borderRadius: 16, backgroundColor: COLORS.white, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.borderSage },
  smallLabel: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 1.5, color: COLORS.sage },
  title: { fontFamily: FONT.black, fontSize: 20, color: COLORS.charcoal, marginTop: 2 },

  content: { paddingHorizontal: SPACING.lg },
  sectionLabel: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 2, color: COLORS.sage, marginBottom: 10 },

  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderSage },
  pillOn: { backgroundColor: COLORS.charcoal, borderColor: COLORS.charcoal },
  pillText: { fontFamily: FONT.bold, fontSize: 12, color: COLORS.charcoal70, textTransform: 'capitalize' },
  pillTextOn: { color: COLORS.white },

  searchWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: COLORS.white, borderRadius: RADII.nested, paddingHorizontal: 16, paddingVertical: 12, borderWidth: 1, borderColor: COLORS.borderSage, marginBottom: 10 },
  searchInput: { flex: 1, fontFamily: FONT.semibold, fontSize: 14, color: COLORS.charcoal, paddingVertical: 0 },

  foodRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: COLORS.white, borderRadius: RADII.nested, padding: 10, borderWidth: 1, borderColor: COLORS.borderSage },
  foodRowOn: { borderColor: COLORS.red, backgroundColor: COLORS.redLight },
  foodIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  foodEmoji: { fontSize: 24 },
  foodName: { fontFamily: FONT.black, fontSize: 14, color: COLORS.charcoal },
  foodSub: { fontFamily: FONT.semibold, fontSize: 11, color: COLORS.charcoal70, marginTop: 2 },
  check: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: COLORS.borderSageStrong, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: COLORS.red, borderColor: COLORS.red },

  notes: { backgroundColor: COLORS.white, borderRadius: RADII.nested, padding: 14, minHeight: 60, fontFamily: FONT.semibold, fontSize: 14, color: COLORS.charcoal, textAlignVertical: 'top', borderWidth: 1, borderColor: COLORS.borderSage },

  submit: { backgroundColor: COLORS.red, borderRadius: RADII.pill, paddingVertical: 16, alignItems: 'center', marginTop: SPACING.lg, ...SHADOW.red },
  submitText: { fontFamily: FONT.black, fontSize: 15, color: COLORS.white, letterSpacing: 0.5 },
});
