import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link, useRouter } from 'expo-router';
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

export default function RegisterScreen() {
  const { register } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [babyName, setBabyName] = useState('');
  const [ageMonths, setAgeMonths] = useState('9');
  const [parentPhone, setParentPhone] = useState('');
  const [allergens, setAllergens] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const next = () => {
    setError(null);
    if (step === 1) {
      if (!email.trim() || password.length < 6) { setError('Enter an email and a password (min 6).'); return; }
      setStep(2);
    } else if (step === 2) {
      const m = parseInt(ageMonths, 10);
      if (!babyName.trim() || isNaN(m)) { setError('Baby name and age are required.'); return; }
      setStep(3);
    }
  };

  const onSubmit = async () => {
    setError(null);
    const months = parseInt(ageMonths, 10);
    setLoading(true);
    try {
      await register({
        email: email.trim(),
        password,
        baby_name: babyName.trim() || 'Baby',
        baby_age_months: isNaN(months) ? 6 : months,
        parent_email: email.trim(),
        parent_phone: parentPhone,
        known_allergens: allergens,
      } as any);
    } catch (e: any) {
      setError(e.message || 'Register failed');
    } finally {
      setLoading(false);
    }
  };

  const toggleAllergen = (id: string) =>
    setAllergens(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]);

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.topRow}>
            <TouchableOpacity onPress={() => step === 1 ? router.back() : setStep(step - 1)} style={styles.backBtn} testID="register-back-button">
              <Text style={styles.backText}>←</Text>
            </TouchableOpacity>
            <Text style={styles.brand}>Create account</Text>
            <View style={styles.stepPill}><Text style={styles.stepText}>STEP {step}/3</Text></View>
          </View>

          <View style={styles.progress}>
            <View style={[styles.progressBar, { width: `${(step / 3) * 100}%` }]} />
          </View>

          <View style={styles.heroCard}>
            {step === 1 && (
              <>
                <Text style={styles.label}>Welcome</Text>
                <Text style={styles.title}>Let's create your{'\n'}KidBite account.</Text>
                <Input testID="register-email-input" label="Email" value={email} onChangeText={setEmail} placeholder="parent@example.com" autoCapitalize="none" keyboardType="email-address" />
                <Input testID="register-password-input" label="Password (min 6)" value={password} onChangeText={setPassword} placeholder="••••••••" secureTextEntry />
              </>
            )}

            {step === 2 && (
              <>
                <Text style={styles.label}>About your baby</Text>
                <Text style={styles.title}>Tell us a bit{'\n'}about your little one.</Text>
                <Input testID="register-babyname-input" label="Baby's name" value={babyName} onChangeText={setBabyName} placeholder="Luna" />
                <Input testID="register-age-input" label="Age (months)" value={ageMonths} onChangeText={setAgeMonths} placeholder="9" keyboardType="numeric" />
                <Input testID="register-phone-input" label="Parent phone (optional)" value={parentPhone} onChangeText={setParentPhone} placeholder="+1..." keyboardType="phone-pad" />
              </>
            )}

            {step === 3 && (
              <>
                <Text style={styles.label}>Allergen check</Text>
                <Text style={styles.title}>Any known allergens?</Text>
                <Text style={styles.hint}>Tap the ones you already know about. We'll flag these foods for extra caution.</Text>
                <View style={styles.chipsWrap}>
                  {ALLERGEN_OPTIONS.map(a => {
                    const on = allergens.includes(a.id);
                    return (
                      <TouchableOpacity
                        key={a.id}
                        testID={`register-allergen-${a.id}`}
                        onPress={() => toggleAllergen(a.id)}
                        activeOpacity={0.85}
                        style={[styles.chip, on && styles.chipOn]}
                      >
                        <Text style={{ fontSize: 16 }}>{a.emoji}</Text>
                        <Text style={[styles.chipText, on && styles.chipTextOn]}>{a.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}

            {error ? <Text testID="register-error" style={styles.error}>{error}</Text> : null}

            <TouchableOpacity
              testID={step === 3 ? 'register-submit-button' : 'register-next-button'}
              onPress={step === 3 ? onSubmit : next}
              style={styles.primaryBtn}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.primaryBtnText}>{step === 3 ? 'Create account' : 'Continue'}</Text>}
            </TouchableOpacity>

            {step === 1 ? (
              <View style={styles.footerRow}>
                <Text style={styles.footerText}>Have an account?</Text>
                <Link href="/login" asChild>
                  <TouchableOpacity testID="go-to-login-button">
                    <Text style={styles.footerLink}> Sign in</Text>
                  </TouchableOpacity>
                </Link>
              </View>
            ) : null}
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
      <TextInput {...props} placeholderTextColor={COLORS.charcoal30} style={styles.input} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.offWhite },
  content: { padding: SPACING.lg },
  topRow: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.md, gap: 12 },
  backBtn: { width: 44, height: 44, borderRadius: 16, backgroundColor: COLORS.white, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.borderSage },
  backText: { fontSize: 20, color: COLORS.charcoal, fontFamily: FONT.black },
  brand: { fontFamily: FONT.black, fontSize: 20, color: COLORS.charcoal, flex: 1 },
  stepPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: COLORS.charcoal },
  stepText: { fontFamily: FONT.black, fontSize: 10, color: COLORS.white, letterSpacing: 1 },

  progress: { height: 4, borderRadius: 2, backgroundColor: COLORS.borderSage, marginBottom: SPACING.lg, overflow: 'hidden' },
  progressBar: { height: 4, backgroundColor: COLORS.red },

  heroCard: { backgroundColor: COLORS.white, borderRadius: RADII.main, padding: SPACING.lg + 4, borderWidth: 1, borderColor: COLORS.borderSage, ...SHADOW.soft },
  label: { fontFamily: FONT.bold, fontSize: 10, color: COLORS.sage, letterSpacing: 2, textTransform: 'uppercase' },
  title: { fontFamily: FONT.black, fontSize: 26, color: COLORS.charcoal, marginTop: 6, marginBottom: SPACING.lg, lineHeight: 32 },
  hint: { fontFamily: FONT.semibold, fontSize: 13, color: COLORS.charcoal70, marginBottom: SPACING.md, marginTop: -SPACING.sm },

  field: { marginBottom: SPACING.md },
  fieldLabel: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 1.5, color: COLORS.charcoal70, textTransform: 'uppercase', marginBottom: 6 },
  input: { borderWidth: 1, borderColor: COLORS.borderSageStrong, borderRadius: RADII.nested, paddingHorizontal: 18, paddingVertical: 14, fontFamily: FONT.semibold, fontSize: 15, color: COLORS.charcoal, backgroundColor: COLORS.offWhite },

  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: SPACING.md },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderSageStrong },
  chipOn: { backgroundColor: COLORS.red, borderColor: COLORS.red },
  chipText: { fontFamily: FONT.bold, fontSize: 12, color: COLORS.charcoal70 },
  chipTextOn: { color: COLORS.white },

  primaryBtn: { backgroundColor: COLORS.red, borderRadius: RADII.pill, paddingVertical: 16, alignItems: 'center', marginTop: SPACING.sm, ...SHADOW.red },
  primaryBtnText: { fontFamily: FONT.black, fontSize: 15, color: COLORS.white, letterSpacing: 0.5 },
  error: { fontFamily: FONT.bold, fontSize: 13, color: COLORS.red, marginBottom: SPACING.sm },
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: SPACING.md },
  footerText: { fontFamily: FONT.semibold, fontSize: 13, color: COLORS.charcoal70 },
  footerLink: { fontFamily: FONT.black, fontSize: 13, color: COLORS.charcoal },
});
