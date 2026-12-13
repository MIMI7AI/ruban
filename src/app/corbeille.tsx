// Corbeille : restaurer ou effacer définitivement les lettres supprimées.
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { listTrash, purgeLetter, restoreLetter } from '../lib/db';
import { pad3, preview, shortDate } from '../lib/format';
import { deletePhoto } from '../lib/photo';
import { FONT, FONT_BOLD, FONT_ITALIC, NIGHT } from '../lib/theme';
import { TRASH_DAYS, type Letter } from '../lib/types';

const DAY = 24 * 3600 * 1000;

export default function Corbeille() {
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<Letter[]>([]);
  const [now, setNow] = useState(0);
  const reload = useCallback(() => {
    listTrash().then((l) => { setNow(Date.now()); setItems(l); }).catch(() => {});
  }, []);
  useFocusEffect(reload);

  const confirm = (title: string, msg: string, action: string, run: () => void) => {
    if (Platform.OS === 'web') { run(); return; }
    Alert.alert(title, msg, [{ text: 'Annuler', style: 'cancel' }, { text: action, style: 'destructive', onPress: run }]);
  };

  const erase = (l: Letter) => confirm(`Lettre ${pad3(l.number)}`, 'L’effacer pour de bon ? Impossible de revenir en arrière.', 'Effacer', async () => {
    deletePhoto(l.photo);
    await purgeLetter(l.id);
    reload();
  });

  const eraseAll = () => confirm('Vider la corbeille', `${items.length} lettre(s) seront effacées pour de bon.`, 'Vider', async () => {
    for (const l of items) { deletePhoto(l.photo); await purgeLetter(l.id); }
    reload();
  });

  return (
    <View style={[styles.root, { paddingTop: insets.top + 6 }]}>
      <View style={styles.top}>
        <Pressable onPress={() => router.back()} hitSlop={12} accessibilityLabel="Retour">
          <Svg width={26} height={26} viewBox="0 0 26 26">
            <Path d="M22 13 H4 M11 6 L4 13 L11 20" stroke={NIGHT.text} strokeWidth={1.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </Pressable>
        <Text style={styles.title}>Corbeille</Text>
        <Pressable onPress={eraseAll} disabled={!items.length} hitSlop={8} accessibilityLabel="Vider la corbeille">
          <Text style={[styles.empty, !items.length && { opacity: 0.3 }]}>Vider</Text>
        </Pressable>
      </View>

      <FlatList
        data={items}
        keyExtractor={(l) => l.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 40 }}
        ListEmptyComponent={<Text style={styles.none}>La corbeille est vide.</Text>}
        renderItem={({ item }) => {
          const left = Math.max(0, TRASH_DAYS - Math.floor((now - (item.deletedAt ?? 0)) / DAY));
          return (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <Text style={styles.num}>{pad3(item.number)}</Text>
                <Text style={styles.date}>{shortDate(item.createdAt)}</Text>
                <View style={{ flex: 1 }} />
                <Text style={styles.date}>{left} j</Text>
              </View>
              <Text style={styles.preview} numberOfLines={2}>{preview(item.text) || '(vide)'}</Text>
              <View style={styles.buttons}>
                <Pressable onPress={() => restoreLetter(item.id).then(reload)} accessibilityLabel={`Restaurer la lettre ${pad3(item.number)}`} style={styles.btn}>
                  <Text style={styles.btnText}>Restaurer</Text>
                </Pressable>
                <Pressable onPress={() => erase(item)} accessibilityLabel={`Effacer la lettre ${pad3(item.number)}`} style={styles.btn}>
                  <Text style={[styles.btnText, { color: '#E2765F' }]}>Effacer</Text>
                </Pressable>
              </View>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: NIGHT.bg },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 14 },
  title: { fontFamily: FONT_BOLD, fontSize: 20, color: NIGHT.text, letterSpacing: 1 },
  empty: { fontFamily: FONT, fontSize: 15, color: '#E2765F' },
  none: { fontFamily: FONT_ITALIC, fontSize: 15, color: NIGHT.muted, textAlign: 'center', marginTop: 80 },
  card: { backgroundColor: NIGHT.card, borderRadius: 12, padding: 14, marginBottom: 10 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  num: { fontFamily: FONT_BOLD, fontSize: 18, color: NIGHT.text },
  date: { fontFamily: FONT, fontSize: 13, color: NIGHT.muted },
  preview: { fontFamily: FONT, fontSize: 14, lineHeight: 20, color: '#CFC4B2' },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 10 },
  btn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 8, backgroundColor: NIGHT.bgSoft },
  btnText: { fontFamily: FONT, fontSize: 14, color: NIGHT.accent },
});
