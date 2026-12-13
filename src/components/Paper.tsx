// Le papier plein écran : texture, finition, encre lettre par lettre, marque-page et tampon photo.
import { Asset } from 'expo-asset';
import { memo, useMemo, useState, type ReactNode } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { css, Keyframe, LayoutAnimationConfig, useAnimatedReaction } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { hexToRgba } from '../lib/color';
import { finishColors } from '../lib/finish';
import type { PaperMetrics } from '../lib/metrics';
import { FONT_ITALIC, INK_FONT, SEPARATOR } from '../lib/theme';
import type { Letter } from '../lib/types';
import { lineText, locate, type Line } from '../lib/wrap';
import { CurlView, useCurlGeometry, type CurlParams } from './Curl';
import { Flower } from './Flower';
import { Stamp } from './Stamp';

const TEXTURE = require('../../assets/textures/paper.png');
const TILE = 256;

/** La lettre qui vient d'être frappée claque sur le papier : animation CSS, aucune mesure ni JavaScript par image. */
const STRIKE = css.create({
  s: {
    animationName: css.keyframes({
      from: { opacity: 0.2, transform: [{ scale: 1.3 }, { translateY: -1.5 }] },
      to: { opacity: 1, transform: [{ scale: 1 }, { translateY: 0 }] },
    }),
    animationDuration: 110,
    animationTimingFunction: 'ease-out',
  },
}).s;
const Strike = ({ children }: { children: ReactNode }) => <Animated.View style={STRIKE}>{children}</Animated.View>;
// la fleur tombe et se pose en tournant
const FLOWER_DROP = new Keyframe({
  0: { opacity: 0, transform: [{ translateY: -60 }, { rotate: '-30deg' }] },
  70: { opacity: 1, transform: [{ translateY: 4 }, { rotate: '4deg' }] },
  100: { opacity: 1, transform: [{ translateY: 0 }, { rotate: '0deg' }] },
}).duration(520);
// le tampon s'écrase sur la feuille
const STAMP_THUMP = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 1.35 }] },
  60: { opacity: 1, transform: [{ scale: 0.96 }] },
  100: { opacity: 1, transform: [{ scale: 1 }] },
}).duration(380);

/** Pseudo-aléatoire stable : une lettre garde toujours la même « frappe ». */
function noise(a: number, b: number, c: number) {
  let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Texture de papier répétée : une seule vue (fond CSS répété sur le web). */
const GRAIN_WEB = Platform.OS === 'web'
  ? ({ backgroundImage: `url("${Asset.fromModule(TEXTURE).uri}")`, backgroundSize: `${TILE}px ${TILE}px` } as unknown as ViewStyle)
  : null;
export const Grain = memo(function Grain({ opacity = 1 }: { opacity?: number }) {
  return GRAIN_WEB
    ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, GRAIN_WEB, { opacity }]} />
    : <Image source={TEXTURE} resizeMode="repeat" style={[StyleSheet.absoluteFill, { width: undefined, height: undefined, opacity, pointerEvents: 'none' }]} />;
});

/** Vieillissement : bords roussis et quelques taches. */
export const Patina = memo(function Patina({ width, height }: { width: number; height: number }) {
  return (
    <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width={width} height={height}>
      <Defs>
        <LinearGradient id="edgesH" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#7A4F1E" stopOpacity={0.28} />
          <Stop offset="0.12" stopColor="#7A4F1E" stopOpacity={0} />
          <Stop offset="0.88" stopColor="#7A4F1E" stopOpacity={0} />
          <Stop offset="1" stopColor="#7A4F1E" stopOpacity={0.28} />
        </LinearGradient>
        <RadialGradient id="stain" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#8A5A22" stopOpacity={0.1} />
          <Stop offset="0.8" stopColor="#8A5A22" stopOpacity={0.05} />
          <Stop offset="1" stopColor="#8A5A22" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect x={0} y={0} width={width} height={height} fill="url(#edgesH)" />
      {[0.18, 0.47, 0.71].map((f, i) => (
        <Rect key={i} x={width * (i === 1 ? 0.62 : 0.08)} y={height * f} width={90 + i * 30} height={70 + i * 20} rx={60} fill="url(#stain)" />
      ))}
    </Svg>
  );
});

