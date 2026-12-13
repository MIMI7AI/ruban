// La Boîte : les lettres comme des feuillets de leur propre papier, groupées par mois, avec recherche.
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { memo, useCallback, useMemo, useState } from 'react';
import { Alert, Platform, Pressable, SectionList, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown, FadeOutLeft, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { FlowerDot } from '../components/Flower';
import { Grain } from '../components/Paper';
import { hexToRgba } from '../lib/color';
import { createLetter, listLetters, trashLetter } from '../lib/db';
import { finishColors } from '../lib/finish';
import { monthKey, monthLabel, pad3, preview, shortDate } from '../lib/format';
import { useSettings } from '../lib/settings';
import { feedback } from '../lib/sound';
import { FONT, FONT_BOLD, INK_FONT, NIGHT } from '../lib/theme';
import type { Letter } from '../lib/types';

/** Un feuillet : le papier, l'encre et la fleur de la lettre. */
const LetterCard = memo(function LetterCard({ item, index, onTrash }: { item: Letter; index: number; onTrash: (l: Letter) => void }) {
  const c = finishColors(item.paper, item.ink, item.finish);
  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index, 8) * 45).duration(300)}
      exiting={FadeOutLeft.duration(220)}
      layout={LinearTransition.duration(240)}
      style={styles.cardShadow}>
      <Pressable
        onPress={() => router.push(`/lettre/${item.id}`)}
        onLongPress={() => onTrash(item)}
        accessibilityLabel={`Lettre ${pad3(item.number)}`}
        style={({ pressed }) => [styles.card, { backgroundColor: c.paper }, pressed && styles.pressed]}>
        <Grain opacity={0.9} />
        <View style={styles.cardTop}>
          <Text style={[styles.num, { color: hexToRgba(c.ink, 0.62) }]}>N° {pad3(item.number)}</Text>
          <Text style={[styles.date, { color: hexToRgba(c.ink, 0.45) }]}>{shortDate(item.createdAt)}</Text>
          <View style={{ flex: 1 }} />
          <FlowerDot id={item.flower} size={16} />
        </View>
        <Text style={[styles.preview, { color: c.ink, opacity: c.inkOpacity * 0.92 }]} numberOfLines={3}>{preview(item.text, 140)}</Text>
      </Pressable>
    </Animated.View>
  );
});

