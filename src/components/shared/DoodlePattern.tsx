import React from 'react';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

const WHITE = 'rgba(255,255,255,0.08)'; // 8% white opacity, decorative only

// Four minimal clinical doodles drawn around a local origin.
function Dropper() {
  return (
    <G>
      <Rect x={-5} y={-2} width={10} height={16} rx={2} fill={WHITE} />
      <Rect x={-3} y={-8} width={6} height={6} rx={1} fill={WHITE} />
    </G>
  );
}
function Hexagon() {
  return <Path d="M0,-9 L8,-4 L8,5 L0,10 L-8,5 L-8,-4 Z" fill={WHITE} />;
}
function Leaf() {
  return <Path d="M0,-9 C7,-6 7,6 0,10 C-7,6 -7,-6 0,-9 Z" fill={WHITE} />;
}
function Dot() {
  return <Circle cx={0} cy={0} r={7} fill={WHITE} />;
}

const SHAPES = [Dropper, Hexagon, Leaf, Dot];
const TILE = 56;

/** Repeating decorative doodle pattern for the tracker header background. */
export function DoodlePattern({ width, height }: { width: number; height: number }) {
  const cols = Math.ceil(width / TILE) + 1;
  const rows = Math.ceil(height / TILE) + 1;
  const items: React.ReactNode[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const Shape = SHAPES[(r + c) % SHAPES.length];
      const x = c * TILE + (r % 2 === 0 ? 0 : TILE / 2);
      const y = r * TILE + 24;
      items.push(
        <G key={`${r}-${c}`} x={x} y={y}>
          <Shape />
        </G>,
      );
    }
  }

  return (
    <Svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0 }}>
      {items}
    </Svg>
  );
}
