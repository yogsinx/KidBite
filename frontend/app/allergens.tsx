import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { format, parseISO } from 'date-fns';
import { api, AllergenEntry } from '../src/lib/api';
import { COLORS, RADII, FONT, SPACING, SHADOW } from '../src/lib/theme';

const SEVERITIES = [
  { key: 'none', label: 'None', color: COLORS.sage },
  { key: 'mild', label: 'Mild', color: '#e6a93a' },
  { key: 'moderate', label: 'Moderate', color: '#d66d1a' },
  { key: 'severe', label: 'Severe', color: COLORS.red },
];

export default function AllergensScreen() {
  const router = useRouter();
  const [items, setItems] = useState<AllergenEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get<AllergenEntry[]>('/allergen-tracker');
      setItems(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const updateSeverity = async (id: string, severity: string) => {
    try {
      await api.patch(`/allergen-tracker/${id}`, { reaction_severity: severity });
      setEditingId(null);
      await load();
    } catch {}
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} testID="allergens-back-btn">
          <Ionicons name="chevron-back" size={22} color={COLORS.charcoal} />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.label}>SAFETY</Text>
          <Text style={styles.title}>Allergen Tracker</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        <View style={styles.infoCard}>
          <View style={styles.iconBadge}>
            <Ionicons name="shield-checkmark" size={20} color={COLORS.red} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.infoTitle}>Track first introductions</Text>
            <Text style={styles.infoSub}>Each time you log a common allergen, we add it here. Tap to update severity.</Text>
          </View>
        </View>

        {loading ? (
          <ActivityIndicator color={COLORS.red} style={{ marginTop: 24 }} />
        ) : items.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>🛡️</Text>
            <Text style={styles.emptyTitle}>No allergens logged</Text>
            <Text style={styles.emptyText}>They appear as you log meals with foods like egg, peanut, dairy...</Text>
          </View>
        ) : (
          items.map((a) => {
            const sev = SEVERITIES.find(s => s.key === a.reaction_severity) ?? SEVERITIES[0];
            const open = editingId === a.id;
            return (
              <View key={a.id} style={styles.row} testID={`allergen-${a.id}`}>
                <View style={styles.rowIcon}>
                  <Text style={styles.rowEmoji}>{a.food?.emoji ?? '🥚'}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{a.food?.name ?? 'Food'}</Text>
                  <Text style={styles.rowSub}>
                    First: {format(parseISO(a.first_introduced_date), 'MMM d')} · {a.times_introduced}x
                  </Text>
                </View>
                <TouchableOpacity
                  testID={`allergen-sev-${a.id}`}
                  onPress={() => setEditingId(open ? null : a.id)}
                  style={[styles.sevPill, { backgroundColor: sev.color }]}
                  activeOpacity={0.85}
                >
                  <Text style={styles.sevText}>{sev.label.toUpperCase()}</Text>
                </TouchableOpacity>

                {open ? (
                  <View style={styles.sevPicker}>
                    {SEVERITIES.map(s => (
                      <TouchableOpacity
                        key={s.key}
                        testID={`allergen-set-${a.id}-${s.key}`}
                        onPress={() => updateSeverity(a.id, s.key)}
                        style={[styles.sevOption, { backgroundColor: s.color }]}
                      >
                        <Text style={styles.sevOptionText}>{s.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                ) : null}
              </View>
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
  title: { fontFamily: FONT.black, fontSize: 26, color: COLORS.charcoal, marginTop: 2, letterSpacing: -0.5 },

  list: { paddingHorizontal: SPACING.lg },
  infoCard: {
    flexDirection: 'row', gap: 12, alignItems: 'center',
    backgroundColor: COLORS.white, borderRadius: RADII.nested, padding: 14,
    borderWidth: 1, borderColor: COLORS.borderSage, marginBottom: SPACING.md,
  },
  iconBadge: { width: 44, height: 44, borderRadius: 14, backgroundColor: COLORS.redLight, alignItems: 'center', justifyContent: 'center' },
  infoTitle: { fontFamily: FONT.black, fontSize: 14, color: COLORS.charcoal },
  infoSub: { fontFamily: FONT.semibold, fontSize: 12, color: COLORS.charcoal70, marginTop: 2 },

  empty: { alignItems: 'center', padding: SPACING.xl, backgroundColor: COLORS.white, borderRadius: RADII.nested, borderWidth: 1, borderColor: COLORS.borderSage },
  emptyEmoji: { fontSize: 48, marginBottom: 8 },
  emptyTitle: { fontFamily: FONT.black, fontSize: 16, color: COLORS.charcoal },
  emptyText: { fontFamily: FONT.semibold, fontSize: 12, color: COLORS.charcoal70, marginTop: 6, textAlign: 'center' },

  row: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10,
    backgroundColor: COLORS.white, borderRadius: RADII.nested, padding: 12,
    borderWidth: 1, borderColor: COLORS.borderSage, marginBottom: 10,
  },
  rowIcon: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.sageLight },
  rowEmoji: { fontSize: 28 },
  rowTitle: { fontFamily: FONT.black, fontSize: 16, color: COLORS.charcoal },
  rowSub: { fontFamily: FONT.semibold, fontSize: 12, color: COLORS.charcoal70, marginTop: 2 },
  sevPill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  sevText: { fontFamily: FONT.black, fontSize: 10, color: COLORS.white, letterSpacing: 1 },
  sevPicker: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, width: '100%', marginTop: 8 },
  sevOption: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  sevOptionText: { fontFamily: FONT.black, fontSize: 11, color: COLORS.white },
});
