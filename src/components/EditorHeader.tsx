// En-tête de l'éditeur, posé sur le papier : retour, compteur, partage.
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { css } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { FONT, PAGE_LIMIT } from '../lib/theme';

export const HEADER_H = 60;

/** 3000 → « 3 000 » */
const group = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

// la page est pleine : le compteur tremble une fois (animation CSS, rejouée en recréant le texte)
const SHAKE = css.create({
  s: {
    animationName: css.keyframes({
      '0%': { transform: [{ translateX: 0 }] }, '20%': { transform: [{ translateX: -3 }] }, '50%': { transform: [{ translateX: 3 }] },
      '80%': { transform: [{ translateX: -2 }] }, '100%': { transform: [{ translateX: 0 }] },
    }),
    animationDuration: 190,
  },
}).s;

/** Compteur : il rougit et vibre légèrement à l'approche de la limite. */
const Counter = memo(function Counter({ count, color, onLongPress }: { count: number; color: string; onLongPress: () => void }) {
  const near = PAGE_LIMIT ? count >= PAGE_LIMIT - 100 : false;
  const full = PAGE_LIMIT ? count >= PAGE_LIMIT : false;
  return (
    <Pressable onLongPress={onLongPress} delayLongPress={700} hitSlop={8} accessibilityLabel={`${count} caractères`}>
      <Animated.Text key={full ? 'plein' : 'libre'} style={[styles.counter, { color: near ? '#B0412F' : color, opacity: near ? 0.9 : 0.55 }, full && SHAKE]}>
        {group(count)}{PAGE_LIMIT ? ` / ${group(PAGE_LIMIT)}` : ''}
      </Animated.Text>
    </Pressable>
  );
});

const Icon = memo(function Icon({ d, color }: { d: string; color: string }) {
  return (
    <Svg width={26} height={26} viewBox="0 0 26 26">
      <Path d={d} stroke={color} strokeWidth={1.3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
});

type Props = { top: number; color: string; count: number; onBack: () => void; onShare: () => void; onPerf: () => void };

export const EditorHeader = memo(function EditorHeader({ top, color, count, onBack, onShare, onPerf }: Props) {
  return (
    <View style={[styles.header, { paddingTop: top, height: top + HEADER_H }]} pointerEvents="box-none">
      <Pressable onPress={onBack} hitSlop={12} accessibilityLabel="Retour à la Boîte" style={styles.hBtn}>
        <Icon d="M22 13 H4 M11 6 L4 13 L11 20" color={color} />
      </Pressable>
      <View style={{ flex: 1 }} />
      <Counter count={count} color={color} onLongPress={onPerf} />
      <Pressable onPress={onShare} hitSlop={12} accessibilityLabel="Partager le texte" style={styles.hBtn}>
        <Icon d="M13 3 V16 M8 8 L13 3 L18 8 M7 12 H5 V23 H21 V12 H19" color={color} />
      </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18 },
  hBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  counter: { fontFamily: FONT, fontSize: 11, letterSpacing: 1.5, marginRight: 12 },
});
