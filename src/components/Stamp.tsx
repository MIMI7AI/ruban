// Tampon photo : la photo dans un timbre dentelé, avec un cachet daté (dessin original).
import { Image, View } from 'react-native';
import Svg, { Circle, Defs, Path, Rect, Text as SvgText, TextPath } from 'react-native-svg';

const MOIS = ['JANV', 'FÉVR', 'MARS', 'AVR', 'MAI', 'JUIN', 'JUIL', 'AOÛT', 'SEPT', 'OCT', 'NOV', 'DÉC'];

export function Stamp({ uri, date, bg, width = 104 }: { uri: string; date: number; bg: string; width?: number }) {
  const W = width, H = Math.round(width * 1.22), pad = 7, r = 3.2, step = 9;
  const holes = [];
  for (let x = step / 2; x < W; x += step) holes.push([x, 0], [x, H]);
  for (let y = step / 2; y < H; y += step) holes.push([0, y], [W, y]);
  const d = new Date(date);
  const label = `${d.getDate()} ${MOIS[d.getMonth()]} ${d.getFullYear()}`;
  return (
    <View style={{ width: W + 30, height: H + 20, transform: [{ rotate: '-5deg' }] }}>
      <View style={{ position: 'absolute', left: 0, top: 0, width: W, height: H,
        shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 3, shadowOffset: { width: 1, height: 2 } }}>
        <Svg width={W} height={H} style={{ position: 'absolute' }}>
          <Rect x={0} y={0} width={W} height={H} fill="#FBF6EC" />
        </Svg>
        <Image source={{ uri }} style={{ position: 'absolute', left: pad, top: pad, width: W - pad * 2, height: H - pad * 2 }} />
        <View style={{ position: 'absolute', left: pad, top: pad, width: W - pad * 2, height: H - pad * 2, backgroundColor: 'rgba(150,105,50,0.16)' }} />
        {/* dentelure : des demi-cercles de la couleur du papier mordent le bord du timbre */}
        <Svg width={W} height={H} style={{ position: 'absolute' }}>
          {holes.map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={r} fill={bg} />)}
        </Svg>
      </View>
      {/* cachet postal */}
      <Svg width={86} height={86} viewBox="0 0 86 86" style={{ position: 'absolute', left: W - 46, top: H - 62, opacity: 0.72 }}>
        <Defs>
          <Path id="arc" d="M 15 43 A 28 28 0 1 1 71 43" />
        </Defs>
        <Circle cx={43} cy={43} r={36} stroke="#3B3550" strokeWidth={2} fill="none" />
        <Circle cx={43} cy={43} r={24} stroke="#3B3550" strokeWidth={1.4} fill="none" />
        <SvgText fill="#3B3550" fontSize={9} fontWeight="bold" letterSpacing={2}>
          <TextPath href="#arc" startOffset="50%" textAnchor="middle">RUBAN · POSTE</TextPath>
        </SvgText>
        <SvgText x={43} y={46} fill="#3B3550" fontSize={7.5} fontWeight="bold" textAnchor="middle">{label}</SvgText>
        {[0, 6, 12].map((o) => (
          <Path key={o} d={`M 66 ${30 + o} q 6 -4 12 0 t 12 0`} stroke="#3B3550" strokeWidth={1.3} fill="none" />
        ))}
      </Svg>
    </View>
  );
}
