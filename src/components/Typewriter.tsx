// Machine à écrire stylisée (illustration originale) pour l'écran d'ouverture.
import Svg, { Circle, Defs, LinearGradient, Rect, Stop, G, Path } from 'react-native-svg';

export function TypewriterBody({ width = 260 }: { width?: number }) {
  const rows = [
    { y: 118, n: 10, x0: 38 },
    { y: 136, n: 9, x0: 46 },
    { y: 154, n: 8, x0: 54 },
  ];
  return (
    <Svg width={width} height={width * 0.72} viewBox="0 0 260 188">
      <Defs>
        <LinearGradient id="body" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#3B342C" />
          <Stop offset="1" stopColor="#201B16" />
        </LinearGradient>
        <LinearGradient id="metal" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#8A8174" />
          <Stop offset="1" stopColor="#4A433A" />
        </LinearGradient>
      </Defs>
      {/* corps */}
      <Path d="M30 84 Q 32 70 48 68 L 212 68 Q 228 70 230 84 L 246 170 Q 248 184 232 184 L 28 184 Q 12 184 14 170 Z" fill="url(#body)" />
      {/* fente de frappe */}
      <Rect x={96} y={74} width={68} height={10} rx={5} fill="#120F0C" />
      <Path d="M126 84 L130 92 L134 84 Z" fill="#E2B46A" opacity={0.9} />
      {/* touches */}
      {rows.map((r) =>
        Array.from({ length: r.n }, (_, i) => (
          <G key={`${r.y}-${i}`}>
            <Circle cx={r.x0 + i * 20.5} cy={r.y} r={7.2} fill="#14110E" />
            <Circle cx={r.x0 + i * 20.5} cy={r.y - 1} r={6} fill="#EDE3D1" opacity={0.92} />
          </G>
        )),
      )}
      {/* barre d'espace */}
      <Rect x={78} y={168} width={104} height={9} rx={4.5} fill="#EDE3D1" opacity={0.9} />
      <Rect x={14} y={60} width={232} height={6} rx={3} fill="url(#metal)" />
    </Svg>
  );
}

/** Chariot : rouleau + levier, animé séparément. */
export function Carriage({ width = 300 }: { width?: number }) {
  return (
    <Svg width={width} height={width * 0.12} viewBox="0 0 300 36">
      <Defs>
        <LinearGradient id="roll" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#2B2520" />
          <Stop offset="0.45" stopColor="#4D453B" />
          <Stop offset="1" stopColor="#16120F" />
        </LinearGradient>
      </Defs>
      <Rect x={22} y={8} width={256} height={22} rx={11} fill="url(#roll)" />
      <Circle cx={18} cy={19} r={10} fill="#3B342C" stroke="#8A8174" strokeWidth={1.5} />
      <Circle cx={282} cy={19} r={10} fill="#3B342C" stroke="#8A8174" strokeWidth={1.5} />
      <Path d="M8 12 L -8 2" stroke="#8A8174" strokeWidth={4} strokeLinecap="round" />
    </Svg>
  );
}
