import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ARTICLES } from '../../src/lib/articles';
import { COLORS, RADII, FONT, SPACING, SHADOW } from '../../src/lib/theme';

export default function ArticleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const article = ARTICLES.find(a => a.id === id) ?? ARTICLES[0];

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 60 }}>
        <View style={styles.coverWrap}>
          <Image source={{ uri: article.cover }} style={styles.cover} />
          <View style={styles.coverOverlay} />
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} testID="article-back-btn">
            <Ionicons name="chevron-back" size={22} color={COLORS.charcoal} />
          </TouchableOpacity>
          <View style={styles.coverBadge}>
            <Text style={styles.coverBadgeText}>{article.tag}</Text>
          </View>
        </View>

        <View style={styles.content}>
          <View style={styles.metaRow}>
            <View style={styles.emojiBadge}>
              <Text style={styles.emojiBig}>{article.emoji}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.readTime}>{article.readTime} READ</Text>
              <Text style={styles.title}>{article.title}</Text>
              <Text style={styles.subtitle}>{article.subtitle}</Text>
            </View>
          </View>

          {article.sections.map((s, i) => (
            <View key={i} style={styles.section}>
              <View style={styles.sectionNum}><Text style={styles.sectionNumText}>{i + 1}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.sectionHeading}>{s.heading}</Text>
                <Text style={styles.sectionBody}>{s.body}</Text>
              </View>
            </View>
          ))}

          <View style={styles.footerCard}>
            <Text style={styles.footerLabel}>REMEMBER</Text>
            <Text style={styles.footerText}>
              Every baby is different. Use this as a guide, not a rulebook. When in doubt, talk to your pediatrician.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.offWhite },
  coverWrap: { height: 240, backgroundColor: COLORS.sageLight, position: 'relative' },
  cover: { width: '100%', height: '100%' },
  coverOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(23,30,25,0.15)' },
  backBtn: {
    position: 'absolute', top: 16, left: 16,
    width: 44, height: 44, borderRadius: 16, backgroundColor: COLORS.white,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.borderSage,
  },
  coverBadge: {
    position: 'absolute', top: 20, right: 16,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999,
    backgroundColor: COLORS.red,
  },
  coverBadgeText: { fontFamily: FONT.black, fontSize: 10, color: COLORS.white, letterSpacing: 1.5 },

  content: { padding: SPACING.lg, marginTop: -24, backgroundColor: COLORS.offWhite, borderTopLeftRadius: RADII.main, borderTopRightRadius: RADII.main },
  metaRow: { flexDirection: 'row', gap: 12, marginBottom: SPACING.lg, alignItems: 'flex-start' },
  emojiBadge: {
    width: 64, height: 64, borderRadius: 20, backgroundColor: COLORS.white,
    borderWidth: 1, borderColor: COLORS.borderSage,
    alignItems: 'center', justifyContent: 'center',
  },
  emojiBig: { fontSize: 32 },
  readTime: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 2, color: COLORS.sage },
  title: { fontFamily: FONT.black, fontSize: 24, color: COLORS.charcoal, marginTop: 4, lineHeight: 30, letterSpacing: -0.5 },
  subtitle: { fontFamily: FONT.semibold, fontSize: 14, color: COLORS.charcoal70, marginTop: 6 },

  section: {
    flexDirection: 'row', gap: 14, marginBottom: SPACING.md,
    backgroundColor: COLORS.white, borderRadius: RADII.nested, padding: SPACING.md,
    borderWidth: 1, borderColor: COLORS.borderSage,
  },
  sectionNum: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.redLight,
    alignItems: 'center', justifyContent: 'center',
  },
  sectionNumText: { fontFamily: FONT.black, fontSize: 14, color: COLORS.red },
  sectionHeading: { fontFamily: FONT.black, fontSize: 16, color: COLORS.charcoal, marginBottom: 6 },
  sectionBody: { fontFamily: FONT.semibold, fontSize: 14, color: COLORS.charcoal70, lineHeight: 21 },

  footerCard: {
    backgroundColor: COLORS.sageLight, borderRadius: RADII.nested, padding: SPACING.md, marginTop: SPACING.sm,
  },
  footerLabel: { fontFamily: FONT.bold, fontSize: 10, letterSpacing: 2, color: COLORS.charcoal70 },
  footerText: { fontFamily: FONT.semibold, fontSize: 14, color: COLORS.charcoal, marginTop: 6, lineHeight: 21 },
});
