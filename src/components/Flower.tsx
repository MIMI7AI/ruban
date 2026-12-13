// Marque-page fleuri : une petite fleur séchée avec sa tige (dessin original).
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { flowerOf, type FlowerId } from '../lib/theme';

export function Flower({ id, size = 56 }: { id: FlowerId; size?: number }) {
  const f = flowerOf(id);
  if (id === 'aucune') return null;
  const petals = [0, 72, 144, 216, 288];
  return (
    <Svg width={size} height={size * 1.6} viewBox="0 0 60 96">
      <Path d="M30 40 C 28 58, 34 70, 27 94" stroke="#6E7B4A" strokeWidth={2.2} fill="none" strokeLinecap="round" />
      <Path d="M29.5 66 C 20 60, 14 62, 10 68 C 18 70, 24 70, 29.5 66 Z" fill="#7F8E55" opacity={0.9} />
      <G transform="translate(30 30) rotate(-12)">
        {petals.map((a) => (
          <Ellipse key={a} cx={0} cy={-12} rx={8.5} ry={13} fill={f.petal} opacity={0.92}
            transform={`rotate(${a})`} stroke="rgba(0,0,0,0.12)" strokeWidth={0.6} />
        ))}
        {petals.map((a) => (
          <Path key={`v${a}`} d="M0 -3 L0 -20" stroke="rgba(0,0,0,0.12)" strokeWidth={0.6} transform={`rotate(${a})`} />
        ))}
        <Circle r={5.2} fill={f.heart} />
        <Circle r={2.2} cx={-1} cy={-1} fill="rgba(255,255,255,0.25)" />
      </G>
    </Svg>
  );
}

/** Pastille de couleur pour les listes et sélecteurs. */
export function FlowerDot({ id, size = 12 }: { id: FlowerId; size?: number }) {
  const f = flowerOf(id);
  if (id === 'aucune') return null;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {[0, 72, 144, 216, 288].map((a) => (
        <Ellipse key={a} cx={12} cy={6} rx={4} ry={6} fill={f.petal} transform={`rotate(${a} 12 12)`} />
      ))}
      <Circle cx={12} cy={12} r={3} fill={f.heart} />
    </Svg>
  );
}