/** Une lettre frappée. Encre en couleur translucide et décalage en position relative, pas en opacity ni en
 *  transformation : aucun calque ni nœud de composition par lettre. Mémoïsée : seule la nouvelle lettre se dessine. */
const Glyph = memo(function Glyph({ ch, i, row, ink, alpha, base }: { ch: string; i: number; row: number; ink: string; alpha: number; base: TextStyle }) {
  const code = ch.charCodeAt(0);
  const a = alpha * (0.78 + noise(code, i, row) * 0.22);
  return (
    <Text allowFontScaling={false} style={[base, {
      color: hexToRgba(ink, a), textShadowColor: hexToRgba(ink, 0.8 * a),
      top: (noise(row, code, i) - 0.5) * 0.9, left: (noise(i, row, code) - 0.5) * 0.5,
    }]}>
      {ch}
    </Text>
  );
});

/** Une ligne tapée : chaque caractère dans sa case, avec sa propre pression d'encre. */
export const InkLine = memo(function InkLine({ s, row, ink, inkOpacity, m, fresh = -1 }: {
  s: string; row: number; ink: string; inkOpacity: number; m: PaperMetrics; fresh?: number;
}) {
  // encre grasse qui bave un peu : une « deuxième frappe » décalée d'un demi-point
  const base = useMemo<TextStyle>(() => ({ position: 'relative', width: m.charW, textAlign: 'center', fontFamily: INK_FONT, fontSize: m.fontSize,
    lineHeight: m.lineH, textShadowRadius: 0.7, textShadowOffset: { width: 0.45, height: 0.25 } }), [m]);
  const space = useMemo(() => ({ width: m.charW }), [m]);
  const isSep = s.trim() === SEPARATOR;
  const content = isSep ? '-'.repeat(m.cols) : s;
  const alpha = (isSep ? 0.8 : 1) * inkOpacity;
  const cells = [];
  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    if (ch === ' ') { cells.push(<View key={i} style={space} />); continue; }
    const glyph = <Glyph key={i} ch={ch} i={i} row={row} ink={ink} alpha={alpha} base={base} />;
    cells.push(i === fresh ? <Strike key={`f${i}`}>{glyph}</Strike> : glyph);
  }
  return <View style={{ height: m.lineH, flexDirection: 'row' }}>{cells}</View>;
});

/** Une ligne de la feuille, enroulée vers l'arrière si elle est montée assez haut. */
const PaperLine = memo(function PaperLine({ s, row, ink, inkOpacity, m, fresh, curl, padTop }: {
  s: string; row: number; ink: string; inkOpacity: number; m: PaperMetrics; fresh: number; curl: CurlParams | null; padTop: number;
}) {
  const line = <InkLine s={s} row={row} ink={ink} inkOpacity={inkOpacity} m={m} fresh={fresh} />;
  const pos = { position: 'absolute' as const, left: 0, top: row * m.lineH };
  return curl
    ? <CurlView curl={curl} top={padTop + row * m.lineH} height={m.lineH} style={pos}>{line}</CurlView>
    : <View style={pos}>{line}</View>;
});

const Decorations = memo(function Decorations({ m, padTop, letter, paper, curl }: {
  m: PaperMetrics; padTop: number; letter: Letter; paper: string; curl: CurlParams | null;
}) {
  const place = (node: ReactNode, top: number, h: number, pos: object) => {
    const style = { position: 'absolute' as const, top, ...pos };
    return curl
      ? <CurlView curl={curl} top={top} height={h} style={style}>{node}</CurlView>
      : <View style={style}>{node}</View>;
  };
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {letter.photo && place(
        <Animated.View key={letter.photo} entering={STAMP_THUMP}><Stamp uri={letter.photo} date={letter.createdAt} bg={paper} /></Animated.View>,
        padTop - 190, 147, { left: Math.max(10, m.marginX - 16) })}
      {letter.flower !== 'aucune' && place(
        <Animated.View key={letter.flower} entering={FLOWER_DROP}><View style={styles.flower}><Flower id={letter.flower} size={44} /></View></Animated.View>,
        padTop - 92, 70, { right: m.marginX - 34 })}
    </View>
  );
});

