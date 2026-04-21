import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput, Alert, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, Food } from '../src/lib/api';
import { useAuth } from '../src/context/AuthContext';
import { MEAL_SLOTS } from '../src/lib/mealSlots';
import { COLORS, RADII, FONT, SPACING, SHADOW } from '../src/lib/theme';

const PORTIONS = ['small', 'medium', 'large'];
const TEXTURES = ['puree', 'mashed', 'soft', 'finger'];
const REACTIONS: { key: string; emoji: string; label: string }[] = [
  { key: 'none', emoji: '😊', label: 'None' },
  { key: 'mild', emoji: '😐', label: 'Mild' },
  { key: 'moderate', emoji: '😣', label: 'Moderate' },
  { key: 'severe', emoji: '🚨', label: 'Severe' },
];

export default function LogMealScreen() {
  const { slot: initialSlot } = useLocalSearchParams<{ slot?: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [foods, setFoods] = useState<Food[]>([]);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [slot, setSlot] = useState(initialSlot ?? MEAL_SLOTS[1].key);
  const [portion, setPortion] = useState('medium');
  const [texture, setTexture] = useState('soft');
  const [reaction, setReaction] = useState('none');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [ageFilter, setAgeFilter] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get<Food[]>('/foods');
        setFoods(data);
      } finally { setLoading(false); }
    })();
  }, []);

  const babyAge = user?.baby_age_months ?? 9;
  const filtered = useMemo(() => {
    let list = foods;
    if (ageFilter) list = list.filter(f => f.age_ready_months <= babyAge);
    const q = query.toLowerCase();
    if (q) list = list.filter(f => f.name.toLowerCase().includes(q));
    return list;
  }, [foods, query, ageFilter, babyAge]);

  const toggle = (id: string) => setSelected(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]);
  const selectedFoods = foods.filter(f => selected.includes(f.id));
  const hasAllergen = selectedFoods.some(f => f.is_common_allergen);

  const submit = async () => {
    if (selected.length === 0) { Alert.alert('Select food', 'Pick at least one food to log'); return; }
    setSubmitting(true);
    try {
      await api.post('/meal-logs', {
        meal_slot: slot, portion_size: portion, texture, reaction_type: reaction,
        notes, food_ids: selected,
      });
      router.back();
    } catch { Alert.alert('Error', 'Failed to log meal'); }
    finally { setSubmitting(false); }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn} testID="log-close-btn">
            <Ionicons name="close" size={22} color={COLORS.charcoal} />
          </TouchableOpacity>
          <Text style={styles.title}>Log Meal</Text>
          <View style={{ width: 44 }} />
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {/* Meal slot */}
          <Text style={styles.sectionLabel}>MEAL SLOT</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={styles.slotRow}>
            {MEAL_SLOTS.map(s => {
              const on = slot === s.key;
              return (
                <TouchableOpacity
                  key={s.key}
                  testID={`log-slot-${s.key}`}
                  onPress={() => setSlot(s.key)}
                  activeOpacity={0.85}
                  style={[styles.slotChip, on && styles.slotChipOn]}
                >
                  <Text style={{ fontSize: 20 }}>{s.emoji}</Text>
                  <View>
                    <Text style={[styles.slotTime, on && { color: COLORS.sage }]}>{s.time}</Text>
                    <Text style={[styles.slotText, on && { color: COLORS.white }]}>{s.label}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {selectedFoods.length > 0 && (
            <View style={styles.chipsRow}>
              {selectedFoods.map(f => (
                <View key={f.id} style={styles.chip}>
                  <Text style={styles.chipText}>{f.emoji} {f.name}</Text>
                  <TouchableOpacity onPress={() => toggle(f.id)}><Ionicons name="close" size={14} color={COLORS.charcoal70} /></TouchableOpacity>
                </View>
              ))}
            </View>
          )}

          {/* Search + age filter */}
          <View style={styles.sectionRow}>
            <Text style={styles.sectionLabel}>PICK FOODS</Text>
            <TouchableOpacity onPress={() => setAgeFilter(v => !v)} style={styles.filterToggle} testID="log-age-filter">
              <Ionicons name={ageFilter ? 'checkmark-circle' : 'ellipse-outline'} size={14} color={ageFilter ? COLORS.red : COLORS.charcoal70} />
              <Text style={styles.filterText}>{babyAge}m+ ready only</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.searchWrap}>
            <Ionicons name="search" size={16} color={COLORS.charcoal70} />
            <TextInput testID="log-search-input" placeholder="Search foods..." placeholderTextColor={COLORS.charcoal30} value={query} onChangeText={setQuery} style={styles.searchInput} />
          </View>

          {loading ? (
            <ActivityIndicator color={COLORS.red} style={{ marginVertical: 20 }} />
          ) : (
            <View style={{ gap: 8 }}>
              {filtered.slice(0, 20).map(f => {
                const on = selected.includes(f.id);
                return (
                  <TouchableOpacity key={f.id} testID={`log-pick-${f.id}`} onPress={() => toggle(f.id)} activeOpacity={0.85} style={[styles.foodRow, on && styles.foodRowOn]}>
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

          {/* Portion */}
          <Text style={[styles.sectionLabel, { marginTop: 20 }]}>PORTION</Text>
          <View style={styles.pillRow}>
            {PORTIONS.map(p => (
              <TouchableOpacity key={p} testID={`portion-${p}`} onPress={() => setPortion(p)} style={[styles.pill, portion === p && styles.pillOn]} activeOpacity={0.8}>
                <Text style={[styles.pillText, portion === p && styles.pillTextOn]}>{p}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Texture */}
          <Text style={[styles.sectionLabel, { marginTop: 20 }]}>TEXTURE</Text>
          <View style={styles.pillRow}>
            {TEXTURES.map(p => (
              <TouchableOpacity key={p} testID={`texture-${p}`} onPress={() => setTexture(p)} style={[styles.pill, texture === p && styles.pillOn]} activeOpacity={0.8}>
                <Text style={[styles.pillText, texture === p && styles.pillTextOn]}>{p}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Reaction */}
          <Text style={[styles.sectionLabel, { marginTop: 20 }]}>REACTION</Text>
          <View style={styles.pillRow}>
            {REACTIONS.map(r => (
              <TouchableOpacity key={r.key} testID={`reaction-${r.key}`} onPress={() => setReaction(r.key)} style={[styles.reaction, reaction === r.key && (r.key === 'none' ? styles.reactionOnSage : styles.reactionOn)]} activeOpacity={0.8}>
                <Text style={{ fontSize: 22 }}>{r.emoji}</Text>
                <Text style={[styles.reactionText, reaction === r.key && { color: r.key === 'none' ? COLORS.charcoal : COLORS.white }]}>{r.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.sectionLabel, { marginTop: 20 }]}>NOTES</Text>
          <TextInput testID="log-notes-input" placeholder="Anything to remember..." placeholderTextColor={COLORS.charcoal30} value={notes} onChangeText={setNotes} multiline style={styles.notes} />

          {hasAllergen ? (
            <View style={styles.warnCard}>
              <Ionicons name="warning" size={18} color={COLORS.red} />
              <Text style={styles.warnText}>Contains common allergens. Watch for reactions for 2–3 hours.</Text>
            </View>
          ) : null}

          <TouchableOpacity testID="log-submit-btn" onPress={submit} activeOpacity={0.85} style={[styles.submit, submitting && { opacity: 0.7 }]} disabled={submitting}>
            {submitting ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.submitText}>Save meal log</Text>}
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.offWhite },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md },
  closeBtn: { width: 44, height: 44, borderRadius: 16, backgroundColor: COLORS.white, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.borderSage },
  title: { fontFamily: FONT.black, fontSize: 22, color: COLORS.charcoal },
  content: { paddingHorizontal: SPACING.lg },

  sectionLabel: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 2, color: COLORS.sage, marginBottom: 10 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 },

  slotRow: { gap: 8, paddingBottom: 8 },
  slotChip: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderSage },
  slotChipOn: { backgroundColor: COLORS.charcoal, borderColor: COLORS.charcoal },
  slotTime: { fontFamily: FONT.bold, fontSize: 9, color: COLORS.charcoal70, letterSpacing: 1 },
  slotText: { fontFamily: FONT.black, fontSize: 12, color: COLORS.charcoal, marginTop: 1 },

  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10, marginBottom: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: COLORS.charcoal },
  chipText: { fontFamily: FONT.bold, fontSize: 12, color: COLORS.white },

  filterToggle: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderSage },
  filterText: { fontFamily: FONT.bold, fontSize: 10, color: COLORS.charcoal70, letterSpacing: 0.5 },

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

  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderSage },
  pillOn: { backgroundColor: COLORS.charcoal, borderColor: COLORS.charcoal },
  pillText: { fontFamily: FONT.bold, fontSize: 12, color: COLORS.charcoal70, textTransform: 'capitalize' },
  pillTextOn: { color: COLORS.white },

  reaction: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderSage },
  reactionOn: { backgroundColor: COLORS.red, borderColor: COLORS.red },
  reactionOnSage: { backgroundColor: COLORS.sage, borderColor: COLORS.sage },
  reactionText: { fontFamily: FONT.bold, fontSize: 12, color: COLORS.charcoal70 },

  notes: { backgroundColor: COLORS.white, borderRadius: RADII.nested, padding: 14, minHeight: 80, fontFamily: FONT.semibold, fontSize: 14, color: COLORS.charcoal, textAlignVertical: 'top', borderWidth: 1, borderColor: COLORS.borderSage },

  warnCard: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14, borderRadius: RADII.nested, backgroundColor: COLORS.redLight, marginTop: SPACING.md, borderWidth: 1, borderColor: COLORS.red },
  warnText: { fontFamily: FONT.bold, fontSize: 12, color: COLORS.red, flex: 1 },

  submit: { backgroundColor: COLORS.red, borderRadius: RADII.pill, paddingVertical: 16, alignItems: 'center', marginTop: SPACING.lg, ...SHADOW.red },
  submitText: { fontFamily: FONT.black, fontSize: 15, color: COLORS.white, letterSpacing: 0.5 },
});
