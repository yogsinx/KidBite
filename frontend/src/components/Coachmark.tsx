import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADII, FONT, SPACING, SHADOW } from '../lib/theme';

type Tip = { id: string; title: string; body: string; emoji: string };

const TIPS: Tip[] = [
  { id: 'home', emoji: '🏠', title: 'Your daily plate', body: 'Track what your little one ate today across 5 meal slots. Tap the red + anywhere to log a meal.' },
  { id: 'foods', emoji: '🍎', title: 'Safe food explorer', body: 'Browse 40+ foods with nutrition, serving tips and clear allergen flags. Filter by age-ready foods.' },
  { id: 'plan', emoji: '📅', title: 'Weekly plan & shopping', body: 'Use our age-based meal plans or build your own. Your shopping list auto-aggregates from upcoming meals.' },
  { id: 'learn', emoji: '📖', title: 'Learn as you go', body: 'Read short guides on first foods, quantities, allergens and common mistakes.' },
];

const STORAGE_KEY = 'kidbite_coachmarks_seen_v1';

export function useCoachmarks() {
  const [seen, setSeen] = useState<Record<string, boolean>>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((v) => {
      setSeen(v ? JSON.parse(v) : {});
      setReady(true);
    });
  }, []);

  const markSeen = async (id: string) => {
    const next = { ...seen, [id]: true };
    setSeen(next);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  return { seen, ready, markSeen };
}

export function Coachmark({ id }: { id: string }) {
  const { seen, ready, markSeen } = useCoachmarks();
  const tip = TIPS.find((t) => t.id === id);
  if (!ready || !tip || seen[id]) return null;
  return (
    <Modal transparent animationType="fade" visible>
      <View style={styles.backdrop}>
        <View style={styles.card} testID={`coachmark-${id}`}>
          <View style={styles.emojiBadge}>
            <Text style={styles.emoji}>{tip.emoji}</Text>
          </View>
          <Text style={styles.label}>QUICK TIP</Text>
          <Text style={styles.title}>{tip.title}</Text>
          <Text style={styles.body}>{tip.body}</Text>
          <TouchableOpacity
            onPress={() => markSeen(id)}
            style={styles.btn}
            activeOpacity={0.85}
            testID={`coachmark-${id}-dismiss`}
          >
            <Text style={styles.btnText}>Got it</Text>
          </TouchableOpacity>
          <Text style={styles.hint}>Tap the ? on any screen to see tips again.</Text>
        </View>
      </View>
    </Modal>
  );
}

export function TipButton({ onPress, testID }: { onPress: () => void; testID?: string }) {
  return (
    <TouchableOpacity onPress={onPress} style={styles.tipBtn} activeOpacity={0.8} testID={testID}>
      <Ionicons name="help-circle-outline" size={20} color={COLORS.charcoal70} />
    </TouchableOpacity>
  );
}

export function TipModal({ visible, onClose, tipId }: { visible: boolean; onClose: () => void; tipId: string }) {
  const tip = TIPS.find((t) => t.id === tipId);
  if (!tip) return null;
  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.emojiBadge}><Text style={styles.emoji}>{tip.emoji}</Text></View>
          <Text style={styles.label}>TIP</Text>
          <Text style={styles.title}>{tip.title}</Text>
          <Text style={styles.body}>{tip.body}</Text>
          <TouchableOpacity onPress={onClose} style={styles.btn} activeOpacity={0.85}>
            <Text style={styles.btnText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(23,30,25,0.55)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: {
    backgroundColor: COLORS.white, borderRadius: RADII.main, padding: SPACING.lg,
    width: '100%', maxWidth: 360, alignItems: 'center', ...SHADOW.soft,
  },
  emojiBadge: {
    width: 72, height: 72, borderRadius: 24, backgroundColor: COLORS.redLight,
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
  },
  emoji: { fontSize: 36 },
  label: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 2, color: COLORS.sage },
  title: { fontFamily: FONT.black, fontSize: 22, color: COLORS.charcoal, marginTop: 4, textAlign: 'center', letterSpacing: -0.3 },
  body: { fontFamily: FONT.semibold, fontSize: 14, color: COLORS.charcoal70, textAlign: 'center', marginTop: 10, lineHeight: 21 },
  btn: { backgroundColor: COLORS.red, borderRadius: 999, paddingVertical: 14, paddingHorizontal: 32, marginTop: 18, ...SHADOW.red },
  btnText: { fontFamily: FONT.black, fontSize: 14, color: COLORS.white, letterSpacing: 0.5 },
  hint: { fontFamily: FONT.semibold, fontSize: 11, color: COLORS.charcoal30, marginTop: 12, textAlign: 'center' },
  tipBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderSage,
    alignItems: 'center', justifyContent: 'center',
  },
});
