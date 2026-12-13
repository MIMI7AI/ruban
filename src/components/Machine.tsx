// Rail, chariot à témoins lumineux et lumière de lampe qui suit la frappe.
// Chariot et lampe glissent par transitions CSS (Reanimated 4) : sur le web, c'est le compositeur
// du navigateur qui les joue, sans JavaScript à chaque image ; en natif, le thread UI.
import { memo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { css, cubicBezier } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { MACHINES, type MachineId } from '../lib/theme';

const DARK = '#232221';
export const HOP = cubicBezier(0.3, 1.4, 0.6, 1); // une case : petit saut, léger dépassement
export const GLIDE = cubicBezier(0.22, 0.61, 0.36, 1); // retour chariot : long glissé amorti

/** Suit x ; un recul de plus de trois cases est un retour chariot. */
function useGlide(x: number, backFrom: number, offset = 0) {
  const [last, setLast] = useState({ x, back: false });
  if (last.x !== x) setLast({ x, back: x < last.x - backFrom });
  return {
    transform: [{ translateX: x + offset }],
    transitionProperty: 'transform',
    transitionDuration: last.back ? 300 : 140,
    transitionTimingFunction: last.back ? GLIDE : HOP,
  } as const;
}

/** Pénombre de la pièce, avec un cône de lumière chaude centré sur le chariot. */
export const LampLight = memo(function LampLight({ on, x, charW, width, height, railY }: { on: boolean; x: number; charW: number; width: number; height: number; railY: number }) {
  const W = width * 2; // couvre l'écran quelle que soit la position du chariot
  const H = railY + 8; // seule la partie au-dessus du rail bouge ; dessous, la pénombre est fixe
  const glide = useGlide(x, 3 * charW, -W / 2);
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: on ? 1 : 0, transitionProperty: 'opacity', transitionDuration: 420 }]}>
      <Animated.View style={[{ position: 'absolute', top: 0, left: 0, width: W, height: H }, glide]}>
        <Glow W={W} H={H} width={width} railY={railY} />
      </Animated.View>
      <View style={[styles.under, { top: H }]} />
    </Animated.View>
  );
});

const Glow = memo(function Glow({ W, H, width, railY }: { W: number; H: number; width: number; railY: number }) {
  const r = width * 0.62;
  return (
    <Svg width={W} height={H}>
      <Defs>
        <RadialGradient id="lamp" gradientUnits="userSpaceOnUse" cx={W / 2} cy={railY + 6} r={r} fx={W / 2} fy={railY + 6}
          gradientTransform={`translate(${W / 2} ${railY + 6}) scale(1 ${Math.min(railY * 0.5, 220) / r}) translate(${-W / 2} ${-(railY + 6)})`}>
          <Stop offset="0" stopColor="#FFC46A" stopOpacity={0.2} />
          <Stop offset="0.45" stopColor="#FFC46A" stopOpacity={0.05} />
          <Stop offset="0.7" stopColor={DARK} stopOpacity={0.24} />
          <Stop offset="0.9" stopColor={DARK} stopOpacity={0.62} />
          <Stop offset="1" stopColor={DARK} stopOpacity={0.68} />
        </RadialGradient>
      </Defs>
      <Rect x={0} y={0} width={W} height={H} fill="url(#lamp)" />
    </Svg>
  );
});

/** Rail noir sur toute la largeur, avec ses butées. */
export const Rail = memo(function Rail({ width, y, machine }: { width: number; y: number; machine: MachineId }) {
  const k = MACHINES[machine];
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: y - 3, width, height: 28 }}>
      <Svg width={width} height={28}>
        <Defs>
          <LinearGradient id="tube" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={k.tube[0]} />
            <Stop offset="0.3" stopColor={k.tube[1]} />
            <Stop offset="0.75" stopColor={k.tube[2]} />
            <Stop offset="1" stopColor={k.tube[3]} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={4} width={width} height={20} fill="url(#tube)" />
        <Rect x={0} y={5.5} width={width} height={1.2} fill={k.shine} opacity={0.45} />
        <Rect x={0} y={1} width={18} height={26} rx={2} fill={k.caps} />
        <Rect x={width - 18} y={1} width={18} height={26} rx={2} fill={k.caps} />
      </Svg>
    </View>
  );
});

type Lights = { charW: number; saved: boolean; sound: boolean; nearMargin: boolean; machine: MachineId };

/** Chariot : guide de frappe en T au-dessus, pilule avec trois témoins. */
export const Carriage = memo(function Carriage({ x, y, ...body }: Lights & { x: number; y: number }) {
  const glide = useGlide(x, 3 * body.charW);
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: y - 30 }, glide]}>
      <CarriageBody {...body} />
    </Animated.View>
  );
});

const PW = 98, PH = 38;
const CarriageBody = memo(function CarriageBody({ charW, saved, sound, nearMargin, machine }: Lights) {
  const k = MACHINES[machine];
  return (
    <>
      {/* guide de frappe, centré sur la case courante */}
      <View style={{ position: 'absolute', left: charW / 2 - 11, top: 0, width: 22, alignItems: 'center' }}>
        <View style={[styles.tBar, { backgroundColor: k.guide }]} />
        <View style={[styles.tStem, { backgroundColor: k.guide }]} />
        <View style={[styles.tMark, { width: Math.max(10, charW) }]} />
      </View>
      <View style={[styles.pill, { left: charW / 2 - PW / 2 }]}>
        <Svg width={PW} height={PH} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id="pill" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={k.pill[0]} />
              <Stop offset="0.5" stopColor={k.pill[1]} />
              <Stop offset="1" stopColor={k.pill[2]} />
            </LinearGradient>
          </Defs>
          <Rect x={0} y={0} width={PW} height={PH} rx={PH / 2} fill="url(#pill)" />
        </Svg>
        <View style={styles.leds}>
          <Led on={saved} color="#6EE06A" off="#2E4A2C" />
          <Led on={sound} color="#F08A2C" off="#4A3220" />
          <Led on={nearMargin} color="#E0483A" off="#2A1F1D" />
        </View>
      </View>
    </>
  );
});

/** Témoin lumineux : il palpite un instant quand il s'allume (animation CSS, rejouée en recréant le témoin). */
const PULSE = css.create({
  s: {
    animationName: css.keyframes({
      '0%': { transform: [{ scale: 1 }] }, '30%': { transform: [{ scale: 1.6 }] },
      '65%': { transform: [{ scale: 0.92 }] }, '100%': { transform: [{ scale: 1 }] },
    }),
    animationDuration: 340,
    animationTimingFunction: 'ease-out',
  },
}).s;
function Led({ on, color, off }: { on: boolean; color: string; off: string }) {
  return <Animated.View key={on ? 'on' : 'off'} style={[styles.led, on && PULSE, { backgroundColor: on ? color : off, shadowColor: color, shadowOpacity: on ? 0.9 : 0 }]} />;
}

const styles = StyleSheet.create({
  under: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(35,34,33,0.75)' },
  tBar: { width: 22, height: 5, borderRadius: 1, backgroundColor: '#1B1917' },
  tStem: { width: 3, height: 14, backgroundColor: '#2A2724' },
  tMark: { height: 3, borderRadius: 1, backgroundColor: '#E8B53C' },
  pill: {
    position: 'absolute', top: 21, width: PW, height: PH, borderRadius: 19, justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 8, shadowOffset: { width: 0, height: 4 },
  },
  leds: { flexDirection: 'row', gap: 5, paddingLeft: 12 },
  led: { width: 6.5, height: 6.5, borderRadius: 4, shadowRadius: 3, shadowOffset: { width: 0, height: 0 } },
});
