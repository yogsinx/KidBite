import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ARTICLES } from '../../src/lib/articles';
import { COLORS, RADII, FONT, SPACING } from '../../src/lib/theme';
import { Coachmark, TipButton, TipModal } from '../../src/components/Coachmark';

const TAGS = ['All', 'STARTER', 'PORTIONS', 'SAFETY', 'MINDSET'];

export default function LearnScreen() {
  const router = useRouter();
  const [filter, setFilter] = useState('All');
  const [tipOpen, setTipOpen] = useState(false);
  const items = useMemo(() => (filter === 'All' ? ARTICLES : ARTICLES.filter(a => a.tag === filter)), [filter]);

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <Coachmark id="learn" />
      <TipModal visible={tipOpen} onClose={() => setTipOpen(false)} tipId="learn" />

      <View style={styles.header}>
        <View>
          <Text style={styles.label}>READ</Text>
          <Text style={styles.title}>Learn</Text>
        </View>
        <TipButton onPress={() => setTipOpen(true)} testID="learn-tip-btn" />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={styles.filterRow}>
        {TAGS.map(t => {
          const active = t === filter;
          return (
            <TouchableOpacity key={t} testID={`learn-filter-${t}`} onPress={() => setFilter(t)} activeOpacity={0.8} style={[styles.chip, active && styles.chipOn]}>
              <Text style={[styles.chipText, active && styles.chipTextOn]}>{t}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.list}>
        {items.map(a => (
          <TouchableOpacity
            key={a.id}
            testID={`learn-article-${a.id}`}
            onPress={() => router.push(`/article/${a.id}`)}
            activeOpacity={0.85}
            style={styles.card}
          >
            <View style={[styles.emoji, { backgroundColor: a.tag === 'SAFETY' ? COLORS.redLight : COLORS.sageLight }]}>
              <Text style={{ fontSize: 30 }}>{a.emoji}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.tagRow}>
                <View style={styles.tag}><Text style={styles.tagText}>{a.tag}</Text></View>
                <Text style={styles.readTime}>{a.readTime}</Text>
              </View>
              <Text style={styles.cardTitle} numberOfLines={2}>{a.title}</Text>
              <Text style={styles.cardSub} numberOfLines={2}>{a.subtitle}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.sage} />
          </TouchableOpacity>
        ))}
        <View style={{ height: 140 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.offWhite },
  header: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingHorizontal: SPACING.lg, paddingTop: SPACING.md, paddingBottom: SPACING.md },
  label: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 2, color: COLORS.sage },
  title: { fontFamily: FONT.black, fontSize: 30, color: COLORS.charcoal, marginTop: 4, letterSpacing: -0.5 },

  filterScroll: { flexGrow: 0, flexShrink: 0, marginBottom: SPACING.sm },
  filterRow: { paddingHorizontal: SPACING.lg, gap: 8, paddingVertical: 4, alignItems: 'center' },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderSage },
  chipOn: { backgroundColor: COLORS.charcoal, borderColor: COLORS.charcoal },
  chipText: { fontFamily: FONT.bold, fontSize: 11, color: COLORS.charcoal70, letterSpacing: 0.5 },
  chipTextOn: { color: COLORS.white },

  list: { paddingHorizontal: SPACING.lg, gap: 10 },
  card: { flexDirection: 'row', gap: 12, alignItems: 'center', padding: 12, borderRadius: RADII.nested, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderSage },
  emoji: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  tagRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: COLORS.red },
  tagText: { fontFamily: FONT.black, fontSize: 9, color: COLORS.white, letterSpacing: 1 },
  readTime: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 1, color: COLORS.charcoal70 },
  cardTitle: { fontFamily: FONT.black, fontSize: 15, color: COLORS.charcoal, lineHeight: 19 },
  cardSub: { fontFamily: FONT.semibold, fontSize: 12, color: COLORS.charcoal70, marginTop: 2, lineHeight: 16 },
});
