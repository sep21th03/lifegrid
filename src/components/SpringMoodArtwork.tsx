import React from 'react';
import {
  Circle,
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  Stop,
  Svg,
} from 'react-native-svg';
import { PixelMoodId } from '../types/domain';

interface SpringMoodArtworkProps {
  mood: PixelMoodId;
  size?: number;
}

const MOOD_COLORS: Record<PixelMoodId, [string, string, string]> = {
  great: ['#FFF3C9', '#F6C96D', '#B66B53'],
  happy: ['#FFF0F3', '#F4A6BF', '#A94D72'],
  neutral: ['#F0F9F5', '#A8D9F5', '#53758A'],
  tired: ['#EDF3FF', '#AFC4DC', '#526782'],
  difficult: ['#FBEAF0', '#D998AE', '#89566A'],
};

export const SpringMoodArtwork: React.FC<SpringMoodArtworkProps> = ({
  mood,
  size = 44,
}) => {
  const [light, main, dark] = MOOD_COLORS[mood];
  const gradientId = `springMood-${mood}`;

  return (
    <Svg width={size} height={size} viewBox="0 0 72 72" fill="none">
      <Defs>
        <LinearGradient id={gradientId} x1="22%" y1="8%" x2="78%" y2="92%">
          <Stop offset="0%" stopColor={light} />
          <Stop offset="100%" stopColor={main} />
        </LinearGradient>
      </Defs>
      <Ellipse cx="36" cy="65" rx="18" ry="3" fill="#284B3A" opacity="0.12" />
      <Ellipse cx="36" cy="14" rx="7.5" ry="12" fill={main} opacity="0.92" />
      <Ellipse
        cx="55"
        cy="28"
        rx="7.5"
        ry="12"
        fill={light}
        transform="rotate(54 55 28)"
      />
      <Ellipse
        cx="48"
        cy="51"
        rx="7.5"
        ry="12"
        fill={main}
        opacity="0.86"
        transform="rotate(126 48 51)"
      />
      <Ellipse
        cx="24"
        cy="51"
        rx="7.5"
        ry="12"
        fill={light}
        transform="rotate(234 24 51)"
      />
      <Ellipse
        cx="17"
        cy="28"
        rx="7.5"
        ry="12"
        fill={main}
        opacity="0.86"
        transform="rotate(306 17 28)"
      />
      <Path
        d="M17 57c-4 1-7 4-8 8 5 0 9-2 12-6m34-2c4 1 7 4 8 8-5 0-9-2-12-6"
        fill="#8CCB9B"
        stroke="#5A9B70"
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle
        cx="36"
        cy="36"
        r="21.5"
        fill={`url(#${gradientId})`}
        stroke="#FFFFFF"
        strokeOpacity="0.76"
        strokeWidth="1.5"
      />
      <Circle cx="24" cy="42" r="3.2" fill="#F28EAA" opacity="0.42" />
      <Circle cx="48" cy="42" r="3.2" fill="#F28EAA" opacity="0.42" />
      {mood === 'great' ? (
        <>
          <Path
            d="M25 34c2-3 5-3 7 0m8 0c2-3 5-3 7 0m-22 8c5 8 15 8 20 0"
            stroke={dark}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <Path
            d="m54 20 1.2 2.8L58 24l-2.8 1.2L54 28l-1.2-2.8L50 24l2.8-1.2L54 20Z"
            fill="#FFF4D6"
          />
        </>
      ) : mood === 'happy' ? (
        <Path
          d="M25 35c2.2 2.4 4.8 2.4 7 0m8 0c2.2 2.4 4.8 2.4 7 0m-21 7c5 7 15 7 20 0"
          stroke={dark}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      ) : mood === 'neutral' ? (
        <>
          <Circle cx="28.5" cy="35" r="1.7" fill={dark} />
          <Circle cx="43.5" cy="35" r="1.7" fill={dark} />
          <Path
            d="M30 44h12"
            stroke={dark}
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        </>
      ) : mood === 'tired' ? (
        <>
          <Path
            d="M25 35c2-2 5-2 7 0m8 0c2-2 5-2 7 0m-21 2h7m8 0h7m-17 8c4-2 8-2 12 0"
            stroke={dark}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <Path
            d="m53 39 2 3 2-3"
            stroke="#82BFE1"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : (
        <>
          <Path
            d="m25 33 6 2m10-2 6 2m-17 2 1.5 1m13-1 1.5 1m-15 9c4-5 10-5 14 0"
            stroke={dark}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <Path d="m18 19 2 2 2-2-2-2-2 2Z" fill="#FFFFFF" opacity="0.8" />
        </>
      )}
    </Svg>
  );
};
