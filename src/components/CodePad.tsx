// Clavier à chiffres du code d'accès (écran de verrou et réglages).
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { CODE_LENGTH } from '../lib/code';
import { FONT, FONT_BOLD, NIGHT } from '../lib/theme';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];

export function CodePad({ title, message, onDone, onCancel, disabled }: {
  title: string;
  message?: string;
  onDone: (code: string) => void | Promise<void>;
  onCancel?: () => void;
  disabled?: boolean;
}) {
  const [code, setCode] = useState('');
  const busy = useRef(false);

  const press = useCallback((k: string) => {
    if (busy.current || disabled) return;
    if (k === '⌫') { setCode((c) => c.slice(0, -1)); return; }
    setCode((c) => {
      const next = (c + k).slice(0, CODE_LENGTH);
      if (next.length === CODE_LENGTH) {
        busy.current = true;
        Promise.resolve(onDone(next)).finally(() => { busy.current = false; setCode(''); });
      }
      return next;
    });
  }, [onDone, disabled]);

  // clavier physique (ordinateur)
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('⌫');
      else if (e.key === 'Escape') onCancel?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [press, onCancel]);

  return (
    <View style={styles.root}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.dots} accessibilityLabel={`${code.length} chiffre(s) sur ${CODE_LENGTH}`}>
        {Array.from({ length: CODE_LENGTH }, (_, i) => (
          <View key={i} style={[styles.dot, i < code.length && styles.dotOn]} />
        ))}
      </View>
      <Text style={styles.message}>{message ?? ' '}</Text>
      <View style={styles.grid}>
        {KEYS.map((k, i) => k === '' ? (
          <View key={i} style={styles.key} />
        ) : (
          <Pressable key={i} onPress={() => press(k)} accessibilityLabel={k === '⌫' ? 'Effacer un chiffre' : `Chiffre ${k}`}
            style={({ pressed }) => [styles.key, k !== '⌫' && styles.keyRound, pressed && styles.keyDown]}>
            <Text style={k === '⌫' ? styles.back : styles.keyText}>{k}</Text>
          </Pressable>
        ))}
      </View>
      {onCancel && (
        <Pressable onPress={onCancel} hitSlop={12} accessibilityLabel="Annuler">
          <Text style={styles.cancel}>Annuler</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', gap: 18 },
  title: { fontFamily: FONT_BOLD, fontSize: 18, color: NIGHT.text, letterSpacing: 1, textAlign: 'center' },
  dots: { flexDirection: 'row', gap: 16 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, borderColor: NIGHT.accent },
  dotOn: { backgroundColor: NIGHT.accent },
  message: { fontFamily: FONT, fontSize: 13, color: NIGHT.muted, minHeight: 18, textAlign: 'center', paddingHorizontal: 24 },
  grid: { width: 270, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 },
  key: { width: 76, height: 76, alignItems: 'center', justifyContent: 'center' },
  keyRound: { borderRadius: 38, backgroundColor: NIGHT.card, borderWidth: StyleSheet.hairlineWidth, borderColor: NIGHT.line },
  keyDown: { backgroundColor: NIGHT.line },
  keyText: { fontFamily: FONT, fontSize: 28, color: NIGHT.text },
  back: { fontFamily: FONT, fontSize: 24, color: NIGHT.muted },
  cancel: { fontFamily: FONT, fontSize: 15, color: NIGHT.accent, marginTop: 6 },
});
