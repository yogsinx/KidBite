import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { COLORS, RADII, FONT, SPACING, SHADOW } from '../src/lib/theme';

export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async () => {
    setError(null);
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (e: any) {
      setError(e.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.logoRow}>
            <View style={styles.logoBadge}><Text style={styles.logoEmoji}>🍼</Text></View>
            <Text style={styles.brand}>BabyBites</Text>
          </View>

          <View style={styles.heroCard}>
            <Text style={styles.label}>Welcome back</Text>
            <Text style={styles.title}>Sign in to track{'\n'}your little one's meals.</Text>

            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Email</Text>
              <TextInput
                testID="login-email-input"
                value={email}
                onChangeText={setEmail}
                placeholder="parent@example.com"
                placeholderTextColor={COLORS.charcoal30}
                autoCapitalize="none"
                keyboardType="email-address"
                style={styles.input}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Password</Text>
              <TextInput
                testID="login-password-input"
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor={COLORS.charcoal30}
                secureTextEntry
                style={styles.input}
              />
            </View>

            {error ? <Text testID="login-error" style={styles.error}>{error}</Text> : null}

            <TouchableOpacity
              testID="login-submit-button"
              onPress={onSubmit}
              style={styles.primaryBtn}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.primaryBtnText}>Sign in</Text>}
            </TouchableOpacity>

            <View style={styles.footerRow}>
              <Text style={styles.footerText}>New parent?</Text>
              <Link href="/register" asChild>
                <TouchableOpacity testID="go-to-register-button">
                  <Text style={styles.footerLink}> Create an account</Text>
                </TouchableOpacity>
              </Link>
            </View>
          </View>

          <View style={styles.hintCard}>
            <Text style={styles.hintLabel}>DEMO</Text>
            <Text style={styles.hintText}>admin@babybites.com · admin123</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.offWhite },
  content: { padding: SPACING.lg, paddingTop: SPACING.xl, flexGrow: 1 },
  logoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.xl, gap: 12 },
  logoBadge: {
    width: 56, height: 56, borderRadius: 20, backgroundColor: COLORS.charcoal,
    alignItems: 'center', justifyContent: 'center',
  },
  logoEmoji: { fontSize: 28 },
  brand: { fontFamily: FONT.black, fontSize: 28, color: COLORS.charcoal, letterSpacing: -0.5 },
  heroCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.main,
    padding: SPACING.lg + 4,
    borderWidth: 1,
    borderColor: COLORS.borderSage,
    ...SHADOW.soft,
  },
  label: { fontFamily: FONT.bold, fontSize: 10, color: COLORS.sage, letterSpacing: 2, textTransform: 'uppercase' },
  title: { fontFamily: FONT.black, fontSize: 28, color: COLORS.charcoal, marginTop: 6, marginBottom: SPACING.lg, lineHeight: 34 },
  field: { marginBottom: SPACING.md },
  fieldLabel: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 1.5, color: COLORS.charcoal70, textTransform: 'uppercase', marginBottom: 6 },
  input: {
    borderWidth: 1, borderColor: COLORS.borderSageStrong, borderRadius: RADII.nested,
    paddingHorizontal: 18, paddingVertical: 14,
    fontFamily: FONT.semibold, fontSize: 15, color: COLORS.charcoal,
    backgroundColor: COLORS.offWhite,
  },
  primaryBtn: {
    backgroundColor: COLORS.red, borderRadius: RADII.pill, paddingVertical: 16,
    alignItems: 'center', marginTop: SPACING.sm, ...SHADOW.red,
  },
  primaryBtnText: { fontFamily: FONT.black, fontSize: 15, color: COLORS.white, letterSpacing: 0.5 },
  error: { fontFamily: FONT.bold, fontSize: 13, color: COLORS.red, marginBottom: SPACING.sm },
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: SPACING.md },
  footerText: { fontFamily: FONT.semibold, fontSize: 13, color: COLORS.charcoal70 },
  footerLink: { fontFamily: FONT.black, fontSize: 13, color: COLORS.charcoal },
  hintCard: {
    marginTop: SPACING.lg, padding: SPACING.md, borderRadius: RADII.nested,
    backgroundColor: COLORS.sageLight, alignItems: 'center',
  },
  hintLabel: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 2, color: COLORS.charcoal70 },
  hintText: { fontFamily: FONT.bold, fontSize: 13, color: COLORS.charcoal, marginTop: 4 },
});
