import Svg, { Path, Circle } from 'react-native-svg';

// Truck with a check mark on the trailer — the pre-trip inspection card icon.
export default function InspectionIcon({ color, size = 30 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
      <Path d="M15 18H9" />
      <Path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
      <Circle cx={17} cy={18} r={2} />
      <Circle cx={7} cy={18} r={2} />
      <Path d="m5 11 2.2 2.2L11 8.8" />
    </Svg>
  );
}
