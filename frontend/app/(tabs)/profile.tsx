import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { COLORS, RADII, FONT, SPACING, SHADOW } from '../../src/lib/theme';

export default function ProfileScreen() {
  const { user, logout, updateProfile } = useAuth();
  const router = useRouter();
  const [babyName, setBabyName] = useState(user?.baby_name ?? '');
  const [ageMonths, setAgeMonths] = useState(String(user?.baby_age_months ?? 6));
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const months = parseInt(ageMonths, 10);
      await updateProfile({ baby_name: babyName, baby_age_months: isNaN(months) ? 6 : months });
      Alert.alert('Saved', 'Profile updated');
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const onLogout = async () => {
    await logout();
    router.replace('/login');
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.label}>YOUR PROFILE</Text>
          <Text style={styles.title}>Settings</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.avatarRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarInit}>{(user?.baby_name ?? 'B')[0].toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.userEmail}>{user?.email}</Text>
              <Text style={styles.userMeta}>Role · {user?.role}</Text>
            </View>
          </View>

          <Field label="BABY'S NAME" value={babyName} onChangeText={setBabyName} testID="profile-babyname-input" />
          <Field label="AGE (MONTHS)" value={ageMonths} onChangeText={setAgeMonths} keyboardType="numeric" testID="profile-age-input" />

          <TouchableOpacity onPress={save} style={styles.primaryBtn} disabled={saving} activeOpacity={0.85} testID="profile-save-btn">
            <Text style={styles.primaryBtnText}>{saving ? 'Saving...' : 'Save changes'}</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity onPress={() => router.push('/allergens')} style={styles.linkCard} activeOpacity={0.85} testID="profile-allergens-link">
          <View style={[styles.linkIcon, { backgroundColor: COLORS.redLight }]}>
            <Ionicons name="shield-checkmark" size={22} color={COLORS.red} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.linkTitle}>Allergen Tracker</Text>
            <Text style={styles.linkSub}>Monitor reactions & severity</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={COLORS.sage} />
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push('/shopping')} style={styles.linkCard} activeOpacity={0.85} testID="profile-shopping-link">
          <View style={[styles.linkIcon, { backgroundColor: COLORS.sageLight }]}>
            <Ionicons name="basket" size={22} color={COLORS.charcoal} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.linkTitle}>Shopping List</Text>
            <Text style={styles.linkSub}>Aggregated from meal plans</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={COLORS.sage} />
        </TouchableOpacity>

        <TouchableOpacity onPress={onLogout} style={styles.logoutBtn} activeOpacity={0.85} testID="profile-logout-btn">
          <Ionicons name="log-out" size={18} color={COLORS.red} />
          <Text style={styles.logoutText}>Sign out</Text>
        </TouchableOpacity>

        <View style={{ height: 140 }} />
      </ScrollView>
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
  content: { padding: SPACING.lg },
  header: { marginTop: SPACING.sm, marginBottom: SPACING.lg },
  label: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 2, color: COLORS.sage },
  title: { fontFamily: FONT.black, fontSize: 30, color: COLORS.charcoal, marginTop: 4, letterSpacing: -0.5 },

  card: {
    backgroundColor: COLORS.white, borderRadius: RADII.main, padding: SPACING.lg,
    borderWidth: 1, borderColor: COLORS.borderSage, marginBottom: SPACING.md,
    ...SHADOW.soft,
  },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: SPACING.md },
  avatar: {
    width: 56, height: 56, borderRadius: 28, backgroundColor: COLORS.charcoal,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarInit: { fontFamily: FONT.black, fontSize: 22, color: COLORS.white },
  userEmail: { fontFamily: FONT.black, fontSize: 15, color: COLORS.charcoal },
  userMeta: { fontFamily: FONT.semibold, fontSize: 12, color: COLORS.charcoal70, marginTop: 2 },

  fieldLabel: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 1.5, color: COLORS.charcoal70, marginBottom: 6 },
  input: {
    borderWidth: 1, borderColor: COLORS.borderSageStrong, borderRadius: RADII.nested,
    paddingHorizontal: 18, paddingVertical: 14,
    fontFamily: FONT.semibold, fontSize: 15, color: COLORS.charcoal, backgroundColor: COLORS.offWhite,
  },
  primaryBtn: { backgroundColor: COLORS.red, borderRadius: RADII.pill, paddingVertical: 14, alignItems: 'center', marginTop: SPACING.sm, ...SHADOW.red },
  primaryBtnText: { fontFamily: FONT.black, fontSize: 14, color: COLORS.white, letterSpacing: 0.5 },

  linkCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 14, backgroundColor: COLORS.white, borderRadius: RADII.nested,
    borderWidth: 1, borderColor: COLORS.borderSage, marginBottom: 10,
  },
  linkIcon: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  linkTitle: { fontFamily: FONT.black, fontSize: 16, color: COLORS.charcoal },
  linkSub: { fontFamily: FONT.semibold, fontSize: 12, color: COLORS.charcoal70, marginTop: 2 },

  logoutBtn: {
    flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center',
    paddingVertical: 14, marginTop: SPACING.md,
    borderWidth: 1, borderColor: COLORS.borderSage, borderRadius: RADII.pill,
    backgroundColor: COLORS.white,
  },
  logoutText: { fontFamily: FONT.black, fontSize: 13, color: COLORS.red, letterSpacing: 0.5 },
});
