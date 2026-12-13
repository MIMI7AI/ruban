// La feuille s'enroule vers l'arrière en haut de l'écran, comme autour d'un cylindre.
import { memo, useLayoutEffect, type ReactNode } from 'react';
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

/** y0 : hauteur (dans l'écran) où la feuille commence à se courber ; r : rayon du cylindre ; H : hauteur visible de la feuille. */
export type CurlParams = { scrollY: SharedValue<number>; y0: number; r: number; H: number };
type Props = { curl: CurlParams; top: number; height: number; style?: ViewStyle; children: ReactNode };

const PERSPECTIVE = 700;
// à plat : aucune transformation (sur le web, même une translation nulle crée un nœud de composition par ligne)
const NONE = Platform.OS === 'web' ? 'none' : [{ translateY: 0 }];
const FLAT = { opacity: 1, transform: NONE } as ViewStyle;
const HIDDEN = { opacity: 0, transform: NONE } as ViewStyle;

/** Une ligne de la courbure pour l'angle th : opacité et transformation. */
function bend(r: number, th: number) {
  const cos = Math.cos(th);
  return { opacity: 0.08 + 0.92 * cos * cos * cos, ty: r * (th - Math.sin(th)), scale: PERSPECTIVE / (PERSPECTIVE + r * (1 - cos)) };
}

/** Natif et vieux navigateurs : la courbure est recalculée à chaque image de défilement. */
const CurlViewJs = memo(function CurlView({ curl, top, height, style, children }: Props) {
  const { scrollY, y0, r } = curl;
  const st = useAnimatedStyle(() => {
    const yc = top + height / 2 - scrollY.value; // centre, à l'écran
    if (yc >= y0) return FLAT;
    const th = (y0 - yc) / r;
    if (th >= Math.PI / 2) return HIDDEN;
    const b = bend(r, th);
    return {
      opacity: b.opacity,
      transform: [{ perspective: PERSPECTIVE }, { translateY: b.ty }, { rotateX: `${th}rad` }, { scale: b.scale }],
    };
  });
  return <Animated.View style={[style, st]}>{children}</Animated.View>;
});

// Safari 26 (iPhone Air) et Chrome : la courbure est une animation CSS liée à la place de chaque ligne dans la
// feuille (animation-timeline: view()). Le navigateur la calcule au rythme de l'écran, jusqu'à 120 Hz, en même
// temps que le défilement : aucun JavaScript par image, aucun décalage d'une image.
export const SCROLL_CURL = Platform.OS === 'web' && typeof CSS !== 'undefined'
  && CSS.supports('animation-timeline: view()') && CSS.supports('animation-range: cover 10% cover 100%');
const geo = { H: 0, y0: 0, r: 0, v: 0 };
const heights = new Set<number>();
let sheet: HTMLStyleElement | null = null;

/** Une règle par hauteur d'élément (ligne, tampon, fleur) : la position dans la feuille fixe l'angle.
 *  L'animation n'existe que dans la zone courbée (animation-range) : à plat, la ligne n'a ni transformation ni calque. */
function rule(h: number) {
  const { H, y0, r, v } = geo;
  const key = Math.round(h * 100);
  const D = H + h; // course complète : la ligne entre par le bas, sort par le haut
  const p0 = Math.min(0.999, Math.max(0, (H + h / 2 - y0) / D)); // la ligne atteint le début de la courbure
  const at = (th: number) => `${Math.min(100, ((th * r) / D / (1 - p0)) * 100).toFixed(3)}%`;
  const frame = (th: number, hidden = false) => {
    const b = bend(r, th);
    return `{opacity:${hidden ? 0 : b.opacity.toFixed(4)};transform:perspective(${PERSPECTIVE}px) translateY(${b.ty.toFixed(2)}px) rotateX(${th.toFixed(4)}rad) scale(${b.scale.toFixed(4)})}`;
  };
  const end = Math.min(Math.PI / 2, ((1 - p0) * D) / r); // angle atteint quand la ligne quitte l'écran
  let kf = '';
  for (let k = 0; k <= 16; k++) kf += at((end * k) / 16) + frame((end * k) / 16);
  if (end >= Math.PI / 2) kf += `${at(end + 1e-3)}${frame(end, true)}100%${frame(end, true)}`;
  const name = `curl${v}-${key}`;
  return `@keyframes ${name}{${kf}}[data-curl="${key}"]{animation-name:${name};animation-timing-function:linear;animation-timeline:view();animation-range:cover ${(p0 * 100).toFixed(3)}% cover 100%}`;
}

function writeCss() {
  if (!geo.H) return;
  sheet ??= document.head.appendChild(document.createElement('style'));
  sheet.textContent = [...heights].map(rule).join('');
}

const CurlViewCss = memo(function CurlView({ height, style, children }: Props) {
  useLayoutEffect(() => {
    if (!heights.has(height)) { heights.add(height); writeCss(); }
  }, [height]);
  return <View {...({ dataSet: { curl: String(Math.round(height * 100)) } } as object)} style={style}>{children}</View>;
});

/** Enveloppe un morceau de feuille posé à `top` (dans la feuille) sur `height` points. */
export const CurlView = SCROLL_CURL ? CurlViewCss : CurlViewJs;

/** Donne au CSS la géométrie de la courbure (à appeler une fois, par la feuille). */
export function useCurlGeometry(curl: CurlParams | null) {
  useLayoutEffect(() => {
    if (!SCROLL_CURL || !curl) return;
    Object.assign(geo, { H: curl.H, y0: curl.y0, r: curl.r, v: geo.v + 1 });
    writeCss();
  }, [curl]);
}

/** Ombre de la courbure : la feuille s'assombrit en s'éloignant. */
export const CurlShade = memo(function CurlShade({ width, y0, r, night }: { width: number; y0: number; r: number; night: boolean }) {
  const top = Math.max(0, y0 - r);
  const color = night ? '#0E0C0A' : '#2E241A';
  const max = night ? 0.72 : 0.46;
  return (
    <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width={width} height={y0}>
      <Defs>
        <LinearGradient id="curl" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity={max} />
          <Stop offset="0.55" stopColor={color} stopOpacity={max * 0.35} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={width} height={top} fill={color} fillOpacity={max} />
      <Rect x={0} y={top} width={width} height={y0 - top} fill="url(#curl)" />
    </Svg>
  );
});
