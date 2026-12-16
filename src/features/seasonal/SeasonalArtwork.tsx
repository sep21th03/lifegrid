import React from 'react';
import Svg, {
  Circle,
  Ellipse,
  G,
  Line,
  Path,
  Polygon,
  Rect,
} from 'react-native-svg';
import { SeasonalThemeId } from '../../types/domain';

interface SeasonalArtworkProps {
  themeId: SeasonalThemeId;
  width?: number;
  height?: number;
}

/**
 * Editorial SVG illustrations designed specifically for the right 30-35%
 * region of each Seasonal Banner (clipped via overflow: 'hidden').
 */
export const SeasonalArtwork: React.FC<SeasonalArtworkProps> = ({
  themeId,
  width = 132,
  height = 132,
}) => {
  switch (themeId) {
    case 'lunar-new-year':
      // Elegant golden-yellow apricot branch (Cành mai vàng) curving from top-right
      return (
        <Svg width={width} height={height} viewBox="0 0 132 132">
          {/* Graceful dark-gold branch */}
          <Path
            d="M132 12 C108 20, 88 38, 72 64 C64 78, 56 88, 42 96"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <Path
            d="M96 34 C80 30, 62 34, 44 46"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <Path
            d="M78 56 C86 72, 92 90, 88 112"
            fill="none"
            stroke="#D97706"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {/* Mai Blossom 1 (top right) */}
          <G transform="translate(106, 20)">
            <Circle cx="0" cy="-7" r="5.5" fill="#FDE047" />
            <Circle cx="6.5" cy="-2" r="5.5" fill="#FDE047" />
            <Circle cx="4" cy="5.5" r="5.5" fill="#FDE047" />
            <Circle cx="-4" cy="5.5" r="5.5" fill="#FDE047" />
            <Circle cx="-6.5" cy="-2" r="5.5" fill="#FDE047" />
            <Circle cx="0" cy="0" r="3" fill="#DC2626" />
          </G>
          {/* Mai Blossom 2 (center) */}
          <G transform="translate(76, 46)">
            <Circle cx="0" cy="-6" r="4.8" fill="#FBBF24" />
            <Circle cx="5.5" cy="-1.8" r="4.8" fill="#FBBF24" />
            <Circle cx="3.5" cy="4.8" r="4.8" fill="#FBBF24" />
            <Circle cx="-3.5" cy="4.8" r="4.8" fill="#FBBF24" />
            <Circle cx="-5.5" cy="-1.8" r="4.8" fill="#FBBF24" />
            <Circle cx="0" cy="0" r="2.6" fill="#B91C1C" />
          </G>
          {/* Mai Blossom 3 (lower right) */}
          <G transform="translate(100, 84)">
            <Circle cx="0" cy="-6" r="4.8" fill="#FDE047" />
            <Circle cx="5.5" cy="-1.8" r="4.8" fill="#FDE047" />
            <Circle cx="3.5" cy="4.8" r="4.8" fill="#FDE047" />
            <Circle cx="-3.5" cy="4.8" r="4.8" fill="#FDE047" />
            <Circle cx="-5.5" cy="-1.8" r="4.8" fill="#FDE047" />
            <Circle cx="0" cy="0" r="2.5" fill="#DC2626" />
          </G>
          {/* Mai Blossom 4 (left tip) */}
          <G transform="translate(48, 46)">
            <Circle cx="0" cy="-4.5" r="3.8" fill="#FDE68A" />
            <Circle cx="4.2" cy="-1.3" r="3.8" fill="#FDE68A" />
            <Circle cx="2.6" cy="3.6" r="3.8" fill="#FDE68A" />
            <Circle cx="-2.6" cy="3.6" r="3.8" fill="#FDE68A" />
            <Circle cx="-4.2" cy="-1.3" r="3.8" fill="#FDE68A" />
            <Circle cx="0" cy="0" r="2" fill="#B91C1C" />
          </G>
          {/* Buds */}
          <Circle cx="54" cy="86" r="3.2" fill="#FDE047" />
          <Circle cx="86" cy="112" r="2.8" fill="#FBBF24" />
        </Svg>
      );

    case 'christmas':
      // Deep pine boughs, golden & crimson ornaments, warm star lights
      return (
        <Svg width={width} height={height} viewBox="0 0 132 132">
          {/* Pine branch needles from top-right */}
          <Path
            d="M132 6 C100 18, 72 24, 34 18"
            fill="none"
            stroke="#22C55E"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <G stroke="#16A34A" strokeWidth="2.4" strokeLinecap="round">
            <Line x1="114" y1="14" x2="104" y2="30" />
            <Line x1="96" y1="18" x2="86" y2="35" />
            <Line x1="78" y1="20" x2="68" y2="36" />
            <Line x1="58" y1="20" x2="50" y2="34" />
            <Line x1="122" y1="12" x2="116" y2="28" />
          </G>
          {/* Gold Bauble 1 */}
          <Line x1="98" y1="20" x2="98" y2="54" stroke="#FDE68A" strokeWidth="1.5" />
          <Rect x="94" y="52" width="8" height="4" rx="1" fill="#F59E0B" />
          <Circle cx="98" cy="70" r="15" fill="#D97706" />
          <Circle cx="94" cy="65" r="5" fill="#FDE68A" opacity={0.45} />
          {/* Red Bauble 2 */}
          <Line x1="62" y1="22" x2="62" y2="46" stroke="#FDE68A" strokeWidth="1.4" />
          <Rect x="59" y="44" width="6" height="3.5" rx="1" fill="#F59E0B" />
          <Circle cx="62" cy="58" r="11" fill="#DC2626" />
          <Circle cx="59" cy="54" r="3.5" fill="#FCA5A5" opacity={0.5} />
          {/* Warm twinkling star dots */}
          <Circle cx="42" cy="48" r="2.2" fill="#FEF08A" />
          <Circle cx="116" cy="96" r="2.5" fill="#FEF08A" />
          <Circle cx="76" cy="98" r="2" fill="#FFFFFF" opacity={0.75} />
          <Circle cx="46" cy="86" r="1.8" fill="#FFFFFF" opacity={0.65} />
        </Svg>
      );

    case 'halloween':
      // Large warm moon + 3 dark bat silhouettes + subtle stars (inspired by ref #4)
      return (
        <Svg width={width} height={height} viewBox="0 0 132 132">
          {/* Full Harvest Moon */}
          <Circle cx="92" cy="46" r="32" fill="#FDE68A" />
          <Circle cx="82" cy="34" r="6" fill="#F59E0B" opacity={0.28} />
          <Circle cx="104" cy="54" r="8" fill="#F59E0B" opacity={0.24} />
          <Circle cx="84" cy="60" r="4" fill="#F59E0B" opacity={0.25} />
          {/* Bat 1 across moon */}
          <Path
            d="M72 44 C76 38, 82 40, 86 44 C88 41, 90 41, 92 44 C96 40, 102 38, 106 44 C101 46, 97 49, 94 52 C91 49, 87 49, 84 52 C81 49, 77 46, 72 44 Z"
            fill="#1E1033"
          />
          {/* Bat 2 lower left */}
          <Path
            d="M36 74 C40 69, 45 71, 48 74 C50 72, 52 72, 54 74 C57 71, 62 69, 66 74 C61 76, 58 78, 55 81 C53 78, 49 78, 47 81 C44 78, 41 76, 36 74 Z"
            fill="#1E1033"
          />
          {/* Minimal Pumpkin silhouette bottom right */}
          <Ellipse cx="96" cy="108" rx="18" ry="12" fill="#EA580C" />
          <Rect x="94" y="92" width="4" height="5" rx="1" fill="#15803D" />
          <Polygon points="89,105 92,102 93,107" fill="#FEF08A" />
          <Polygon points="103,105 100,102 99,107" fill="#FEF08A" />
          {/* Tiny stars */}
          <Circle cx="44" cy="24" r="2" fill="#FDE68A" />
          <Circle cx="28" cy="52" r="1.8" fill="#FDE68A" opacity={0.8} />
        </Svg>
      );

    case 'mid-autumn':
      // Glowing moon with gold rings, hanging lanterns, cloud line (inspired by ref #7)
      return (
        <Svg width={width} height={height} viewBox="0 0 132 132">
          {/* Outer gold rings */}
          <Circle cx="84" cy="64" r="36" fill="none" stroke="#FDE68A" strokeWidth="1" opacity={0.5} />
          <Circle cx="84" cy="64" r="30" fill="#FEF3C7" />
          <Circle cx="84" cy="64" r="27" fill="#FDE68A" opacity={0.55} />
          {/* Hanging Lantern 1 */}
          <Line x1="46" y1="0" x2="46" y2="30" stroke="#FBBF24" strokeWidth="1.2" />
          <Ellipse cx="46" cy="44" rx="12" ry="15" fill="#1E293B" stroke="#FDE68A" strokeWidth="1.4" />
          <Ellipse cx="46" cy="44" rx="5" ry="15" fill="none" stroke="#FDE68A" strokeWidth="0.9" opacity={0.7} />
          {/* Hanging Lantern 2 */}
          <Line x1="112" y1="0" x2="112" y2="42" stroke="#FBBF24" strokeWidth="1.2" />
          <Ellipse cx="112" cy="54" rx="9" ry="12" fill="#1E293B" stroke="#FDE68A" strokeWidth="1.2" />
          {/* Stylized gold-outlined cloud */}
          <Path
            d="M28 96 Q40 84 54 92 Q66 86 78 96 Z"
            fill="#2E3548"
            stroke="#FDE68A"
            strokeWidth="1.2"
          />
          <Circle cx="30" cy="20" r="1.8" fill="#FDE68A" />
          <Circle cx="64" cy="18" r="1.5" fill="#FDE68A" />
        </Svg>
      );

    case 'new-year':
      // Refined golden firework rays on deep navy (inspired by ref #6)
      return (
        <Svg width={width} height={height} viewBox="0 0 132 132">
          <G stroke="#FDE68A" strokeWidth="1.8" strokeLinecap="round">
            <Line x1="88" y1="42" x2="88" y2="8" />
            <Line x1="88" y1="42" x2="88" y2="76" />
            <Line x1="88" y1="42" x2="54" y2="42" />
            <Line x1="88" y1="42" x2="122" y2="42" />
            <Line x1="88" y1="42" x2="64" y2="18" />
            <Line x1="88" y1="42" x2="112" y2="66" />
            <Line x1="88" y1="42" x2="112" y2="18" />
            <Line x1="88" y1="42" x2="64" y2="66" />
          </G>
          <G stroke="#F59E0B" strokeWidth="1.3" strokeLinecap="round" opacity={0.85}>
            <Line x1="88" y1="42" x2="74" y2="12" />
            <Line x1="88" y1="42" x2="102" y2="12" />
            <Line x1="88" y1="42" x2="118" y2="28" />
            <Line x1="88" y1="42" x2="118" y2="56" />
            <Line x1="88" y1="42" x2="58" y2="28" />
            <Line x1="88" y1="42" x2="58" y2="56" />
          </G>
          <Circle cx="88" cy="42" r="4" fill="#FFFFFF" />
          {/* Secondary small burst */}
          <G stroke="#FDE68A" strokeWidth="1.3" strokeLinecap="round" opacity={0.7}>
            <Line x1="50" y1="92" x2="50" y2="78" />
            <Line x1="50" y1="92" x2="50" y2="106" />
            <Line x1="50" y1="92" x2="36" y2="92" />
            <Line x1="50" y1="92" x2="64" y2="92" />
            <Line x1="50" y1="92" x2="40" y2="82" />
            <Line x1="50" y1="92" x2="60" y2="102" />
          </G>
        </Svg>
      );

    case 'summer':
      // Layered ocean waves & golden sun (inspired by ref #5)
      return (
        <Svg width={width} height={height} viewBox="0 0 132 132">
          <Circle cx="102" cy="28" r="24" fill="#FACC15" />
          <Circle cx="102" cy="28" r="32" fill="#FDE047" opacity={0.25} />
          <Path
            d="M16 90 Q46 66 78 86 T132 76 L132 132 L16 132 Z"
            fill="#0284C7"
          />
          <Path
            d="M8 106 Q42 84 74 102 T132 94 L132 132 L8 132 Z"
            fill="#075985"
          />
        </Svg>
      );

    case 'valentine':
    case 'anniversary':
      return (
        <Svg width={width} height={height} viewBox="0 0 132 132">
          <Path
            d="M84 96 C84 96 42 68 42 42 C42 29 52 21 63 21 C71 21 78 26 84 33 C90 26 97 21 105 21 C116 21 126 29 126 42 C126 68 84 96 84 96 Z"
            fill="#F472B6"
            opacity={0.3}
          />
          <Path
            d="M84 86 C84 86 52 64 52 44 C52 34 59 28 68 28 C74 28 79 32 84 38 C89 32 94 28 100 28 C109 28 116 34 116 44 C116 64 84 86 84 86 Z"
            fill={themeId === 'valentine' ? '#F472B6' : '#C4B5FD'}
          />
          <Circle cx="46" cy="84" r="3" fill="#FDE68A" />
          <Circle cx="114" cy="96" r="2.5" fill="#FDE68A" />
        </Svg>
      );

    case 'birthday':
      return (
        <Svg width={width} height={height} viewBox="0 0 132 132">
          <Rect x="44" y="68" width="60" height="34" rx="8" fill="#FDE68A" />
          <Rect x="44" y="68" width="60" height="10" rx="5" fill="#FFFFFF" />
          <Rect x="60" y="46" width="5" height="22" rx="2" fill="#FDA4AF" />
          <Rect x="83" y="46" width="5" height="22" rx="2" fill="#38BDF8" />
          <Circle cx="62.5" cy="40" r="4.5" fill="#FBBF24" />
          <Circle cx="85.5" cy="40" r="4.5" fill="#FBBF24" />
          <Circle cx="36" cy="36" r="3" fill="#FDE68A" />
          <Circle cx="112" cy="44" r="3" fill="#FDA4AF" />
        </Svg>
      );

    case 'spring':
      return (
        <Svg width={width} height={height} viewBox="0 0 132 132">
          <Path
            d="M132 16 C100 26, 76 48, 52 84"
            fill="none"
            stroke="#A7F3D0"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <G transform="translate(96, 30)">
            <Circle cx="0" cy="-7" r="5.5" fill="#FBCFE8" />
            <Circle cx="6.5" cy="-2" r="5.5" fill="#FBCFE8" />
            <Circle cx="4" cy="5.5" r="5.5" fill="#FBCFE8" />
            <Circle cx="-4" cy="5.5" r="5.5" fill="#FBCFE8" />
            <Circle cx="-6.5" cy="-2" r="5.5" fill="#FBCFE8" />
            <Circle cx="0" cy="0" r="2.8" fill="#FDE047" />
          </G>
          <G transform="translate(68, 62)">
            <Circle cx="0" cy="-6" r="4.5" fill="#F9A8D4" />
            <Circle cx="5.5" cy="-1.8" r="4.5" fill="#F9A8D4" />
            <Circle cx="3.5" cy="4.8" r="4.5" fill="#F9A8D4" />
            <Circle cx="-3.5" cy="4.8" r="4.5" fill="#F9A8D4" />
            <Circle cx="-5.5" cy="-1.8" r="4.5" fill="#F9A8D4" />
            <Circle cx="0" cy="0" r="2.2" fill="#FDE047" />
          </G>
        </Svg>
      );

    case 'winter':
      return (
        <Svg width={width} height={height} viewBox="0 0 132 132">
          <G stroke="#BFDBFE" strokeWidth="2.4" strokeLinecap="round">
            <Line x1="88" y1="24" x2="88" y2="84" />
            <Line x1="58" y1="54" x2="118" y2="54" />
            <Line x1="67" y1="33" x2="109" y2="75" />
            <Line x1="109" y1="33" x2="67" y2="75" />
          </G>
          <Circle cx="88" cy="54" r="6" fill="#EFF6FF" />
          <Circle cx="46" cy="88" r="3" fill="#BFDBFE" opacity={0.7} />
          <Circle cx="108" cy="100" r="2.5" fill="#EFF6FF" opacity={0.7} />
        </Svg>
      );

    case 'autumn':
    default:
      return (
        <Svg width={width} height={height} viewBox="0 0 132 132">
          <Path
            d="M88 22 L95 44 L118 38 L104 58 L122 68 L98 76 L102 92 L88 82 L74 92 L78 76 L54 68 L72 58 L58 38 L81 44 Z"
            fill="#FBBF24"
          />
          <Line
            x1="88"
            y1="82"
            x2="88"
            y2="110"
            stroke="#FED7AA"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </Svg>
      );
  }
};
