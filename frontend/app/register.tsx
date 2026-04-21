import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link, useRouter } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { COLORS, RADII, FONT, SPACING, SHADOW } from '../src/lib/theme';

export default function RegisterScreen() {
  const { register } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [babyName, setBabyName] = useState('');
  const [ageMonths, setAgeMonths] = useState('9');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async () => {
    setError(null);
    const months = parseInt(ageMonths, 10);
    if (isNaN(months)) {
      setError('Baby age must be a number');
      return;
    }
    setLoading(true);
    try {
      await register({
        email: email.trim(),
        password,
        baby_name: babyName.trim() || 'Baby',
        baby_age_months: months,
      });
    } catch (e: any) {
      setError(e.message || 'Register failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.logoRow}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} testID="register-back-button">
              <Text style={styles.backText}>←</Text>
            </TouchableOpacity>
            <Text style={styles.brand}>Create account</Text>
          </View>

          <View style={styles.heroCard}>
            <Text style={styles.label}>Hello parent</Text>
            <Text style={styles.title}>Let's get you{'\n'}started with BabyBites.</Text>

            <Input testID="register-babyname-input" label="Baby's name" value={babyName} onChangeText={setBabyName} placeholder="Luna" />
            <Input testID="register-age-input" label="Age (months)" value={ageMonths} onChangeText={setAgeMonths} placeholder="9" keyboardType="numeric" />
            <Input testID="register-email-input" label="Email" value={email} onChangeText={setEmail} placeholder="parent@example.com" autoCapitalize="none" keyboardType="email-address" />
            <Input testID="register-password-input" label="Password (min 6)" value={password} onChangeText={setPassword} placeholder="••••••••" secureTextEntry />

            {error ? <Text testID="register-error" style={styles.error}>{error}</Text> : null}

            <TouchableOpacity testID="register-submit-button" onPress={onSubmit} style={styles.primaryBtn} disabled={loading} activeOpacity={0.85}>
              {loading ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.primaryBtnText}>Create account</Text>}
            </TouchableOpacity>

            <View style={styles.footerRow}>
              <Text style={styles.footerText}>Have an account?</Text>
              <Link href="/login" asChild>
                <TouchableOpacity testID="go-to-login-button">
                  <Text style={styles.footerLink}> Sign in</Text>
                </TouchableOpacity>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Input(props: any) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{props.label}</Text>
      <TextInput
        {...props}
        placeholderTextColor={COLORS.charcoal30}
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.offWhite },
  content: { padding: SPACING.lg, paddingTop: SPACING.lg, flexGrow: 1 },
  logoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.lg, gap: 12 },
  backBtn: {
    width: 48, height: 48, borderRadius: 16, backgroundColor: COLORS.white,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.borderSage,
  },
  backText: { fontSize: 22, color: COLORS.charcoal, fontFamily: FONT.black },
  brand: { fontFamily: FONT.black, fontSize: 22, color: COLORS.charcoal, letterSpacing: -0.5 },
  heroCard: {
    backgroundColor: COLORS.white, borderRadius: RADII.main, padding: SPACING.lg + 4,
    borderWidth: 1, borderColor: COLORS.borderSage, ...SHADOW.soft,
  },
  label: { fontFamily: FONT.bold, fontSize: 10, color: COLORS.sage, letterSpacing: 2, textTransform: 'uppercase' },
  title: { fontFamily: FONT.black, fontSize: 26, color: COLORS.charcoal, marginTop: 6, marginBottom: SPACING.lg, lineHeight: 32 },
  field: { marginBottom: SPACING.md },
  fieldLabel: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 1.5, color: COLORS.charcoal70, textTransform: 'uppercase', marginBottom: 6 },
  input: {
    borderWidth: 1, borderColor: COLORS.borderSageStrong, borderRadius: RADII.nested,
    paddingHorizontal: 18, paddingVertical: 14,
    fontFamily: FONT.semibold, fontSize: 15, color: COLORS.charcoal, backgroundColor: COLORS.offWhite,
  },
  primaryBtn: { backgroundColor: COLORS.red, borderRadius: RADII.pill, paddingVertical: 16, alignItems: 'center', marginTop: SPACING.sm, ...SHADOW.red },
  primaryBtnText: { fontFamily: FONT.black, fontSize: 15, color: COLORS.white, letterSpacing: 0.5 },
  error: { fontFamily: FONT.bold, fontSize: 13, color: COLORS.red, marginBottom: SPACING.sm },
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: SPACING.md },
  footerText: { fontFamily: FONT.semibold, fontSize: 13, color: COLORS.charcoal70 },
  footerLink: { fontFamily: FONT.black, fontSize: 13, color: COLORS.charcoal },
});