export default function Boite() {
  const insets = useSafeAreaInsets();
  const [letters, setLetters] = useState<Letter[]>([]);
  const [q, setQ] = useState('');
  const { settings } = useSettings();

  const reload = useCallback(() => {
    listLetters().then((l) => setLetters(l.filter((x) => x.text.trim().length > 0))).catch(() => {});
  }, []);
  useFocusEffect(reload);

  const sections = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const filtered = needle
      ? letters.filter((l) => l.text.toLowerCase().includes(needle) || pad3(l.number).includes(needle))
      : letters;
    const map = new Map<string, { title: string; data: Letter[] }>();
    for (const l of filtered) {
      const k = monthKey(l.createdAt);
      if (!map.has(k)) map.set(k, { title: monthLabel(l.createdAt), data: [] });
      map.get(k)!.data.push(l);
    }
    return [...map.values()];
  }, [letters, q]);

  const newLetter = async () => {
    feedback.carriageReturn();
    const l = await createLetter(settings.defaults);
    router.push(`/lettre/${l.id}`);
  };

  const askTrash = useCallback((l: Letter) => {
    const run = () => trashLetter(l.id).then(reload);
    if (Platform.OS === 'web') { run(); return; }
    Alert.alert(`Lettre ${pad3(l.number)}`, 'La mettre à la corbeille ? Elle y reste 30 jours.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Corbeille', style: 'destructive', onPress: run },
    ]);
  }, [reload]);

  return (
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      <StatusBar style="light" />
      {/* halo de la lampe au-dessus du bureau */}
      <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width="100%" height="60%">
        <Defs>
          <RadialGradient id="desk" cx="50%" cy="0%" r="80%">
            <Stop offset="0" stopColor={NIGHT.halo} stopOpacity={0.09} />
            <Stop offset="1" stopColor={NIGHT.halo} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#desk)" />
      </Svg>

      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Boîte</Text>
          <Text style={styles.count}>
            {letters.length === 0 ? 'VIDE POUR L’INSTANT' : `${letters.length} LETTRE${letters.length > 1 ? 'S' : ''}`}
          </Text>
        </View>
        <View style={styles.actions}>
          <Pressable onPress={() => router.push('/reglages')} accessibilityLabel="Réglages" hitSlop={8} style={({ pressed }) => [styles.gear, pressed && styles.pressed]}>
            <Svg width={22} height={22} viewBox="0 0 26 26">
              <Circle cx={13} cy={13} r={8} stroke={NIGHT.text} strokeWidth={1.5} fill="none" />
              {[0, 90, 180, 270].map((a) => <Path key={a} d="M13 2 V4.5" stroke={NIGHT.text} strokeWidth={1.5} strokeLinecap="round" transform={`rotate(${a} 13 13)`} />)}
              <Path d="M13 13 L17 9" stroke={NIGHT.text} strokeWidth={1.8} strokeLinecap="round" />
            </Svg>
          </Pressable>
          <Pressable onPress={newLetter} accessibilityLabel="Nouvelle lettre" style={({ pressed }) => [styles.plus, pressed && styles.pressed]}>
            <Svg width={20} height={20} viewBox="0 0 20 20">
              <Path d="M10 3 V17 M3 10 H17" stroke={NIGHT.bg} strokeWidth={2.4} strokeLinecap="round" />
            </Svg>
          </Pressable>
        </View>
      </View>

      <View style={styles.search}>
        <Svg width={16} height={16} viewBox="0 0 24 24">
          <Circle cx={10} cy={10} r={6.5} stroke={NIGHT.muted} strokeWidth={2} fill="none" />
          <Path d="M15 15 L21 21" stroke={NIGHT.muted} strokeWidth={2} strokeLinecap="round" />
        </Svg>
        <TextInput
          value={q} onChangeText={setQ} placeholder="Chercher un mot, un numéro…" placeholderTextColor={NIGHT.muted}
          style={styles.searchInput} keyboardAppearance="dark" clearButtonMode="while-editing" returnKeyType="search"
        />
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(l) => l.id}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 40, paddingHorizontal: 20 }}
        renderSectionHeader={({ section }) => (
          <View style={styles.monthRow}>
            <Text style={styles.month}>{section.title}</Text>
            <View style={styles.rule} />
          </View>
        )}
        renderItem={({ item, index }) => <LetterCard item={item} index={index} onTrash={askTrash} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptySlip}>
              <Grain opacity={0.9} />
              <Text style={styles.emptyText}>
                {q ? 'Rien trouvé pour ce mot.' : 'Aucune lettre pour l’instant.\nLe + est là pour ça.'}
              </Text>
            </View>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: NIGHT.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 18 },
  title: { fontFamily: INK_FONT, fontSize: 36, color: NIGHT.text, letterSpacing: 0.5 },
  count: { fontFamily: FONT, fontSize: 11, color: NIGHT.muted, letterSpacing: 2.4, marginTop: 4 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  gear: {
    width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(237,227,209,0.22)',
  },
  plus: {
    width: 52, height: 52, borderRadius: 26, backgroundColor: NIGHT.accent, alignItems: 'center', justifyContent: 'center',
    shadowColor: NIGHT.accent, shadowOpacity: 0.35, shadowRadius: 16, shadowOffset: { width: 0, height: 4 },
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.97 }] },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 20, marginBottom: 4,
    backgroundColor: NIGHT.bgSoft, borderRadius: 14, paddingHorizontal: 14, height: 44,
    borderWidth: StyleSheet.hairlineWidth, borderColor: NIGHT.line,
  },
  searchInput: { flex: 1, fontFamily: FONT, fontSize: 15, color: NIGHT.text },
  monthRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 26, marginBottom: 12 },
  month: { fontFamily: FONT, fontSize: 11, color: NIGHT.accent, letterSpacing: 2.4, textTransform: 'uppercase' },
  rule: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: NIGHT.line },
  cardShadow: {
    marginBottom: 14, borderRadius: 6,
    shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 14, shadowOffset: { width: 0, height: 6 },
  },
  card: { borderRadius: 6, overflow: 'hidden', paddingHorizontal: 18, paddingTop: 14, paddingBottom: 16 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  num: { fontFamily: FONT_BOLD, fontSize: 12, letterSpacing: 2 },
  date: { fontFamily: FONT, fontSize: 12, letterSpacing: 0.5 },
  preview: { fontFamily: INK_FONT, fontSize: 15, lineHeight: 21 },
  empty: { paddingTop: 70, alignItems: 'center' },
  emptySlip: {
    width: 270, paddingVertical: 28, paddingHorizontal: 22, borderRadius: 6, overflow: 'hidden', backgroundColor: '#E9D3A9',
    transform: [{ rotate: '-1.5deg' }],
  },
  emptyText: { fontFamily: INK_FONT, fontSize: 16, lineHeight: 24, color: '#1F1B17', opacity: 0.85, textAlign: 'center' },
});
