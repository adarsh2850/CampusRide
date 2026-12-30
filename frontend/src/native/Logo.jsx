import React from 'react';
import Svg, { Circle, Path, Rect, Text } from 'react-native-svg';

export default function CampusRideLogo({ size = 96, showWordmark = true }) {
  return (
    <Svg width={size} height={showWordmark ? size * 0.42 : size} viewBox={showWordmark ? '0 0 240 96' : '0 0 96 96'}>
      <Rect x="0" y="0" width="96" height="96" rx="24" fill="#101722" />
      <Circle cx="31" cy="65" r="13" fill="none" stroke="#FFFFFF" strokeWidth="6" />
      <Circle cx="67" cy="65" r="13" fill="none" stroke="#FFFFFF" strokeWidth="6" />
      <Path d="M31 65L44 43L57 65H31L44 43H68" fill="none" stroke="#F0A35E" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M44 43L50 31H61" fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
      <Path d="M67 65L73 49" fill="none" stroke="#1557A0" strokeWidth="5" strokeLinecap="round" />
      <Path d="M72 22C72 12 64 5 54 5C44 5 36 12 36 22C36 35 54 49 54 49C54 49 72 35 72 22Z" fill="#D71920" />
      <Circle cx="54" cy="22" r="6" fill="#FFFFFF" />
      {showWordmark && (
        <>
          <Text x="108" y="43" fill="#101722" fontSize="27" fontWeight="900" fontFamily="sans-serif">Campus</Text>
          <Text x="108" y="72" fill="#1557A0" fontSize="27" fontWeight="900" fontFamily="sans-serif">Ride</Text>
          <Circle cx="220" cy="20" r="6" fill="#F4C542" />
        </>
      )}
    </Svg>
  );
}
