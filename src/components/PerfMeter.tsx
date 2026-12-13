// Petit compteur de fluidité, caché : appui long sur le compteur de caractères pour l'ouvrir.
import { memo, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { perf } from '../lib/perf';
import { FONT, FONT_BOLD } from '../lib/theme';

const fmt = (n: number) => n.toFixed(1).replace('.', ',');

// mémoïsée : la mesure ne doit pas se redessiner à chaque frappe (elle fausserait ce qu'elle mesure)
export const PerfMeter = memo(function PerfMeter({ top, onFill, onClose }: { top: number; onFill: () => void; onClose: () => void }) {
  const [stats, setStats] = useState({ js: 0, ui: 0, avg: 0, max: 0, n: 0 });
  const uiFrames = useSharedValue(0);
  useFrameCallback(() => { uiFrames.set(uiFrames.get() + 1); });

  useEffect(() => {
    perf.enabled = true;
    perf.samples = [];
    let js = 0, raf = 0;
    const tick = () => { js++; raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    let last = performance.now();
    const iv = setInterval(() => {
      const now = performance.now(), dt = (now - last) / 1000;
      last = now;
      const s = perf.samples;
      setStats({
        js: Math.round(js / dt), ui: Math.round(uiFrames.get() / dt),
        avg: s.length ? s.reduce((a, b) => a + b, 0) / s.length : 0,
        max: s.length ? Math.max(...s) : 0, n: s.length,
      });
      js = 0;
      uiFrames.set(0);
    }, 1000);
    return () => { perf.enabled = false; cancelAnimationFrame(raf); clearInterval(iv); };
  }, [uiFrames]);

  const bad = (fps: number) => (fps < 50 ? styles.bad : null);
  return (
    <View style={[styles.box, { top }]}>
      <Text style={styles.title}>Fluidité</Text>
      <Text style={styles.line}>Images/s (code) <Text style={bad(stats.js)}>{stats.js}</Text></Text>
      <Text style={styles.line}>Images/s (animations) <Text style={bad(stats.ui)}>{stats.ui}</Text></Text>
      <Text style={styles.line}>
        Frappe → écran {stats.n ? `${fmt(stats.avg)} ms (max ${fmt(stats.max)})` : '—'}
      </Text>
      <Text style={styles.hint}>Vert si au-dessus de 50 images/s et frappe sous 16 ms.</Text>
      <View style={styles.row}>
        <Pressable onPress={onFill} style={styles.btn}><Text style={styles.btnText}>Remplir la page</Text></Pressable>
        <Pressable onPress={onClose} style={styles.btn}><Text style={styles.btnText}>Fermer</Text></Pressable>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  box: { position: 'absolute', right: 12, width: 230, padding: 12, borderRadius: 14, backgroundColor: 'rgba(20,17,14,0.88)' },
  title: { fontFamily: FONT_BOLD, color: '#EDE3D1', fontSize: 13, marginBottom: 4 },
  line: { fontFamily: FONT, color: '#9FE39A', fontSize: 12, lineHeight: 18 },
  bad: { color: '#F07A6A' },
  hint: { fontFamily: FONT, color: '#9C8F7C', fontSize: 10, marginTop: 4 },
  row: { flexDirection: 'row', gap: 8, marginTop: 8 },
  btn: { flex: 1, paddingVertical: 6, borderRadius: 8, backgroundColor: 'rgba(226,180,106,0.25)', alignItems: 'center' },
  btnText: { fontFamily: FONT, color: '#E2B46A', fontSize: 11 },
});