type Props = {
  m: PaperMetrics;
  padTop: number;
  /** hauteur visible : sert aussi à ne dessiner que les lignes à l'écran */
  padBottom: number;
  text: string;
  lines: Line[];
  letter: Letter;
  placeholder: string;
  /** position dans le texte du caractère qui vient d'être frappé, -1 sinon */
  freshAt: number;
  curl: CurlParams;
  onTap: (line: number, col: number) => void;
};

export const Paper = memo(function Paper({ m, padTop, padBottom, text, lines, letter, placeholder, freshAt, curl, onTap }: Props) {
  const c = finishColors(letter.paper, letter.ink, letter.finish);
  const height = padTop + Math.max(1, lines.length) * m.lineH + padBottom;

  // seules les lignes visibles (et quelques voisines) sont dessinées
  const [first, setFirst] = useState(0);
  useCurlGeometry(curl);
  useAnimatedReaction(
    () => Math.max(0, Math.floor((curl.scrollY.value - padTop) / m.lineH)),
    (v, prev) => { if (v !== prev) scheduleOnRN(setFirst, v); },
    [padTop, m.lineH],
  );
  const from = first - 4, to = first + Math.ceil(padBottom / m.lineH) + 6;

  const fresh = useMemo(() => {
    if (freshAt < 0 || freshAt >= text.length) return { line: -1, col: -1 };
    const p = locate(lines, freshAt);
    return p.col < lines[p.line].end - lines[p.line].start ? p : { line: -1, col: -1 };
  }, [freshAt, lines, text.length]);

  const rows = [];
  for (let i = Math.max(0, from); i <= Math.min(lines.length - 1, to); i++) {
    rows.push(
      <PaperLine key={i} row={i} s={lineText(text, lines[i])} ink={c.ink} inkOpacity={c.inkOpacity} m={m}
        fresh={fresh.line === i ? fresh.col : -1} curl={curl} padTop={padTop} />,
    );
  }

  return (
    <View style={{ width: m.width, height, backgroundColor: c.paper }}>
      <Grain />
      {letter.finish === 'patine' && <Patina width={m.width} height={height} />}

      <LayoutAnimationConfig skipEntering>
        <Decorations m={m} padTop={padTop} letter={letter} paper={c.paper} curl={curl} />
      </LayoutAnimationConfig>

      <View pointerEvents="none" style={{ position: 'absolute', left: m.marginX, top: padTop, width: m.cols * m.charW + 2, height: lines.length * m.lineH }}>
        {text.length === 0 ? (
          <Text numberOfLines={1} style={{ height: m.lineH, lineHeight: m.lineH, fontFamily: FONT_ITALIC, fontSize: m.fontSize - 2, color: hexToRgba(c.ink, 0.35) }}>
            {placeholder}
          </Text>
        ) : rows}
      </View>

      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={(e) => {
          let { locationX: x, locationY: y } = e.nativeEvent;
          if (!Number.isFinite(x) || !Number.isFinite(y)) {
            // navigateur : position du clic par rapport à la feuille
            const ne = e.nativeEvent as unknown as { clientX?: number; clientY?: number; pageX: number; pageY: number };
            const r = (e.currentTarget as unknown as { getBoundingClientRect?: () => { left: number; top: number } }).getBoundingClientRect?.();
            if (!r) { onTap(Infinity, 0); return; }
            x = (ne.clientX ?? ne.pageX) - r.left;
            y = (ne.clientY ?? ne.pageY) - r.top;
          }
          onTap(Math.floor((y - padTop) / m.lineH), Math.round((x - m.marginX) / m.charW));
        }}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  flower: { transform: [{ rotate: '16deg' }] },
});
