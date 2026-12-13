// Écran d'ouverture : la machine tape un petit mot, le chariot glisse, la cloche sonne.
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { css, FadeIn } from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { GLIDE, HOP } from '../components/Machine';
import { Carriage, TypewriterBody } from '../components/Typewriter';
import { feedback } from '../lib/sound';
import { FONT, NIGHT } from '../lib/theme';

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Encore debout ? ;)';
  if (h < 12) return 'Bonjour toi ;)';
  if (h < 18) return 'Re-bonjour ;)';
  return 'Bonsoir toi ;)';
}

const STEP = 115;
// le papier monte dans la machine (animation CSS : jouée par le navigateur, à la fréquence de l'écran)
const RISE = css.create({
  s: {
    animationName: css.keyframes({ from: { opacity: 0, transform: [{ translateY: 40 }] }, to: { opacity: 1, transform: [{ translateY: 0 }] } }),
    animationDuration: 500,
    animationTimingFunction: GLIDE,
  },
}).s;

export default function Opening() {
  const [word] = useState(greeting);
  const [typed, setTyped] = useState(0);
  const [back, setBack] = useState(false); // retour chariot final
  const done = useRef(false);

  const go = () => {
    if (done.current) return;
    done.current = true;
    router.replace('/boite');
  };

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    for (let i = 1; i <= word.length; i++) {
      timers.push(setTimeout(() => {
        setTyped(i);
        if (word[i - 1] === ' ') feedback.space(); else feedback.key();
      }, 500 + i * STEP));
    }
    const end = 500 + word.length * STEP;
    timers.push(setTimeout(() => feedback.bell(), end + 180));
    timers.push(setTimeout(() => {
      setBack(true);
      feedback.carriageReturn();
    }, end + 520));
    timers.push(setTimeout(go, end + 1350));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // chariot et papier glissent d'une case par lettre, puis reviennent d'un coup : transitions CSS
  const slide = {
    transform: [{ translateX: back ? 0 : -typed * 6 }],
    transitionProperty: 'transform',
    transitionDuration: back ? 320 : 140,
    transitionTimingFunction: back ? GLIDE : HOP,
  } as const;

  return (
    <Pressable style={styles.root} onPress={go}>
      <StatusBar style="light" />
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient id="lamp" cx="50%" cy="42%" r="60%">
              <Stop offset="0" stopColor={NIGHT.halo} stopOpacity={0.2} />
              <Stop offset="0.5" stopColor={NIGHT.halo} stopOpacity={0.05} />
              <Stop offset="1" stopColor={NIGHT.halo} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#lamp)" />
        </Svg>
      </View>

      <View style={styles.machine}>
        <Animated.View style={RISE}>
          <Animated.View style={[styles.sheet, slide]}>
            <Text style={styles.typed}>
              {word.slice(0, typed)}
              <Text style={{ opacity: 0.35 }}>{typed < word.length ? '_' : ''}</Text>
            </Text>
          </Animated.View>
        </Animated.View>
        <Animated.View style={slide}>
          <Carriage width={290} />
        </Animated.View>
        <TypewriterBody width={250} />
      </View>

      <Animated.Text entering={FadeIn.delay(900).duration(600)} style={styles.brand}>Ruban</Animated.Text>
      <Animated.Text entering={FadeIn.delay(1400).duration(600)} style={styles.skip}>toucher pour entrer</Animated.Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: NIGHT.bg, alignItems: 'center', justifyContent: 'center' },
  machine: { alignItems: 'center' },
  sheet: {
    width: 200, height: 120, backgroundColor: '#F2E8D3', borderTopLeftRadius: 3, borderTopRightRadius: 3,
    marginBottom: -26, paddingTop: 22, paddingHorizontal: 16, alignItems: 'flex-start',
    shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 12,
  },
  typed: { fontFamily: FONT, fontSize: 17, color: '#1F1B17' },
  brand: { marginTop: 36, fontFamily: FONT, fontSize: 28, letterSpacing: 6, color: NIGHT.text },
  skip: { marginTop: 8, fontFamily: FONT, fontSize: 12, color: NIGHT.muted },
});
