import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput, Alert, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../src/context/AuthContext';
import { COLORS, RADII, FONT, SPACING, SHADOW } from '../src/lib/theme';

const ALLERGEN_OPTIONS = [
  { id: 'food-peanut', label: 'Peanut', emoji: '🥜' },
  { id: 'food-egg', label: 'Egg', emoji: '🥚' },
  { id: 'food-cow-milk', label: 'Dairy', emoji: '🥛' },
  { id: 'food-fish-salmon', label: 'Fish', emoji: '🐟' },
  { id: 'food-shrimp', label: 'Shellfish', emoji: '🦐' },
  { id: 'food-wheat', label: 'Wheat', emoji: '🌾' },
  { id: 'food-soy', label: 'Soy', emoji: '🫛' },
  { id: 'food-sesame', label: 'Sesame', emoji: '🌰' },
  { id: 'food-cashew', label: 'Tree nut', emoji: '🥜' },
];

export default function ProfileScreen() {
  const { user, logout, updateProfile } = useAuth();
  const router = useRouter();
  const [babyName, setBabyName] = useState(user?.baby_name ?? '');
  const [ageMonths, setAgeMonths] = useState(String(user?.baby_age_months ?? 6));
  const [parentEmail, setParentEmail] = useState(user?.parent_email ?? '');
  const [parentPhone, setParentPhone] = useState(user?.parent_phone ?? '');
  const [allergens, setAllergens] = useState<string[]>(user?.known_allergens ?? []);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const months = parseInt(ageMonths, 10);
      await updateProfile({
        baby_name: babyName,
        baby_age_months: isNaN(months) ? 6 : months,
        parent_email: parentEmail,
        parent_phone: parentPhone,
        known_allergens: allergens,
      } as any);
      Alert.alert('Saved', 'Profile updated');
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const onLogout = async () => { await logout(); router.replace('/login'); };
  const toggleAllergen = (id: string) => setAllergens(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]);

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn} testID="profile-back-btn">
            <Ionicons name="chevron-back" size={22} color={COLORS.charcoal} />
          </TouchableOpacity>
          <Text style={styles.title}>Profile</Text>
          <View style={{ width: 44 }} />
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <View style={styles.avatarRow}>
              <View style={styles.avatar}><Text style={styles.avatarInit}>{(user?.baby_name ?? 'B')[0].toUpperCase()}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.userEmail}>{user?.email}</Text>
                <Text style={styles.userMeta}>Role · {user?.role}</Text>
              </View>
            </View>

            <Field label="BABY'S NAME" value={babyName} onChangeText={setBabyName} testID="profile-babyname-input" />
            <Field label="AGE (MONTHS)" value={ageMonths} onChangeText={setAgeMonths} keyboardType="numeric" testID="profile-age-input" />
            <Field label="PARENT EMAIL" value={parentEmail} onChangeText={setParentEmail} autoCapitalize="none" keyboardType="email-address" testID="profile-parent-email-input" />
            <Field label="PHONE" value={parentPhone} onChangeText={setParentPhone} keyboardType="phone-pad" testID="profile-phone-input" />

            <Text style={[styles.fieldLabel, { marginTop: 10 }]}>KNOWN ALLERGENS</Text>
            <View style={styles.chipsWrap}>
              {ALLERGEN_OPTIONS.map(a => {
                const on = allergens.includes(a.id);
                return (
                  <TouchableOpacity
                    key={a.id}
                    testID={`allergen-chip-${a.id}`}
                    onPress={() => toggleAllergen(a.id)}
                    style={[styles.chip, on && styles.chipOn]}
                    activeOpacity={0.85}
                  >
                    <Text style={{ fontSize: 14 }}>{a.emoji}</Text>
                    <Text style={[styles.chipText, on && styles.chipTextOn]}>{a.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity onPress={save} style={styles.primaryBtn} disabled={saving} activeOpacity={0.85} testID="profile-save-btn">
              {saving ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.primaryBtnText}>Save changes</Text>}
            </TouchableOpacity>
          </View>

          <TouchableOpacity onPress={() => router.push('/allergens')} style={styles.linkCard} activeOpacity={0.85}>
            <View style={[styles.linkIcon, { backgroundColor: COLORS.redLight }]}><Ionicons name="shield-checkmark" size={22} color={COLORS.red} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.linkTitle}>Allergen Tracker</Text>
              <Text style={styles.linkSub}>Monitor reactions & severity</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.sage} />
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.push('/shopping')} style={styles.linkCard} activeOpacity={0.85}>
            <View style={[styles.linkIcon, { backgroundColor: COLORS.sageLight }]}><Ionicons name="basket" size={22} color={COLORS.charcoal} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.linkTitle}>Shopping List</Text>
              <Text style={styles.linkSub}>Aggregated from meal plans</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.sage} />
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.push('/weekly-plan')} style={styles.linkCard} activeOpacity={0.85}>
            <View style={[styles.linkIcon, { backgroundColor: COLORS.sageLight }]}><Ionicons name="calendar" size={22} color={COLORS.charcoal} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.linkTitle}>Weekly diet plan</Text>
              <Text style={styles.linkSub}>Age-based meal template</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.sage} />
          </TouchableOpacity>

          <TouchableOpacity onPress={onLogout} style={styles.logoutBtn} activeOpacity={0.85} testID="profile-logout-btn">
            <Ionicons name="log-out" size={18} color={COLORS.red} />
            <Text style={styles.logoutText}>Sign out</Text>
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Field(props: any) {
  return (
    <View style={{ marginBottom: SPACING.md }}>
      <Text style={styles.fieldLabel}>{props.label}</Text>
      <TextInput {...props} style={styles.input} placeholderTextColor={COLORS.charcoal30} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.offWhite },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SPACING.lg, paddingTop: SPACING.md, paddingBottom: SPACING.md },
  closeBtn: { width: 44, height: 44, borderRadius: 16, backgroundColor: COLORS.white, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.borderSage },
  title: { fontFamily: FONT.black, fontSize: 22, color: COLORS.charcoal },
  content: { paddingHorizontal: SPACING.lg },

  card: { backgroundColor: COLORS.white, borderRadius: RADII.main, padding: SPACING.lg, borderWidth: 1, borderColor: COLORS.borderSage, marginBottom: SPACING.md, ...SHADOW.soft },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: SPACING.md },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: COLORS.charcoal, alignItems: 'center', justifyContent: 'center' },
  avatarInit: { fontFamily: FONT.black, fontSize: 22, color: COLORS.white },
  userEmail: { fontFamily: FONT.black, fontSize: 15, color: COLORS.charcoal },
  userMeta: { fontFamily: FONT.semibold, fontSize: 12, color: COLORS.charcoal70, marginTop: 2 },

  fieldLabel: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 1.5, color: COLORS.charcoal70, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: COLORS.borderSageStrong, borderRadius: RADII.nested, paddingHorizontal: 18, paddingVertical: 14, fontFamily: FONT.semibold, fontSize: 15, color: COLORS.charcoal, backgroundColor: COLORS.offWhite },

  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderSageStrong },
  chipOn: { backgroundColor: COLORS.red, borderColor: COLORS.red },
  chipText: { fontFamily: FONT.bold, fontSize: 12, color: COLORS.charcoal70 },
  chipTextOn: { color: COLORS.white },

  primaryBtn: { backgroundColor: COLORS.red, borderRadius: RADII.pill, paddingVertical: 14, alignItems: 'center', marginTop: SPACING.sm, ...SHADOW.red },
  primaryBtnText: { fontFamily: FONT.black, fontSize: 14, color: COLORS.white, letterSpacing: 0.5 },

  linkCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, backgroundColor: COLORS.white, borderRadius: RADII.nested, borderWidth: 1, borderColor: COLORS.borderSage, marginBottom: 10 },
  linkIcon: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  linkTitle: { fontFamily: FONT.black, fontSize: 16, color: COLORS.charcoal },
  linkSub: { fontFamily: FONT.semibold, fontSize: 12, color: COLORS.charcoal70, marginTop: 2 },

  logoutBtn: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingVertical: 14, marginTop: SPACING.md, borderWidth: 1, borderColor: COLORS.borderSage, borderRadius: RADII.pill, backgroundColor: COLORS.white },
  logoutText: { fontFamily: FONT.black, fontSize: 13, color: COLORS.red, letterSpacing: 0.5 },
});
