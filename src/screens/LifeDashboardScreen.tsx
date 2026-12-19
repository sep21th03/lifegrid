import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path as SvgPath,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import {
  BookOpen,
  CalendarCheck,
  Compass,
  Gift,
  LayoutGrid,
  Mail,
  PenLine,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Star,
  X,
} from 'lucide-react-native';
import { RootStackParamList } from '../navigation/types';
import { ModalSheet } from '../components/ModalSheet';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';
import { AppSwitch } from '../components/AppSwitch';
import { SegmentedControl } from '../components/SegmentedControl';
import { PressableScale } from '../components/v2/PressableScale';
import { SpringMoodArtwork } from '../components/SpringMoodArtwork';
import {
  SeasonalScene3D,
  SeasonalScene3DRef,
} from '../features/scene3d/SeasonalScene3D';
import { EditorialLifeGrid } from '../features/lifeGrid/EditorialLifeGrid';
import { LifeGridCanvas } from '../features/lifeGrid/LifeGridCanvas';
import { LifeGridLegend } from '../features/lifeGrid/LifeGridLegend';
import { OnThisDayCard } from '../features/onThisDay/OnThisDayCard';
import { useAppTheme } from '../hooks/useAppTheme';
import { useResponsive } from '../hooks/useResponsive';
import { useLifeSummary } from '../hooks/useLifeSummary';
import {
  normalizeSeasonalPreferences,
  useUIStore,
} from '../services/uiStore';
import {
  GridCellSelection,
  GridGranularity,
  PixelMoodId,
} from '../types/domain';
import { hairline, radius, spacing } from '../theme/tokens';
import { fontFamilies, typography } from '../theme/typography';
import {
  diffDays,
  formatShortRange,
  isDateInRange,
  parseISODate,
  toISODate,
} from '../utils/dateUtils';
import { getUpcomingHolidays } from '../utils/holidayUtils';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

interface MoodBaubleSpec {
  id: PixelMoodId;
  treeHex: string;
  c1: string;
  c2: string;
  c3: string;
}

const MOOD_BAUBLES: MoodBaubleSpec[] = [
  {
    id: 'great',
    treeHex: '#DDBB77',
    c1: '#F7E2AA',
    c2: '#CFA454',
    c3: '#7F5D1F',
  },
  {
    id: 'happy',
    treeHex: '#4D9B78',
    c1: '#7ECAA6',
    c2: '#3F8567',
    c3: '#1B4736',
  },
  {
    id: 'neutral',
    treeHex: '#B83D4B',
    c1: '#E36B78',
    c2: '#B83D4B',
    c3: '#641B24',
  },
  {
    id: 'tired',
    treeHex: '#6E8FA3',
    c1: '#9BBBD0',
    c2: '#5D7D91',
    c3: '#293E4D',
  },
  {
    id: 'difficult',
    treeHex: '#7B6C8F',
    c1: '#A696BD',
    c2: '#6B5D80',
    c3: '#342B42',
  },
];

const SPRING_BLOSSOMS: MoodBaubleSpec[] = [
  {
    id: 'great',
    treeHex: '#E8A1BC',
    c1: '#FFF3C9',
    c2: '#F6C96D',
    c3: '#B66B53',
  },
  {
    id: 'happy',
    treeHex: '#F4A6BF',
    c1: '#FFF0F3',
    c2: '#F4A6BF',
    c3: '#A94D72',
  },
  {
    id: 'neutral',
    treeHex: '#A8D9F5',
    c1: '#F0F9F5',
    c2: '#A8D9F5',
    c3: '#53758A',
  },
  {
    id: 'tired',
    treeHex: '#AFC4DC',
    c1: '#EDF3FF',
    c2: '#AFC4DC',
    c3: '#526782',
  },
  {
    id: 'difficult',
    treeHex: '#D998AE',
    c1: '#FBEAF0',
    c2: '#D998AE',
    c3: '#89566A',
  },
];

const WINTER_CRYSTALS: MoodBaubleSpec[] = [
  { id: 'great', treeHex: '#65DDB5', c1: '#E8FFF7', c2: '#65DDB5', c3: '#226B59' },
  { id: 'happy', treeHex: '#86BFD9', c1: '#F1FAFF', c2: '#86BFD9', c3: '#285775' },
  { id: 'neutral', treeHex: '#B5DDF5', c1: '#FFFFFF', c2: '#B5DDF5', c3: '#527F99' },
  { id: 'tired', treeHex: '#8EA9C6', c1: '#F0F5FC', c2: '#8EA9C6', c3: '#405A78' },
  { id: 'difficult', treeHex: '#A58BE8', c1: '#F4F0FF', c2: '#A58BE8', c3: '#59458C' },
];

const TET_LANTERNS: MoodBaubleSpec[] = [
  {
    id: 'great',
    treeHex: '#F0B93A',
    c1: '#FFE9A3',
    c2: '#E3A122',
    c3: '#8A5608',
  },
  {
    id: 'happy',
    treeHex: '#D3202D',
    c1: '#FF7D85',
    c2: '#D3202D',
    c3: '#730A13',
  },
  {
    id: 'neutral',
    treeHex: '#4D9B78',
    c1: '#8CDAB5',
    c2: '#3D8C6B',
    c3: '#184A37',
  },
  {
    id: 'tired',
    treeHex: '#5C87AB',
    c1: '#9CC0DC',
    c2: '#4C779B',
    c3: '#1F3C56',
  },
  {
    id: 'difficult',
    treeHex: '#8465A0',
    c1: '#C2ABD9',
    c2: '#7B5C96',
    c3: '#3B264F',
  },
];

const HALLOWEEN_PUMPKINS: MoodBaubleSpec[] = [
  {
    id: 'great',
    treeHex: '#FF8A32',
    c1: '#FFD9A0',
    c2: '#FF8A32',
    c3: '#A8C96C',
  },
  {
    id: 'happy',
    treeHex: '#FFB84D',
    c1: '#FFE2B3',
    c2: '#FF8A32',
    c3: '#A8C96C',
  },
  {
    id: 'neutral',
    treeHex: '#A8C96C',
    c1: '#E9F2CE',
    c2: '#FF8A32',
    c3: '#A8C96C',
  },
  {
    id: 'tired',
    treeHex: '#A78BFA',
    c1: '#DFD4FF',
    c2: '#FF8A32',
    c3: '#A8C96C',
  },
  {
    id: 'difficult',
    treeHex: '#C084FC',
    c1: '#E9D5FF',
    c2: '#FF8A32',
    c3: '#A8C96C',
  },
];

const HalloweenPumpkinMood: React.FC<{
  spec: MoodBaubleSpec;
  index: number;
  selected: boolean;
  isDark: boolean;
  gold: string;
}> = ({ spec, index, selected, isDark, gold }) => {
  const faceColor = selected ? '#FFD9A0' : isDark ? '#F3E9DC' : '#492A36';
  const strokeBody = isDark ? '#FF8A32' : '#C7580B';
  const ringBorder = selected
    ? gold
    : isDark
      ? 'rgba(243, 233, 220, 0.22)'
      : 'rgba(109, 63, 199, 0.22)';
  return (
    <View
      style={[
        styles.baubleContainer,
        selected && {
          transform: [{ translateY: -3 }, { scale: 1.07 }],
        },
      ]}
    >
      <Svg width={48} height={52} viewBox="-4 -4 48 48">
        {selected ? (
          <Circle
            cx={20}
            cy={20}
            r={22}
            fill={`${gold}24`}
            stroke={gold}
            strokeWidth={1.6}
          />
        ) : (
          <Circle
            cx={20}
            cy={20}
            r={21.5}
            fill={isDark ? 'rgba(26, 19, 48, 0.35)' : 'rgba(255, 255, 255, 0.5)'}
            stroke={ringBorder}
            strokeWidth={1}
          />
        )}
        {/* Pumpkin body + ribs */}
        <SvgPath
          d="M20 9C12 8 5 13 5 22C5 31 12 35 20 35C28 35 35 31 35 22C35 13 28 8 20 9Z"
          fill={selected ? `${strokeBody}26` : 'none'}
          stroke={strokeBody}
          strokeWidth={1.65}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <SvgPath
          d="M20 9C15 14 15 30 20 35M20 9C25 14 25 30 20 35"
          fill="none"
          stroke={strokeBody}
          strokeOpacity={0.48}
          strokeWidth={1.2}
          strokeLinecap="round"
        />
        {/* Witch green stem */}
        <SvgPath
          d="M20 9C20 6 21 4 24 3"
          fill="none"
          stroke={spec.c3}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
        {/* 5 Carved Jack-o'-Lantern expressions */}
        {index === 0 ? (
          <G>
            <SvgPath
              d="M12 18l3-5.5 3 5.5zM22 18l3-5.5 3 5.5z"
              fill={faceColor}
            />
            <SvgPath
              d="M11 24Q20 34 29 24Q20 28 11 24Z"
              fill={faceColor}
            />
          </G>
        ) : index === 1 ? (
          <G>
            <Circle cx={14.5} cy={17} r={2} fill={faceColor} />
            <Circle cx={25.5} cy={17} r={2} fill={faceColor} />
            <SvgPath
              d="M13 25Q20 31 27 25"
              fill="none"
              stroke={faceColor}
              strokeWidth={1.7}
              strokeLinecap="round"
            />
          </G>
        ) : index === 2 ? (
          <G
            fill="none"
            stroke={faceColor}
            strokeWidth={1.65}
            strokeLinecap="round"
          >
            <SvgPath d="M12 17Q14.5 20 17 17M23 17Q25.5 20 28 17" />
            <SvgPath d="M16 26Q20 28.5 24 26" />
          </G>
        ) : index === 3 ? (
          <G fill={faceColor}>
            <SvgPath d="M12 17H17A2.5 2.5 0 0 1 12 17Z" />
            <SvgPath d="M23 17H28A2.5 2.5 0 0 1 23 17Z" />
            <Ellipse cx={20} cy={27} rx={2.3} ry={3} />
          </G>
        ) : (
          <G>
            <SvgPath
              d="M12 18L17 17L13 12.5zM28 18L23 17L27 12.5z"
              fill={faceColor}
            />
            <SvgPath
              d="M13 29Q20 22 27 29"
              fill="none"
              stroke={faceColor}
              strokeWidth={1.65}
              strokeLinecap="round"
            />
          </G>
        )}
      </Svg>
    </View>
  );
};

const VALENTINE_CHARMS: MoodBaubleSpec[] = [
  {
    id: 'great',
    treeHex: '#FF9EA9',
    c1: '#FFE5BC',
    c2: '#DC894A',
    c3: '#E97654',
  },
  {
    id: 'happy',
    treeHex: '#FFDFA6',
    c1: '#FFCEBD',
    c2: '#DB6276',
    c3: '#E54862',
  },
  {
    id: 'neutral',
    treeHex: '#FFC7CC',
    c1: '#FFEBCF',
    c2: '#CC926C',
    c3: '#E37B72',
  },
  {
    id: 'tired',
    treeHex: '#FFEBD3',
    c1: '#EBC6D7',
    c2: '#A46C8C',
    c3: '#D95370',
  },
  {
    id: 'difficult',
    treeHex: '#EF87B6',
    c1: '#D6C8EA',
    c2: '#7F679D',
    c3: '#B068A8',
  },
];

const VALENTINE_EYES = [
  'M12 21q3-5 6 0m8 0q3-5 6 0',
  'M15 18.8v2m14-2v2',
  'M12 20q3 3 6 0m8 0q3 3 6 0',
  'M12 21h6m8 0h6',
  'M12 20q3 0 5-3m15 3q-3 0-5-3',
];

const VALENTINE_MOUTHS = [
  'M16 25q6 11 12 0Z',
  'M17 26q5 6 10 0',
  'M19 27q3 2 6 0',
  'M19 28h6',
  'M18 29q4-5 8 0',
];

const ValentineRoseCharm: React.FC<{
  spec: MoodBaubleSpec;
  index: number;
  selected: boolean;
  gold: string;
}> = ({ spec, index, selected, gold }) => (
  <View
    style={[
      styles.baubleContainer,
      selected && {
        transform: [{ translateY: -3 }, { scale: 1.07 }],
      },
    ]}
  >
    <Svg width={48} height={54} viewBox="-3 -3 50 50">
      <Defs>
        <RadialGradient id={`vf-${spec.id}`} cx="39%" cy="30%" r="75%">
          <Stop offset="0%" stopColor="#FFF5E6" />
          <Stop offset="51%" stopColor={spec.c1} />
          <Stop offset="100%" stopColor={spec.c2} />
        </RadialGradient>
      </Defs>
      {selected ? (
        <>
          <Circle
            cx={22}
            cy={22}
            r={23.5}
            fill="none"
            stroke={gold}
            strokeOpacity={0.34}
            strokeWidth={3.5}
          />
          <Circle
            cx={22}
            cy={22}
            r={22.2}
            fill="none"
            stroke={gold}
            strokeWidth={1.5}
          />
        </>
      ) : null}
      <Circle
        cx={22}
        cy={22}
        r={20}
        fill={`url(#vf-${spec.id})`}
        stroke={spec.c2}
        strokeWidth={0.85}
      />
      <SvgPath
        d="M8 14Q12 6 22 6"
        stroke="#FFF7D8"
        strokeOpacity={0.82}
        strokeLinecap="round"
        fill="none"
        strokeWidth={1.7}
      />
      <G fill={spec.c3} opacity={0.38}>
        <Ellipse cx={11.5} cy={25} rx={3.4} ry={2} />
        <Ellipse cx={32.5} cy={25} rx={3.4} ry={2} />
      </G>
      <G
        fill="none"
        stroke="#562532"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <SvgPath d={VALENTINE_EYES[index] ?? VALENTINE_EYES[1]} />
        <SvgPath
          d={VALENTINE_MOUTHS[index] ?? VALENTINE_MOUTHS[1]}
          fill={index === 0 ? '#722636' : 'none'}
        />
      </G>
      {index === 4 ? (
        <SvgPath fill="#F5F2FF" d="M31 22q-4 6 0 6t0-6" />
      ) : null}
    </Svg>
  </View>
);

const TetSilkLantern: React.FC<{
  spec: MoodBaubleSpec;
  selected: boolean;
  gold: string;
}> = ({ spec, selected, gold }) => (
  <View
    style={[
      styles.baubleContainer,
      selected && {
        transform: [{ translateY: -3 }, { scale: 1.07 }],
      },
    ]}
  >
    <Svg width={48} height={56} viewBox="0 0 48 56">
      <Defs>
        <RadialGradient
          id={`lan-${spec.id}`}
          cx="44%"
          cy="40%"
          r="62%"
          fx="38%"
          fy="34%"
        >
          <Stop offset="0%" stopColor="#FFFDF5" stopOpacity="0.88" />
          <Stop offset="28%" stopColor={spec.c1} stopOpacity="1" />
          <Stop offset="72%" stopColor={spec.c2} stopOpacity="1" />
          <Stop offset="100%" stopColor={spec.c3} stopOpacity="1" />
        </RadialGradient>
        <LinearGradient id={`lcap-${spec.id}`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0%" stopColor="#9C7228" />
          <Stop offset="50%" stopColor="#FCE19A" />
          <Stop offset="100%" stopColor="#A67A2C" />
        </LinearGradient>
      </Defs>
      {/* Luminous Imperial Gold halo when selected */}
      {selected ? (
        <>
          <Circle
            cx={24}
            cy={27}
            r={21.5}
            fill="none"
            stroke={gold}
            strokeOpacity={0.32}
            strokeWidth={4}
          />
          <Circle
            cx={24}
            cy={27}
            r={19.8}
            fill="none"
            stroke={gold}
            strokeWidth={1.6}
          />
        </>
      ) : null}
      {/* Hanging loop & cord */}
      <Circle
        cx={24}
        cy={4.5}
        r={2.5}
        fill="none"
        stroke="#F0B93A"
        strokeWidth={1.4}
      />
      {/* Top golden lantern crown */}
      <Rect
        x={17.5}
        y={7.5}
        width={13}
        height={4.2}
        rx={1.8}
        fill={`url(#lcap-${spec.id})`}
      />
      {/* Sculpted plump silk lantern body */}
      <SvgPath
        d="M17.5 11.5 C7.5 15 7.5 39 17.5 42.5 L30.5 42.5 C40.5 39 40.5 15 30.5 11.5 Z"
        fill={`url(#lan-${spec.id})`}
      />
      {/* Subtle curved bamboo lantern ribs */}
      <SvgPath
        d="M20.5 11.5 C14.5 17 14.5 37 20.5 42.5"
        fill="none"
        stroke="#FFF6DF"
        strokeOpacity={0.28}
        strokeWidth={0.95}
      />
      <SvgPath
        d="M27.5 11.5 C33.5 17 33.5 37 27.5 42.5"
        fill="none"
        stroke="#3A1208"
        strokeOpacity={0.22}
        strokeWidth={0.95}
      />
      <SvgPath
        d="M24 11.5 L24 42.5"
        fill="none"
        stroke="#FFF6DF"
        strokeOpacity={0.2}
        strokeWidth={0.85}
      />
      {/* Rim highlight */}
      <SvgPath
        d="M17.5 11.5 C7.5 15 7.5 39 17.5 42.5 L30.5 42.5 C40.5 39 40.5 15 30.5 11.5 Z"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity={0.22}
        strokeWidth={0.9}
      />
      {/* Bottom golden cap */}
      <Rect
        x={18.5}
        y={42}
        width={11}
        height={3.6}
        rx={1.6}
        fill={`url(#lcap-${spec.id})`}
      />
      {/* Golden-crimson silk tassel */}
      <Circle cx={24} cy={47.2} r={1.8} fill="#F0B93A" />
      <SvgPath
        d="M24 48.5 L22.2 54.5 M24 48.5 L24 55 M24 48.5 L25.8 54.5"
        stroke="#D3202D"
        strokeWidth={1.35}
        strokeLinecap="round"
      />
    </Svg>
  </View>
);

const LuxuryGlassBauble: React.FC<{
  spec: MoodBaubleSpec;
  selected: boolean;
  gold: string;
}> = ({ spec, selected, gold }) => (
  <View
    style={[
      styles.baubleContainer,
      selected && {
        transform: [{ translateY: -3 }, { scale: 1.07 }],
      },
    ]}
  >
    <Svg width={48} height={54} viewBox="0 0 48 54">
      <Defs>
        <RadialGradient
          id={`orb-${spec.id}`}
          cx="34%"
          cy="28%"
          r="66%"
          fx="30%"
          fy="24%"
        >
          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.82" />
          <Stop offset="22%" stopColor={spec.c1} stopOpacity="1" />
          <Stop offset="70%" stopColor={spec.c2} stopOpacity="1" />
          <Stop offset="100%" stopColor={spec.c3} stopOpacity="1" />
        </RadialGradient>
        <LinearGradient id={`cap-${spec.id}`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0%" stopColor="#9C7A3C" />
          <Stop offset="48%" stopColor="#F6DDA0" />
          <Stop offset="100%" stopColor="#B58C43" />
        </LinearGradient>
      </Defs>
      {selected ? (
        <>
          <Circle
            cx={24}
            cy={31}
            r={22}
            fill="none"
            stroke={gold}
            strokeOpacity={0.3}
            strokeWidth={4}
          />
          <Circle
            cx={24}
            cy={31}
            r={20.5}
            fill="none"
            stroke={gold}
            strokeWidth={1.6}
          />
        </>
      ) : null}
      <Circle
        cx={24}
        cy={5.5}
        r={2.8}
        fill="none"
        stroke="#DDBB77"
        strokeWidth={1.4}
      />
      <Rect
        x={18.5}
        y={7.5}
        width={11}
        height={6}
        rx={2}
        fill={`url(#cap-${spec.id})`}
      />
      <Circle cx={24} cy={31} r={18.5} fill={`url(#orb-${spec.id})`} />
      <Circle
        cx={24}
        cy={31}
        r={17.8}
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity={0.22}
        strokeWidth={0.9}
      />
      <Circle
        cx={30}
        cy={40}
        r={6.5}
        fill="#DDBB77"
        fillOpacity={0.18}
      />
    </Svg>
  </View>
);

const WinterIceMood: React.FC<{
  spec: MoodBaubleSpec;
  selected: boolean;
  accent: string;
}> = ({ spec, selected, accent }) => (
  <View
    style={[
      styles.baubleContainer,
      selected && { transform: [{ translateY: -3 }, { scale: 1.07 }] },
    ]}
  >
    <Svg width={48} height={54} viewBox="0 0 48 54">
      {selected ? (
        <Circle
          cx={24}
          cy={27}
          r={21}
          fill="none"
          stroke={accent}
          strokeOpacity={0.45}
          strokeWidth={2}
        />
      ) : null}
      <Circle cx={24} cy={27} r={17.5} fill={`${spec.treeHex}20`} />
      <SvgPath
        d="M24 8V46M7.5 17.5l33 19M7.5 36.5l33-19"
        fill="none"
        stroke={spec.c2}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <SvgPath
        d="M24 8l-4 5m4-5 4 5M24 46l-4-5m4 5 4-5M7.5 17.5l6.3.8m-6.3-.8 2.2 5.9m28.8 12.1-6.3-.8m6.3.8-2.2-5.9M7.5 36.5l6.3-.8m-6.3.8 2.2-5.9m28.8-12.1-6.3.8m6.3-.8-2.2 5.9"
        fill="none"
        stroke={spec.c1}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={24} cy={27} r={4.5} fill={spec.c1} stroke={spec.c3} strokeWidth={1.2} />
    </Svg>
  </View>
);

const StarDivider: React.FC<{ gold: string }> = ({ gold }) => (
  <View style={styles.ornDivider} pointerEvents="none">
    <View style={[styles.ornLine, { backgroundColor: `${gold}44` }]} />
    <Svg width={10} height={10} viewBox="0 0 24 24">
      <SvgPath
        d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z"
        fill={gold}
        fillOpacity={0.82}
      />
    </Svg>
    <View style={[styles.ornLine, { backgroundColor: `${gold}44` }]} />
  </View>
);

const AUTUMN_MAPLES: MoodBaubleSpec[] = [
  {
    id: 'great',
    treeHex: '#DDB36C',
    c1: '#DDB36C',
    c2: '#C69745',
    c3: '#8FB07A',
  },
  {
    id: 'happy',
    treeHex: '#C66A37',
    c1: '#C66A37',
    c2: '#9E4D24',
    c3: '#DDB36C',
  },
  {
    id: 'neutral',
    treeHex: '#8FB07A',
    c1: '#8FB07A',
    c2: '#6A8D56',
    c3: '#DDB36C',
  },
  {
    id: 'tired',
    treeHex: '#A98B62',
    c1: '#A98B62',
    c2: '#826846',
    c3: '#C66A37',
  },
  {
    id: 'difficult',
    treeHex: '#963F30',
    c1: '#963F30',
    c2: '#6F2A20',
    c3: '#DDB36C',
  },
];

// Exact 5-lobe maple leaf silhouette matching previews/autumn-src/02_ui.js
const MAPLE_LEAF_PATH =
  'M19.19 36.15L18.77 31.21L7.45 33.27L10.89 27.03L1.05 15.32L13.57 17.76L14.85 9.57L20.00 0.26L25.15 9.57L26.43 17.76L38.95 15.32L29.11 27.03L32.55 33.27L21.23 31.21L20.81 36.15Z';

const AutumnMapleMood: React.FC<{
  spec: MoodBaubleSpec;
  index: number;
  selected: boolean;
  isDark: boolean;
  gold: string;
}> = ({ spec, index, selected, isDark, gold }) => {
  const strokeBody = spec.c1;
  const faceColor = isDark ? '#F3E6D0' : '#1D2925';
  return (
    <View
      style={[
        styles.baubleContainer,
        selected && {
          transform: [{ translateY: -3 }, { scale: 1.07 }],
        },
      ]}
    >
      <Svg width={48} height={54} viewBox="-4 -4 48 48">
        <Circle
          cx={20}
          cy={20}
          r={22}
          fill={selected ? `${strokeBody}24` : 'none'}
          stroke={selected ? strokeBody : isDark ? 'rgba(243,230,208,0.20)' : 'rgba(29,41,37,0.16)'}
          strokeWidth={selected ? 1.5 : 1}
        />
        {selected ? (
          <Circle
            cx={20}
            cy={20}
            r={23.2}
            fill="none"
            stroke={gold}
            strokeOpacity={0.3}
            strokeWidth={2.4}
          />
        ) : null}
        <SvgPath
          d={MAPLE_LEAF_PATH}
          fill={selected ? `${strokeBody}52` : 'none'}
          stroke={strokeBody}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
        {index === 0 ? (
          <G>
            <Circle cx={16} cy={19} r={1.5} fill={faceColor} />
            <Circle cx={24} cy={19} r={1.5} fill={faceColor} />
            <SvgPath
              d="M15 23Q20 29 25 23"
              fill="none"
              stroke={faceColor}
              strokeWidth={1.5}
              strokeLinecap="round"
            />
          </G>
        ) : index === 1 ? (
          <G
            fill="none"
            stroke={faceColor}
            strokeWidth={1.5}
            strokeLinecap="round"
          >
            <SvgPath d="M14.5 20Q16 18 17.5 20M22.5 20Q24 18 25.5 20" />
            <SvgPath d="M15.5 24Q20 27.5 24.5 24" />
          </G>
        ) : index === 2 ? (
          <G
            fill="none"
            stroke={faceColor}
            strokeWidth={1.5}
            strokeLinecap="round"
          >
            <SvgPath d="M14.5 19.5Q16 21 17.5 19.5M22.5 19.5Q24 21 25.5 19.5" />
            <SvgPath d="M17 25Q20 26.5 23 25" />
          </G>
        ) : index === 3 ? (
          <G>
            <SvgPath
              d="M14 19.5H18M22 19.5H26"
              fill="none"
              stroke={faceColor}
              strokeWidth={1.5}
              strokeLinecap="round"
            />
            <Ellipse cx={20} cy={25.5} rx={1.8} ry={2.2} fill={faceColor} />
          </G>
        ) : (
          <G>
            <Circle cx={16} cy={19.5} r={1.4} fill={faceColor} />
            <Circle cx={24} cy={19.5} r={1.4} fill={faceColor} />
            <SvgPath
              d="M15.5 26.5Q20 22.5 24.5 26.5"
              fill="none"
              stroke={faceColor}
              strokeWidth={1.5}
              strokeLinecap="round"
            />
          </G>
        )}
      </Svg>
    </View>
  );
};

export const LifeDashboardScreen: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigation = useNavigation<NavProp>();
  const { colors, isDark, preference, setPreference, activeSeasonalTheme } =
    useAppTheme();
  const isTet = activeSeasonalTheme?.id === 'lunar-new-year';
  const isValentine = activeSeasonalTheme?.id === 'valentine';
  const isHalloween = activeSeasonalTheme?.id === 'halloween';
  const isSpring = activeSeasonalTheme?.id === 'spring';
  const isAutumn = activeSeasonalTheme?.id === 'autumn';
  const isWinter = activeSeasonalTheme?.id === 'winter';
  const isIceInteraction = isSpring || isWinter;
  const activeSceneType:
    | 'christmas'
    | 'lunar-new-year'
    | 'valentine'
    | 'halloween'
    | 'spring'
    | 'autumn'
    | 'winter' = isWinter
    ? 'winter'
    : isAutumn
      ? 'autumn'
      : isSpring
        ? 'spring'
        : isHalloween
          ? 'halloween'
          : isValentine
            ? 'valentine'
            : isTet
              ? 'lunar-new-year'
              : 'christmas';
  const { contentMaxWidth, horizontalPadding } = useResponsive();
  const insets = useSafeAreaInsets();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const summary = useLifeSummary();

  const profile = useUIStore(state => state.profile);
  const milestones = useUIStore(state => state.milestones);
  const memories = useUIStore(state => state.memories);
  const chapters = useUIStore(state => state.chapters);
  const goals = useUIStore(state => state.goals);
  const dayPixels = useUIStore(state => state.dayPixels);
  const rawSeasonal = useUIStore(state => state.seasonal);
  const updateSeasonal = useUIStore(state => state.updateSeasonal);
  const saveDayPixel = useUIStore(state => state.saveDayPixel);
  const toggleGoalComplete = useUIStore(state => state.toggleGoalComplete);

  const granularity = useUIStore(state => state.gridGranularity);
  const viewScope = useUIStore(state => state.gridViewScope);
  const selectedChapterId = useUIStore(state => state.selectedChapterId);
  const showAgeAxis = useUIStore(state => state.showAgeAxis);
  const showChapterTint = useUIStore(state => state.showChapterTint);
  const heroMetricMode = useUIStore(state => state.heroMetricMode);

  const setGridGranularity = useUIStore(state => state.setGridGranularity);
  const setGridViewScope = useUIStore(state => state.setGridViewScope);
  const setShowAgeAxis = useUIStore(state => state.setShowAgeAxis);
  const setShowChapterTint = useUIStore(state => state.setShowChapterTint);
  const toggleHeroMetricMode = useUIStore(state => state.toggleHeroMetricMode);

  const seasonal = useMemo(
    () => normalizeSeasonalPreferences(rawSeasonal),
    [rawSeasonal],
  );
  const scene3dEnabled = seasonal.scene3dEnabled ?? true;
  const snowEnabled = seasonal.snowEnabled ?? true;
  const sceneQuality = seasonal.sceneQuality ?? 0;
  const autoSceneQuality = seasonal.sceneQualityAuto ?? true;
  const sceneQualityPreference = autoSceneQuality ? 'auto' : String(sceneQuality);
  // Keep eligible seasonal scenes behind transparent content while scrolling.
  const transparentScrollBg =
    (isAutumn || isSpring || isWinter) &&
    (seasonal.transparentScrollBg ?? false);
  const animationsEnabled = seasonal.animationsEnabled;

  const sceneRef = useRef<SeasonalScene3DRef>(null);
  const scrollRef = useRef<Animated.ScrollView>(null);
  const scrollY = useSharedValue(0);
  const heroDragActiveRef = useRef(false);
  const [heroDragActive, setHeroDragActive] = useState(false);

  const [displaySheetOpen, setDisplaySheetOpen] = useState(false);
  const [fullScreenGridOpen, setFullScreenGridOpen] = useState(false);
  const [previewCell, setPreviewCell] = useState<GridCellSelection | null>(
    null,
  );
  const [moodNote, setMoodNote] = useState<string | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);
  const [flyingColor, setFlyingColor] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const toastOpacity = useSharedValue(0);
  const toastY = useSharedValue(12);
  const lifeBarWidth = useSharedValue(0);
  const flyProgress = useSharedValue(0);
  const flyOriginX = useSharedValue(0);

  const now = useMemo(() => new Date(), []);
  const todayISO = toISODate(now);
  const currentYear = now.getFullYear();
  const isVi = i18n.language.startsWith('vi');

  const lifePercent = Math.round(summary.lifeProgressRatio * 100);
  const yearPercent = Math.round(summary.yearProgressRatio * 100);

  // Use high-contrast ink over the full-screen seasonal 3D scene.
  const overSeasonal3D =
    (isAutumn || isSpring || isWinter) && scene3dEnabled && transparentScrollBg;
  const sceneAccent = isSpring
    ? '#E8A1BC'
    : isWinter
      ? isDark
        ? '#B5DDF5'
        : '#285775'
      : '#FFD584';
  const sceneTextPrimary = isWinter && !isDark ? '#183B50' : '#F5FAF7';
  const sceneTextSecondary = isWinter && !isDark ? '#46677D' : '#D9E7E1';
  const bodyInkPrimary = overSeasonal3D ? sceneTextPrimary : colors.textPrimary;
  const bodyInkSecondary = overSeasonal3D ? sceneTextSecondary : colors.textSecondary;
  const bodyInkGold = overSeasonal3D ? sceneAccent : colors.gold;
  const headerInkPrimary =
    (isAutumn || isSpring || isWinter) && scene3dEnabled
      ? sceneTextPrimary
      : colors.textPrimary;
  const headerInkSecondary =
    (isAutumn || isSpring || isWinter) && scene3dEnabled
      ? sceneTextSecondary
      : colors.textSecondary;
  const headerInkGold =
    (isAutumn || isSpring || isWinter) && scene3dEnabled
      ? sceneAccent
      : colors.gold;

  // Crisp textShadow ONLY when rendering light text over a dark/rich 3D scene
  const readableShadow = useMemo(
    () =>
      isDark || overSeasonal3D
        ? {
            textShadowColor: overSeasonal3D
              ? isWinter && !isDark
                ? 'rgba(241, 246, 250, 0.92)'
                : 'rgba(10, 18, 15, 0.88)'
              : colors.textHalo,
            textShadowOffset: { width: 0, height: 1 },
            textShadowRadius: 4,
          }
        : {},
    [colors.textHalo, isDark, isWinter, overSeasonal3D],
  );

  const upcomingTextShadow = useMemo(
    () =>
      isDark || overSeasonal3D
        ? { ...readableShadow, textShadowRadius: 1 }
        : {},
    [isDark, overSeasonal3D, readableShadow],
  );

  const headerShadow = useMemo(
    () =>
      isDark || ((isAutumn || isSpring || isWinter) && scene3dEnabled)
        ? {
            textShadowColor:
              (isAutumn || isSpring || isWinter) && scene3dEnabled
                ? isWinter && !isDark
                  ? 'rgba(241, 246, 250, 0.92)'
                  : 'rgba(10, 18, 15, 0.90)'
                : colors.textHalo,
            textShadowOffset: { width: 0, height: 1 },
            textShadowRadius: 4,
          }
        : {},
    [colors.textHalo, isAutumn, isDark, isSpring, isWinter, scene3dEnabled],
  );

  useEffect(() => {
    lifeBarWidth.value = withTiming(Math.max(2, Math.min(100, lifePercent)), {
      duration: animationsEnabled ? 1100 : 1,
      easing: Easing.out(Easing.cubic),
    });
  }, [animationsEnabled, lifeBarWidth, lifePercent]);

  const lifeBarStyle = useAnimatedStyle(() => ({
    width: `${lifeBarWidth.value}%`,
  }));

  const toastAnimStyle = useAnimatedStyle(() => ({
    opacity: toastOpacity.value,
    transform: [{ translateY: toastY.value }],
  }));

  const flyingBaubleStyle = useAnimatedStyle(() => {
    const p = flyProgress.value;
    const tx = flyOriginX.value * (1 - p) + Math.sin(p * Math.PI) * 32;
    const ty = -p * 340 - Math.sin(p * Math.PI) * 48;
    const sc = 1.08 - p * 0.48;
    const op = p < 0.04 ? 0 : p > 0.84 ? (1 - p) / 0.16 : 1;
    return {
      opacity: op,
      transform: [{ translateX: tx }, { translateY: ty }, { scale: sc }],
    };
  });

  const showToast = useCallback(
    (msg: string) => {
      if (toastTimer.current) {
        clearTimeout(toastTimer.current);
      }
      setToastText(msg);
      toastOpacity.value = withTiming(1, { duration: 240 });
      toastY.value = withTiming(0, { duration: 240 });
      toastTimer.current = setTimeout(() => {
        toastOpacity.value = withTiming(0, { duration: 260 });
        toastY.value = withTiming(10, { duration: 260 });
      }, 2500);
    },
    [toastOpacity, toastY],
  );

  const heroViewportHeight = 424 + insets.top;
  const bottomScrollPadding = Math.max(
    112,
    64 + Math.max(insets.bottom + 8, 14) + 20,
  );

  const scenePointAt = useCallback(
    (absX: number, absY: number) => ({
      x: absX / Math.max(1, screenWidth),
      y: transparentScrollBg
        ? absY / Math.max(1, screenHeight)
        : (absY + scrollY.value * 0.62) / heroViewportHeight,
    }),
    [heroViewportHeight, screenHeight, screenWidth, scrollY, transparentScrollBg],
  );

  // Keep the dashboard from scrolling while a horizontal scene gesture is active.
  const beginHeroDrag = useCallback(
    (absX: number, absY: number) => {
      if (!scene3dEnabled) {
        return;
      }
      heroDragActiveRef.current = true;
      setHeroDragActive(true);
      if (isIceInteraction) {
        const point = scenePointAt(absX, absY);
        sceneRef.current?.startWaterWake(point.x, point.y);
      } else {
        sceneRef.current?.orbitStart();
      }
    },
    [isIceInteraction, scene3dEnabled, scenePointAt],
  );

  const updateHeroDrag = useCallback(
    (absX: number, absY: number, translationX: number) => {
      if (!heroDragActiveRef.current) {
        return;
      }
      if (isIceInteraction) {
        const point = scenePointAt(absX, absY);
        sceneRef.current?.moveWaterWake(point.x, point.y);
      } else if (screenWidth > 0) {
        sceneRef.current?.orbitMove(translationX / screenWidth);
      }
    },
    [isIceInteraction, scenePointAt, screenWidth],
  );

  const endHeroDrag = useCallback(() => {
    if (heroDragActiveRef.current) {
      heroDragActiveRef.current = false;
      if (isIceInteraction) {
        sceneRef.current?.endWaterWake();
      } else {
        sceneRef.current?.orbitEnd();
      }
    }
    setHeroDragActive(false);
  }, [isIceInteraction]);

  const tapHeroAt = useCallback(
    (absX: number, absY: number) => {
      if (!scene3dEnabled || screenWidth <= 0 || heroViewportHeight <= 0) {
        return;
      }
      const point = scenePointAt(absX, absY);
      if (point.y >= 0 && point.y <= 1) {
        sceneRef.current?.pickAt(point.x, point.y);
      }
    },
    [
      heroViewportHeight,
      scene3dEnabled,
      scenePointAt,
      screenWidth,
    ],
  );

  const heroGesture = useMemo(() => {
    const orbitPan = Gesture.Pan()
      .enabled(scene3dEnabled)
      .activeOffsetX([-6, 6])
      .failOffsetY([-10, 10])
      .shouldCancelWhenOutside(false)
      .onStart(e => {
        runOnJS(beginHeroDrag)(
          e.absoluteX - e.translationX,
          e.absoluteY - e.translationY,
        );
      })
      .onUpdate(e => {
        runOnJS(updateHeroDrag)(e.absoluteX, e.absoluteY, e.translationX);
      })
      .onFinalize(() => {
        runOnJS(endHeroDrag)();
      });

    const tap3d = Gesture.Tap()
      .enabled(scene3dEnabled)
      .maxDistance(10)
      .onEnd((e, success) => {
        if (success) {
          runOnJS(tapHeroAt)(e.absoluteX, e.absoluteY);
        }
      });

    return Gesture.Exclusive(orbitPan, tap3d);
  }, [beginHeroDrag, endHeroDrag, scene3dEnabled, tapHeroAt, updateHeroDrag]);

  // Refined Editorial Date & Greeting
  const formattedDateHeader = useMemo(() => {
    if (isVi) {
      const days = [
        'Chủ nhật',
        'Thứ Hai',
        'Thứ Ba',
        'Thứ Tư',
        'Thứ Năm',
        'Thứ Sáu',
        'Thứ Bảy',
      ];
      return `${days[now.getDay()]}, ${now.getDate()} tháng ${now.getMonth() + 1}`;
    }
    return now.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
  }, [isVi, now]);

  const greetingParts = useMemo(() => {
    const h = now.getHours();
    const base = isVi
      ? h < 11
        ? 'Chào buổi sáng'
        : h < 13
          ? 'Chào buổi trưa'
          : h < 18
            ? 'Chào buổi chiều'
            : 'Chào buổi tối'
      : h < 12
        ? 'Good morning'
        : h < 18
          ? 'Good afternoon'
          : 'Good evening';
    return { base, name: profile.displayName?.trim() || '' };
  }, [isVi, now, profile.displayName]);

  const wishes = useMemo(() => {
    const name = profile.displayName?.trim();
    if (isAutumn) {
      if (isVi) {
        return [
          name
            ? `Chúc ${name} một chiều thu thật an yên bên mặt hồ lặng sóng.`
            : 'Chúc bạn một chiều thu thật an yên bên mặt hồ lặng sóng.',
          'Chạm mặt hồ để gợn sóng nhẹ hoặc chạm cây phong để thả lá rơi.',
          'Mỗi cảm xúc hôm nay sẽ hóa thành một chiếc lá phong rơi xuống mặt hồ.',
        ];
      }
      return [
        name
          ? `Wishing ${name} a serene autumn afternoon by the quiet lake.`
          : 'Wishing you a serene autumn afternoon by the quiet lake.',
        'Tap the water to send gentle ripples or tap a maple tree to shake its leaves.',
        'Every mood you record drops a colored maple leaf onto the autumn pond.',
      ];
    }
    if (isHalloween) {
      if (isVi) {
        return [
          name
            ? `Chúc ${name} một đêm Halloween huyền diệu, ấm áp ánh bí ngô.`
            : 'Chúc bạn một đêm Halloween huyền diệu, ấm áp ánh bí ngô.',
          'Chạm vào bí ngô, bóng ma hoặc cây cổ thụ để đánh thức phép thuật đêm nay.',
          'Mỗi cảm xúc bạn ghi lại sẽ thắp sáng một quả bí ngô mới trong khu vườn.',
        ];
      }
      return [
        name
          ? `Wishing ${name} an enchanted Halloween night under the glowing moon.`
          : 'Wishing you an enchanted Halloween night under the glowing moon.',
        'Tap the pumpkins, ghost, or ancient tree to awaken tonight’s magic.',
        'Every mood you record lights a newly carved pumpkin in the garden.',
      ];
    }
    if (isValentine) {
      if (isVi) {
        return [
          name
            ? `Gửi ${name}, chúc bạn một mùa Valentine thật dịu dàng và trọn vẹn.`
            : 'Chúc bạn một mùa Valentine thật dịu dàng và trọn vẹn.',
          'Mong bạn luôn có một bàn tay để nắm, một nơi để trở về và thật nhiều dịp nói lời yêu.',
          'Mỗi cảm xúc bạn ghi nhận hôm nay sẽ nở thành một bông hoa mới trên cành.',
        ];
      }
      return [
        name
          ? `Dear ${name}, wishing you a tender and radiant Valentine season.`
          : 'Wishing you a tender and radiant Valentine season.',
        'May you always have a hand to hold, a place to return to, and moments worth cherishing.',
        'Every feeling you record today blooms into a fresh blossom on the garden tree.',
      ];
    }
    if (isTet) {
      if (isVi) {
        return [
          name
            ? `Chúc ${name} một năm mới An Khang, Thịnh Vượng và vạn sự như ý.`
            : 'Chúc bạn một năm mới An Khang, Thịnh Vượng và vạn sự như ý.',
          'Xuân mới rực rỡ — cảm ơn bạn vì tất cả nỗ lực trong năm vừa qua.',
          'Chúc những ngày đầu xuân thật nhẹ nhàng, ấm áp và ngập tràn niềm vui.',
        ];
      }
      return [
        name
          ? `Wishing ${name} a prosperous, peaceful, and radiant Lunar New Year.`
          : 'Wishing you a prosperous, peaceful, and radiant Lunar New Year.',
        'A fresh spring begins — thank you for every step you took this past year.',
        'May the days ahead blossom with joy, warmth, and clarity.',
      ];
    }
    if (isVi) {
      return [
        name
          ? `Chúc ${name} một đêm Giáng sinh thật ấm áp và an yên.`
          : 'Chúc bạn một đêm Giáng sinh thật ấm áp và an yên.',
        `Năm nay bạn đã đi được ${yearPercent}% chặng đường. Cảm ơn vì đã không bỏ cuộc.`,
        'Mong những ngày sắp tới nhẹ nhàng, sâu lắng và tràn đầy ánh sáng.',
      ];
    }
    return [
      name
        ? `Wishing ${name} a warm, peaceful holiday night.`
        : 'Wishing you a warm, peaceful holiday night.',
      `You have journeyed through ${yearPercent}% of ${currentYear}. Thank you for keeping going.`,
      'May the days ahead feel calm, clear, and full of light.',
    ];
  }, [currentYear, isAutumn, isHalloween, isTet, isValentine, isVi, profile.displayName, yearPercent]);

  const todayPixel = dayPixels[todayISO];

  const handleSelectMood = (spec: MoodBaubleSpec, index: number) => {
    saveDayPixel(todayISO, spec.id, todayPixel?.note ?? '');
    const moodName = t(`pixels.moods.${spec.id}`);

    if (scene3dEnabled) {
      if (animationsEnabled) {
        setFlyingColor(spec.treeHex);
        flyOriginX.value = (index - 2) * 58;
        flyProgress.value = 0;
        flyProgress.value = withTiming(1, {
          duration: 680,
          easing: Easing.out(Easing.cubic),
        });
      }
      setTimeout(
        () => {
          sceneRef.current?.addBauble(spec.treeHex);
        },
        animationsEnabled ? 360 : 0,
      );
      setMoodNote(
        isSpring
          ? isVi
            ? `Cánh hoa cảm xúc "${moodName.toLowerCase()}" vừa điểm tô mặt hồ Xuân.`
            : `A "${moodName.toLowerCase()}" sakura blossom just brightened the spring lake.`
          : isAutumn
          ? isVi
            ? `Một chiếc lá phong "${moodName.toLowerCase()}" vừa rơi xuống mặt hồ.`
            : `A "${moodName.toLowerCase()}" maple leaf just drifted onto the lake.`
          : isHalloween
          ? isVi
            ? `Một quả bí ngô "${moodName.toLowerCase()}" vừa được thắp sáng trong khu vườn.`
            : `A "${moodName.toLowerCase()}" carved pumpkin now glows in the garden.`
          : isValentine
            ? isVi
              ? `Một bông hoa "${moodName.toLowerCase()}" vừa nở rực rỡ trên cành.`
              : `A "${moodName.toLowerCase()}" blossom just opened on the branch.`
            : isTet
              ? isVi
                ? `Đèn lồng "${moodName.toLowerCase()}" đã được thắp sáng bên cành mai.`
                : `A "${moodName.toLowerCase()}" lantern now glows beside the mai tree.`
              : isVi
                ? `Quả châu "${moodName.toLowerCase()}" đã bay lên và treo trên cây thông.`
                : `A "${moodName.toLowerCase()}" ornament now hangs on the tree.`,
      );
    } else {
      setMoodNote(
        isVi
          ? `Đã ghi nhận cảm xúc hôm nay: ${moodName}.`
          : `Saved today's mood: ${moodName}.`,
      );
    }
  };

  // Minimalist Vertical Timeline for Upcoming Events & Goals
  const upcomingItems = useMemo(() => {
    type TimelineItem = {
      id: string;
      dateLabel: string;
      title: string;
      subtitle: string;
      sortDays: number;
      isChristmas?: boolean;
      goalId?: string;
      goalDone?: boolean;
      onPress?: () => void;
    };

    const items: TimelineItem[] = [];
    const todayStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );

    if (isHalloween) {
      const nextHwYear =
        todayStart.getMonth() > 9 ||
        (todayStart.getMonth() === 9 && todayStart.getDate() > 31)
          ? now.getFullYear() + 1
          : now.getFullYear();
      const hwDate = new Date(nextHwYear, 9, 31);
      const hwDiff = Math.max(0, diffDays(todayStart, hwDate));
      items.push({
        id: 'holiday-halloween',
        dateLabel: isVi ? '31 THÁNG 10 · ĐÊM HALLOWEEN' : 'OCT 31 · HALLOWEEN',
        title: isVi
          ? 'Đêm hội Enchanted Halloween'
          : 'Enchanted Halloween Night',
        subtitle:
          hwDiff === 0
            ? isVi
              ? 'Hôm nay · Thắp đèn lồng và đánh thức phép thuật khu vườn'
              : 'Today · Light a paper lantern and awaken the garden magic'
            : isVi
              ? `Còn ${hwDiff} ngày · Mang theo một chiếc đèn lồng`
              : `In ${hwDiff} days · Carry a glowing lantern into the night`,
        sortDays: -2,
        isChristmas: true,
        onPress: () => {
          scrollRef.current?.scrollTo({ y: 0, animated: true });
          sceneRef.current?.tapStar();
        },
      });
    }

    if (isValentine) {
      const nextValYear =
        todayStart.getMonth() > 1 ||
        (todayStart.getMonth() === 1 && todayStart.getDate() > 14)
          ? now.getFullYear() + 1
          : now.getFullYear();
      const valDate = new Date(nextValYear, 1, 14);
      const valDiff = Math.max(0, diffDays(todayStart, valDate));
      items.push({
        id: 'holiday-valentine',
        dateLabel: isVi ? '14 THÁNG 2' : 'FEB 14',
        title: isVi
          ? 'Lễ Tình nhân · Enchanted Garden'
          : 'Valentine’s Day · Love Garden',
        subtitle:
          valDiff === 0
            ? isVi
              ? 'Hôm nay · Mở bức thư niêm phong và gửi trọn yêu thương'
              : 'Today · Open the wax-sealed letter in the garden'
            : isVi
              ? `Còn ${valDiff} ngày · Lưu giữ những khoảnh khắc dịu dàng`
              : `In ${valDiff} days · Cherish every gentle moment`,
        sortDays: -2,
        isChristmas: true,
        onPress: () => {
          scrollRef.current?.scrollTo({ y: 0, animated: true });
          sceneRef.current?.tapStar();
        },
      });
    }

    const xmasDate = new Date(now.getFullYear(), 11, 25);
    const xmasDiff = diffDays(todayStart, xmasDate);
    if (xmasDiff >= 0 && xmasDiff <= 30) {
      items.push({
        id: 'holiday-xmas',
        dateLabel: isVi ? '25 THÁNG 12' : 'DEC 25',
        title: isVi ? 'Lễ Giáng sinh An Lành' : 'Christmas Evening',
        subtitle:
          xmasDiff === 0
            ? isVi
              ? 'Hôm nay · Dành một buổi tối thật ấm áp bên người thương'
              : 'Today · Spend a warm evening with loved ones'
            : isVi
              ? `Còn ${xmasDiff} ngày · Dành một buổi tối ấm áp bên gia đình`
              : `In ${xmasDiff} days · A warm evening with family`,
        sortDays: xmasDiff,
        isChristmas: true,
        onPress: () => {
          scrollRef.current?.scrollTo({ y: 0, animated: true });
          sceneRef.current?.tapStar();
        },
      });
    }

    const { solarNewYear, lunarNewYear } = getUpcomingHolidays(todayStart);
    const sDate = parseISODate(solarNewYear.dateISO);
    items.push({
      id: 'holiday-solar-ny',
      dateLabel: isVi
        ? `${sDate.getDate()} THÁNG ${sDate.getMonth() + 1}`
        : `JAN ${sDate.getDate()}`,
      title: isVi
        ? `Chào năm mới ${solarNewYear.year}`
        : `New Year ${solarNewYear.year}`,
      subtitle: isVi
        ? `Còn ${solarNewYear.daysRemaining} ngày · Tổng kết & mở ra chương mới`
        : `In ${solarNewYear.daysRemaining} days · Reflect & begin anew`,
      sortDays: solarNewYear.daysRemaining,
      onPress: () => navigation.navigate('YearPlanner', {}),
    });

    const lDate = parseISODate(lunarNewYear.dateISO);
    items.push({
      id: 'holiday-lunar-ny',
      dateLabel: isVi
        ? `${lDate.getDate()} THÁNG ${lDate.getMonth() + 1}`
        : lDate
            .toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
            .toUpperCase(),
      title: isVi
        ? `Tết Nguyên đán ${lunarNewYear.zodiacVi ?? lunarNewYear.year}`
        : `Lunar New Year ${lunarNewYear.year}`,
      subtitle: isVi
        ? `Còn ${lunarNewYear.daysRemaining} ngày · Đón xuân sum vầy bên gia đình`
        : `In ${lunarNewYear.daysRemaining} days · Welcome spring with family`,
      sortDays: isTet ? -1 : lunarNewYear.daysRemaining,
      isChristmas: isTet,
      onPress: () => {
        if (isTet) {
          scrollRef.current?.scrollTo({ y: 0, animated: true });
          sceneRef.current?.tapStar();
        } else {
          navigation.navigate('YearPlanner', {});
        }
      },
    });

    milestones
      .filter(m => m.status === 'upcoming')
      .slice(0, 2)
      .forEach(m => {
        const md = parseISODate(m.date);
        const d = Math.max(0, diffDays(todayStart, md));
        items.push({
          id: `ms-${m.id}`,
          dateLabel: isVi
            ? `${md.getDate()} THÁNG ${md.getMonth() + 1}`
            : md
                .toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                .toUpperCase(),
          title: m.title,
          subtitle: isVi ? `Còn ${d} ngày` : `In ${d} days`,
          sortDays: d,
          onPress: () =>
            navigation.navigate('MilestoneEditor', { milestoneId: m.id }),
        });
      });

    const bDate = parseISODate(summary.nextBirthdayDate);
    items.push({
      id: 'next-birthday',
      dateLabel: isVi
        ? `${bDate.getDate()} THÁNG ${bDate.getMonth() + 1}`
        : bDate
            .toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
            .toUpperCase(),
      title: isVi
        ? `Sinh nhật tuổi ${summary.currentAgeYears + 1}`
        : `Turning ${summary.currentAgeYears + 1}`,
      subtitle: isVi
        ? `Còn ${summary.daysUntilNextBirthday} ngày`
        : `In ${summary.daysUntilNextBirthday} days`,
      sortDays: summary.daysUntilNextBirthday,
      onPress: () => navigation.navigate('LifeWrapped', { mode: 'birthday' }),
    });

    items.sort((a, b) => a.sortDays - b.sortDays);

    const activeGoals = goals.filter(g => !g.completed).slice(0, 2);
    const goalRows: TimelineItem[] = activeGoals.map(g => ({
      id: `goal-${g.id}`,
      dateLabel: isVi ? `MỤC TIÊU THÁNG ${now.getMonth() + 1}` : 'ACTIVE GOAL',
      title: g.title,
      subtitle:
        g.trackingType === 'one-time'
          ? isVi
            ? 'Đang thực hiện'
            : 'In progress'
          : `${isVi ? 'Đang thực hiện' : 'Progress'} · ${g.currentValue}/${g.targetValue} ${g.unit ?? ''}`.trim(),
      sortDays: 10,
      goalId: g.id,
      goalDone: g.completed,
    }));

    return [...items.slice(0, 2), ...goalRows, ...items.slice(2, 4)].slice(
      0,
      5,
    );
  }, [goals, isHalloween, isTet, isValentine, isVi, milestones, navigation, now, summary]);

  const shortcuts = useMemo(
    () => [
      {
        id: 'planner',
        title: isVi ? 'Kế hoạch' : 'Year Planner',
        sub: isVi ? 'Mục tiêu & lịch trình' : 'Goals & schedule',
        Icon: CalendarCheck,
        festive: false,
        onPress: () => navigation.navigate('YearPlanner', {}),
      },
      {
        id: 'pixels',
        title: 'Year in Pixels',
        sub: isVi ? 'Sắc màu từng ngày' : 'Daily mood grid',
        Icon: LayoutGrid,
        festive: false,
        onPress: () => navigation.navigate('YearInPixels'),
      },
      {
        id: 'capsule',
        title: isVi ? 'Thư tương lai' : 'Time Capsule',
        sub: isVi ? 'Gửi mình sau này' : 'Letters ahead',
        Icon: Mail,
        festive: false,
        onPress: () => navigation.navigate('TimeCapsule'),
      },
      {
        id: 'bucket',
        title: 'Bucket List',
        sub: isVi ? 'Điều muốn thực hiện' : 'Life dreams',
        Icon: Compass,
        festive: false,
        onPress: () => navigation.navigate('BucketList'),
      },
      {
        id: 'milestone',
        title: isVi ? 'Cột mốc' : 'Milestones',
        sub: isVi ? 'Chạm để thắp sao' : 'Light the star',
        Icon: Star,
        festive: true,
        onPress: () => {
          if (scene3dEnabled) {
            sceneRef.current?.tapStar();
          }
          navigation.navigate('MilestoneEditor', {});
        },
      },
      {
        id: 'memory',
        title: isVi ? 'Kỷ niệm' : 'Memories',
        sub: isVi ? 'Đặt thêm hộp quà' : 'Drop a gift box',
        Icon: Gift,
        festive: true,
        onPress: () => {
          if (scene3dEnabled) {
            sceneRef.current?.addGift();
            showToast(
              isVi
                ? 'Một hộp quà mới đã đặt dưới gốc cây thông.'
                : 'A new gift box appeared beneath the tree.',
            );
          } else {
            navigation.navigate('MilestoneEditor', {});
          }
        },
      },
      {
        id: 'journal',
        title: isVi ? 'Nhật ký' : 'Weekly Journal',
        sub: isVi ? 'Viết cho hôm nay' : 'Reflect gently',
        Icon: BookOpen,
        festive: false,
        onPress: () => navigation.navigate('WeeklyJournal', {}),
      },
      {
        id: 'wrapped',
        title: isVi ? 'Tổng kết năm' : 'Yearly Wrapped',
        sub: isVi ? `Bắn pháo hoa ${currentYear}` : `Celebrate ${currentYear}`,
        Icon: Sparkles,
        festive: true,
        onPress: () => {
          if (scene3dEnabled) {
            scrollRef.current?.scrollTo({ y: 0, animated: true });
            sceneRef.current?.celebrate(
              isVi
                ? `Chúc mừng hành trình ${currentYear} thật rực rỡ!`
                : `Celebrating your ${currentYear} journey!`,
            );
          } else {
            navigation.navigate('LifeWrapped', { mode: 'yearly' });
          }
        },
      },
      {
        id: 'share',
        title: isVi ? 'Chia sẻ ảnh' : 'Share Studio',
        sub: isVi ? 'Xuất thẻ 9:16, 1:1' : 'Export share cards',
        Icon: Share2,
        festive: false,
        onPress: () => navigation.navigate('ShareStudio', {}),
      },
      {
        id: 'daily',
        title: isVi ? 'Đánh giá ngày' : 'Daily Reflection',
        sub: isVi ? 'Ghi chú & ảnh hôm nay' : 'Notes & photos',
        Icon: PenLine,
        festive: false,
        onPress: () =>
          navigation.navigate('DailyReflection', { dateISO: todayISO }),
      },
    ],
    [currentYear, isVi, navigation, scene3dEnabled, showToast, todayISO],
  );

  const focusChapter = useMemo(() => {
    if (viewScope !== 'chapter') {
      return null;
    }
    return (
      chapters.find(c => c.id === selectedChapterId) ?? chapters[0] ?? null
    );
  }, [chapters, selectedChapterId, viewScope]);

  const previewCounts = useMemo(() => {
    if (!previewCell) {
      return { milestones: 0, memories: 0 };
    }
    return {
      milestones: milestones.filter(m =>
        isDateInRange(m.date, previewCell.startDate, previewCell.endDate),
      ).length,
      memories: memories.filter(m =>
        isDateInRange(m.date, previewCell.startDate, previewCell.endDate),
      ).length,
    };
  }, [memories, milestones, previewCell]);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: event => {
      scrollY.value = event.contentOffset.y;
    },
  });

  // Clean status-bar safe-area backdrop that fades in only once scrolled (skipped in transparentScrollBg mode)
  const statusBarShieldStyle = useAnimatedStyle(() => ({
    opacity: transparentScrollBg
      ? 0
      : interpolate(
          scrollY.value,
          [100, 210],
          [0, 0.96],
          Extrapolation.CLAMP,
        ),
  }), [transparentScrollBg]);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <Animated.View
        pointerEvents="none"
        style={[
          styles.statusBarShield,
          statusBarShieldStyle,
          {
            height: insets.top + 6,
            backgroundColor: colors.background,
          },
        ]}
      />

      {/* ================================================================
          LAYER 0: INDEPENDENT 3D HERO LAYER (SCROLLS UP WITH PARALLAX)
          Hits the top edge & glides out smoothly so lower content stays 100% crisp!
         ================================================================ */}
      <SeasonalScene3D
        ref={sceneRef}
        sceneType={activeSceneType}
        height={transparentScrollBg ? screenHeight : heroViewportHeight}
        scrollY={scrollY}
        fullScreenScroll={transparentScrollBg}
        enabled={scene3dEnabled}
        animationsEnabled={animationsEnabled}
        snowEnabled={snowEnabled}
        quality={sceneQuality}
        autoQuality={isSpring && autoSceneQuality}
        wishes={wishes}
      />

      {/* ================================================================
          LAYER 1: SCROLLING CONTENT (AGE SECTION TRANSPARENT OVER SNOW)
          Age 30 glides cleanly over the retreating 3D scene with ZERO scrim/box;
          lower sections sit on crisp, clear #081C22 (Dark) / #EAF1F2 (Light).
         ================================================================ */}
      <Animated.ScrollView
        ref={scrollRef}
        style={styles.transparentScroll}
        scrollEnabled={!heroDragActive}
        showsVerticalScrollIndicator={false}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: bottomScrollPadding },
        ]}
      >
        {/* Transparent Hero Window over the 3D Scene (relays taps & horizontal orbit to 3D with vertical scroll lock) */}
        <View style={[styles.heroWindow, { height: heroViewportHeight }]}>
          <GestureDetector gesture={heroGesture}>
            <View style={styles.heroOrbitPad} />
          </GestureDetector>
          {/* Top Greeting & Controls floating directly over open sky */}
          <View
            style={[
              styles.greetOverlay,
              { paddingTop: Math.max(insets.top + 14, 42) },
            ]}
            pointerEvents="box-none"
          >
            <View style={styles.greetTextCol} pointerEvents="none">
              <View style={styles.dateRow}>
                <Svg width={10} height={10} viewBox="0 0 24 24">
                  <SvgPath
                    d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z"
                    fill={isSpring || isWinter ? sceneAccent : colors.gold}
                  />
                </Svg>
                <Text
                  style={[
                    styles.dateOverline,
                    headerShadow,
                    { color: headerInkSecondary },
                  ]}
                >
                  {formattedDateHeader}
                </Text>
              </View>
              <Text
                style={[
                  typography.editorialHero,
                  styles.greetTitle,
                  headerShadow,
                  { color: headerInkPrimary },
                ]}
                numberOfLines={2}
              >
                {greetingParts.base}
                {greetingParts.name ? ', ' : ''}
                {greetingParts.name ? (
                  <Text
                    style={{
                      color: headerInkGold,
                      fontFamily: fontFamilies.sansSemiBold,
                    }}
                  >
                    {greetingParts.name}
                  </Text>
                ) : null}
              </Text>
            </View>

            <PressableScale
              onPress={() => setDisplaySheetOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={t('dashboard.displayOptions')}
              style={[
                styles.sceneControlBtn,
                {
                  borderColor:
                    (isAutumn || isSpring || isWinter) && scene3dEnabled
                      ? isSpring
                        ? 'rgba(232, 161, 188, 0.55)'
                        : isWinter
                          ? 'rgba(181, 221, 245, 0.55)'
                        : 'rgba(255, 213, 132, 0.55)'
                      : colors.borderStrong,
                  backgroundColor:
                    (isAutumn || isSpring || isWinter) && scene3dEnabled
                      ? isWinter
                        ? 'rgba(16, 28, 53, 0.42)'
                        : 'rgba(20, 31, 27, 0.42)'
                      : 'transparent',
                },
              ]}
            >
              <SlidersHorizontal size={17} color={headerInkGold} />
            </PressableScale>
          </View>
        </View>

        {/* TRANSPARENT SCROLLING CONTENT COLUMN */}
        <View
          style={[
            styles.bodyColumn,
            {
              maxWidth: contentMaxWidth,
              paddingHorizontal: 24,
            },
          ]}
        >
          {/* 2. SCULPTURAL AGE & EDITORIAL STATS (100% Transparent Backdrop!) */}
          <View style={styles.heroSection}>
            <View style={styles.ageHeaderRow}>
              <View style={styles.ageRow}>
                <Text
                  style={[
                    typography.editorialAge,
                    readableShadow,
                    { color: bodyInkPrimary },
                  ]}
                >
                  {summary.currentAgeYears}
                </Text>
                <View
                  style={[
                    styles.ageMetaCol,
                    { borderLeftColor: `${bodyInkGold}80` },
                  ]}
                >
                  <Text
                    style={[
                      styles.ageUnitMain,
                      readableShadow,
                      { color: bodyInkPrimary },
                    ]}
                  >
                    {isVi ? 'tuổi' : 'years'}
                  </Text>
                  <Text
                    style={[
                      styles.ageUnitSub,
                      readableShadow,
                      { color: bodyInkSecondary },
                    ]}
                  >
                    {isVi
                      ? `${summary.currentAgeMonthsRemainder} tháng`
                      : `${summary.currentAgeMonthsRemainder} months`}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.seasonPill,
                  {
                    borderColor: overSeasonal3D
                      ? `${sceneAccent}80`
                      : colors.borderStrong,
                  },
                ]}
              >
                <View
                  style={[
                    styles.seasonPillDot,
                    {
                      backgroundColor: isSpring
                        ? sceneAccent
                        : colors.christmasRed,
                    },
                  ]}
                />
                <Text
                  style={[
                    styles.seasonPillText,
                    readableShadow,
                    { color: bodyInkGold },
                  ]}
                >
                  {isSpring
                    ? isVi
                      ? `Xuân ${currentYear}`
                      : `Spring ${currentYear}`
                    : isAutumn
                    ? isVi
                      ? `Thu ${currentYear}`
                      : `Autumn ${currentYear}`
                    : isHalloween
                      ? `Halloween ${currentYear}`
                      : isValentine
                        ? `Valentine ${currentYear}`
                        : isTet
                          ? isVi
                            ? `Tết Nguyên đán`
                            : 'Lunar New Year'
                          : isVi
                            ? `Giáng sinh ${currentYear}`
                            : `Christmas ${currentYear}`}
                </Text>
              </View>
            </View>

            {/* Hairline Editorial Stats Row */}
            <View
              style={[
                styles.statsRow,
                {
                  borderTopColor: colors.border,
                  borderBottomColor: colors.border,
                },
              ]}
            >
              <Pressable
                style={styles.statColLeft}
                onPress={toggleHeroMetricMode}
                accessibilityRole="button"
              >
                <Text
                  style={[
                    styles.statLabel,
                    readableShadow,
                    { color: bodyInkSecondary },
                  ]}
                >
                  {isVi ? 'Thời gian đã sống' : 'Time lived'}
                </Text>
                <View style={styles.statValueLine}>
                  <Text
                    style={[
                      typography.editorialStat,
                      readableShadow,
                      { color: bodyInkPrimary },
                    ]}
                  >
                    {(heroMetricMode === 'days'
                      ? summary.daysLived
                      : summary.weeksLived
                    ).toLocaleString()}
                  </Text>
                  <Text
                    style={[
                      styles.statUnit,
                      readableShadow,
                      { color: bodyInkGold },
                    ]}
                  >
                    {heroMetricMode === 'days'
                      ? isVi
                        ? 'ngày'
                        : 'days'
                      : isVi
                        ? 'tuần'
                        : 'weeks'}
                  </Text>
                </View>
              </Pressable>

              <View
                style={[
                  styles.statColRight,
                  { borderLeftColor: colors.border },
                ]}
              >
                <Text
                  style={[
                    styles.statLabel,
                    readableShadow,
                    { color: bodyInkSecondary },
                  ]}
                >
                  {isVi
                    ? `Hành trình năm ${currentYear}`
                    : `Year ${currentYear}`}
                </Text>
                <View style={styles.statValueLine}>
                  <Text
                    style={[
                      typography.editorialStat,
                      readableShadow,
                      { color: bodyInkPrimary },
                    ]}
                  >
                    {yearPercent}
                  </Text>
                  <Text
                    style={[
                      styles.statUnit,
                      readableShadow,
                      { color: bodyInkGold },
                    ]}
                  >
                    %
                  </Text>
                </View>
              </View>
            </View>

            {/* Christmas Red -> Gold Progress Bar */}
            <View style={styles.lifeProgressWrap}>
              <View style={styles.lifeProgressTop}>
                <Text
                  style={[
                    styles.lifeProgressCap,
                    readableShadow,
                    { color: bodyInkSecondary },
                  ]}
                >
                  {isVi
                    ? `Tiến độ mốc cuộc đời ${profile.targetAgeYears} năm`
                    : `${profile.targetAgeYears}-year life horizon`}
                </Text>
                <Text
                  style={[
                    styles.lifeProgressPct,
                    readableShadow,
                    { color: bodyInkGold },
                  ]}
                >
                  {lifePercent}%
                </Text>
              </View>
              <View
                style={[
                  styles.lifeBarTrack,
                  { backgroundColor: colors.futureCell },
                ]}
              >
                <Animated.View style={[styles.lifeBarFillWrap, lifeBarStyle]}>
                  <Svg width="100%" height={4}>
                    <Defs>
                      <LinearGradient id="lifeGrad" x1="0" y1="0" x2="1" y2="0">
                        <Stop
                          offset="0%"
                          stopColor={isSpring ? '#E8A1BC' : colors.christmasRed}
                        />
                        <Stop
                          offset="100%"
                          stopColor={colors.gold}
                        />
                      </LinearGradient>
                    </Defs>
                    <Rect
                      x="0"
                      y="0"
                      width="100%"
                      height="4"
                      rx="2"
                      fill="url(#lifeGrad)"
                    />
                  </Svg>
                </Animated.View>
              </View>
            </View>
          </View>

          <View style={styles.onThisDayWrap}>
            <OnThisDayCard
              overDarkScene={overSeasonal3D && !(isWinter && !isDark)}
            />
          </View>

          <StarDivider gold={bodyInkGold} />

          {/* 3. TRANSPARENT LIFE GRID */}
          <View style={styles.sectionBlock}>
            <EditorialLifeGrid
              birthDate={profile.birthDate}
              targetAgeYears={profile.targetAgeYears}
              granularity={granularity}
              onChangeGranularity={(g: GridGranularity) =>
                setGridGranularity(g)
              }
              summary={summary}
              milestones={milestones}
              memories={memories}
              animationsEnabled={animationsEnabled}
              overDarkScene={overSeasonal3D && !(isWinter && !isDark)}
              isSpring={isSpring}
              onSelectCell={setPreviewCell}
              onOpenFullScreen={() => setFullScreenGridOpen(true)}
            />
          </View>

          <StarDivider gold={bodyInkGold} />

          {/* 4. SEASONAL MOOD SELECTION */}
          <View style={styles.sectionBlock}>
            <Text
              style={[
                styles.sectionKicker,
                readableShadow,
                { color: bodyInkGold },
              ]}
            >
              {isVi ? 'NHẬT KÝ CẢM XÚC' : 'DAILY MOOD'}
            </Text>
            <View style={styles.moodHeadRow}>
              <Text
                style={[
                  typography.editorialSection,
                  readableShadow,
                  { color: bodyInkPrimary },
                ]}
              >
                {isVi ? 'Hôm nay bạn thế nào?' : 'How are you today?'}
              </Text>
              <Pressable
                onPress={() =>
                  navigation.navigate('DailyReflection', { dateISO: todayISO })
                }
                hitSlop={8}
              >
                <Text
                  style={[
                    styles.linkTiny,
                    readableShadow,
                    { color: bodyInkGold },
                  ]}
                >
                  {isVi ? 'Ghi chú →' : 'Journal →'}
                </Text>
              </Pressable>
            </View>

            <View style={styles.moodsRow}>
              {(isWinter
                ? WINTER_CRYSTALS
                : isSpring
                ? SPRING_BLOSSOMS
                : isAutumn
                ? AUTUMN_MAPLES
                : isHalloween
                  ? HALLOWEEN_PUMPKINS
                  : isValentine
                    ? VALENTINE_CHARMS
                    : isTet
                      ? TET_LANTERNS
                      : MOOD_BAUBLES
              ).map((spec, idx) => {
                const selected = todayPixel?.mood === spec.id;
                const label = t(`pixels.moods.${spec.id}`);
                return (
                  <PressableScale
                    key={spec.id}
                    onPress={() => handleSelectMood(spec, idx)}
                    accessibilityRole="button"
                    accessibilityLabel={label}
                    style={styles.moodItem}
                  >
                    {isSpring ? (
                      <View
                        style={[
                          styles.baubleContainer,
                          selected && {
                            transform: [{ translateY: -3 }, { scale: 1.07 }],
                          },
                        ]}
                      >
                        {selected ? (
                          <View
                            pointerEvents="none"
                            style={[
                              styles.springMoodHalo,
                              { borderColor: `${sceneAccent}CC` },
                            ]}
                          />
                        ) : null}
                        <SpringMoodArtwork mood={spec.id} size={48} />
                      </View>
                    ) : isWinter ? (
                      <WinterIceMood
                        spec={spec}
                        selected={selected}
                        accent={bodyInkGold}
                      />
                    ) : isAutumn ? (
                      <AutumnMapleMood
                        spec={spec}
                        index={idx}
                        selected={selected}
                        isDark={isDark || (overSeasonal3D && !(isWinter && !isDark))}
                        gold={bodyInkGold}
                      />
                    ) : isHalloween ? (
                      <HalloweenPumpkinMood
                        spec={spec}
                        index={idx}
                        selected={selected}
                        isDark={isDark}
                        gold={colors.gold}
                      />
                    ) : isValentine ? (
                      <ValentineRoseCharm
                        spec={spec}
                        index={idx}
                        selected={selected}
                        gold={colors.gold}
                      />
                    ) : isTet ? (
                      <TetSilkLantern
                        spec={spec}
                        selected={selected}
                        gold={colors.gold}
                      />
                    ) : (
                      <LuxuryGlassBauble
                        spec={spec}
                        selected={selected}
                        gold={bodyInkGold}
                      />
                    )}
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.moodLabel,
                        readableShadow,
                        {
                          color: selected ? bodyInkGold : bodyInkSecondary,
                          fontFamily: selected
                            ? fontFamilies.sansSemiBold
                            : fontFamilies.sansMedium,
                        },
                      ]}
                    >
                      {label}
                    </Text>
                  </PressableScale>
                );
              })}

              {flyingColor ? (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.flyingOrb,
                    flyingBaubleStyle,
                    {
                      backgroundColor: flyingColor,
                      borderColor:
                        isSpring || isWinter ? sceneAccent : colors.gold,
                    },
                  ]}
                />
              ) : null}
            </View>

            <Text
              style={[
                styles.moodCaption,
                readableShadow,
                { color: bodyInkSecondary },
              ]}
            >
              {moodNote ??
                (scene3dEnabled
                  ? isSpring
                    ? isVi
                      ? 'Chọn một cánh hoa cảm xúc để ghi dấu ngày hôm nay bên hồ Xuân.'
                      : 'Choose a sakura mood blossom to mark today by the spring lake.'
                    : isAutumn
                    ? isVi
                      ? 'Chọn một chiếc lá phong cảm xúc để thả nhẹ xuống mặt hồ thu.'
                      : 'Pick a maple leaf mood to drift gently onto the autumn lake.'
                    : isWinter
                    ? isVi
                      ? 'Chọn một tinh thể băng để lưu lại cảm xúc hôm nay bên hồ đông.'
                      : 'Choose an ice crystal to mark today beside the frozen lake.'
                    : isHalloween
                    ? isVi
                      ? 'Chọn một cảm xúc để thắp một quả bí ngô mới trong khu vườn đêm nay.'
                      : 'Pick a mood to carve and light a new pumpkin in tonight’s garden.'
                    : isValentine
                      ? isVi
                        ? 'Chọn một cảm xúc để nở một bông hoa mới trên cành.'
                        : 'Pick a mood to bloom a fresh flower on the branch.'
                      : isTet
                        ? isVi
                          ? 'Chọn một chiếc đèn lồng cảm xúc để thắp sáng cành mai xuân.'
                          : 'Pick a silk lantern to glow beside the spring mai tree.'
                        : isVi
                          ? 'Chọn một quả châu cảm xúc để treo lên cây thông đêm nay.'
                          : 'Pick a glass ornament to hang on tonight’s tree.'
                  : isVi
                    ? 'Chạm một trạng thái để lưu vào Year in Pixels.'
                    : 'Tap a mood to record it in Year in Pixels.')}
            </Text>
          </View>

          <StarDivider gold={bodyInkGold} />

          {/* 5. TRANSPARENT 2-COLUMN SHORTCUTS WITH DEDICATED ICONS */}
          <View style={styles.sectionBlock}>
            <Text
              style={[
                typography.editorialSection,
                readableShadow,
                { color: bodyInkPrimary },
              ]}
            >
              {isVi ? 'Lối tắt' : 'Shortcuts'}
            </Text>

            <View style={styles.shortcutGrid}>
              {shortcuts.map(item => {
                const IconComp = item.Icon;
                return (
                  <PressableScale
                    key={item.id}
                    onPress={item.onPress}
                    style={[
                      styles.shortcutItem,
                      { borderBottomColor: colors.border },
                    ]}
                  >
                    <View
                      style={[
                        styles.shortcutIconSlot,
                        {
                          borderColor: item.festive
                            ? `${colors.christmasRed}66`
                            : colors.border,
                        },
                      ]}
                    >
                      <IconComp
                        size={16}
                        color={
                          overSeasonal3D
                            ? isSpring
                              ? '#C95682'
                              : isWinter
                                ? isDark
                                  ? '#B5DDF5'
                                  : '#285775'
                                : '#A9682A'
                            : item.festive
                              ? colors.christmasRed
                              : colors.gold
                        }
                        strokeWidth={1.75}
                      />
                    </View>
                    <View style={styles.shortcutTextCol}>
                      <Text
                        style={[
                          styles.shortcutTitle,
                          readableShadow,
                          { color: bodyInkPrimary },
                        ]}
                        numberOfLines={1}
                      >
                        {item.title}
                      </Text>
                      <Text
                        style={[
                          styles.shortcutSub,
                          readableShadow,
                          { color: bodyInkSecondary },
                        ]}
                        numberOfLines={1}
                      >
                        {item.sub}
                      </Text>
                    </View>
                  </PressableScale>
                );
              })}
            </View>
          </View>

          <StarDivider gold={colors.gold} />

          {/* 6. TRANSPARENT MINIMALIST VERTICAL TIMELINE */}
          <View style={styles.sectionBlock}>
            <Text
              style={[
                typography.editorialSection,
                upcomingTextShadow,
                { color: bodyInkPrimary },
              ]}
            >
              {isVi ? 'Sắp tới' : 'Upcoming'}
            </Text>

            <View style={styles.timelineWrap}>
              <View
                style={[
                  styles.timelineRail,
                  { backgroundColor: `${bodyInkGold}44` },
                ]}
              />

              {upcomingItems.map(item => (
                <Pressable
                  key={item.id}
                  disabled={!item.onPress}
                  onPress={item.onPress}
                  style={styles.tlItem}
                >
                  <View
                    style={[
                      styles.tlDot,
                      item.isChristmas
                        ? {
                            backgroundColor: colors.christmasRed,
                            borderColor: bodyInkGold,
                          }
                        : item.goalId
                          ? {
                              backgroundColor: 'transparent',
                              borderColor: bodyInkGold,
                            }
                          : {
                              backgroundColor: 'transparent',
                              borderColor: colors.textSecondary,
                            },
                    ]}
                  />

                  <View style={styles.tlDateRow}>
                    <Text
                      style={[
                        styles.tlDateText,
                        upcomingTextShadow,
                        {
                          color: item.isChristmas
                            ? bodyInkGold
                            : bodyInkSecondary,
                        },
                      ]}
                    >
                      {item.dateLabel}
                    </Text>
                    {item.isChristmas ? (
                      <View
                        style={[
                          styles.xmasBadge,
                          {
                            borderColor: overSeasonal3D
                              ? `${sceneAccent}88`
                              : `${colors.christmasRed}88`,
                            backgroundColor: overSeasonal3D
                              ? isWinter
                                ? 'rgba(16, 28, 53, 0.42)'
                                : 'rgba(20, 31, 27, 0.45)'
                              : 'transparent',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.xmasBadgeText,
                            upcomingTextShadow,
                            {
                              color: overSeasonal3D
                                ? sceneAccent
                                : colors.christmasRed,
                            },
                          ]}
                        >
                          {item.id === 'holiday-lunar-ny'
                            ? isVi
                              ? '✦ Xuân Sum Vầy'
                              : '✦ Lunar New Year'
                            : isVi
                              ? '✦ Đêm Giáng sinh'
                              : '✦ Christmas Eve'}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  {item.isChristmas ? (
                    <View
                      style={[
                        styles.xmasPanel,
                        {
                          backgroundColor: colors.glassBg,
                          borderLeftColor: colors.gold,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.tlTitle,
                          upcomingTextShadow,
                          { color: colors.textPrimary },
                        ]}
                      >
                        {item.title}
                      </Text>
                      <Text
                        style={[
                          styles.tlSub,
                          upcomingTextShadow,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {item.subtitle}
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.tlBodyRow}>
                      <View style={styles.tlCopyCol}>
                        <Text
                          style={[
                            styles.tlTitle,
                            upcomingTextShadow,
                            { color: bodyInkPrimary },
                          ]}
                        >
                          {item.title}
                        </Text>
                        <Text
                          style={[
                            styles.tlSub,
                            upcomingTextShadow,
                            { color: bodyInkSecondary },
                          ]}
                        >
                          {item.subtitle}
                        </Text>
                      </View>

                      {item.goalId ? (
                        <PressableScale
                          disabled={item.goalDone}
                          onPress={() => {
                            toggleGoalComplete(item.goalId!);
                            if (scene3dEnabled) {
                              sceneRef.current?.tapStar();
                            }
                            showToast(
                              isVi
                                ? 'Tuyệt vời! Bạn đã hoàn thành mục tiêu — ngôi sao trên cây đã sáng.'
                                : 'Goal completed! The star on the tree shines bright.',
                            );
                          }}
                          style={[
                            styles.goalPillBtn,
                            item.goalDone
                              ? {
                                  backgroundColor: bodyInkGold,
                                  borderColor: bodyInkGold,
                                }
                              : {
                                  backgroundColor: overSeasonal3D
                                    ? isWinter
                                      ? 'rgba(16, 28, 53, 0.42)'
                                      : 'rgba(20, 31, 27, 0.42)'
                                    : 'transparent',
                                  borderColor: bodyInkGold,
                                },
                          ]}
                        >
                          <Text
                            style={[
                              styles.goalPillText,
                              !item.goalDone && upcomingTextShadow,
                              {
                                color: item.goalDone
                                  ? colors.accentText
                                  : bodyInkGold,
                              },
                            ]}
                          >
                            {item.goalDone
                              ? isVi
                                ? '✓ Đã xong'
                                : '✓ Done'
                              : isVi
                                ? 'Hoàn thành'
                                : 'Complete'}
                          </Text>
                        </PressableScale>
                      ) : null}
                    </View>
                  )}
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      </Animated.ScrollView>

      {/* FLOATING TOAST */}
      {toastText ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.toastWrap,
            toastAnimStyle,
            {
              backgroundColor: colors.surface,
              borderColor: `${colors.gold}58`,
            },
          ]}
        >
          <Text
            style={[styles.toastText, { color: colors.textPrimary }]}
            numberOfLines={2}
          >
            {toastText}
          </Text>
        </Animated.View>
      ) : null}

      {/* DISPLAY & 3D SCENE CONTROLS SHEET */}
      <ModalSheet
        visible={displaySheetOpen}
        onClose={() => setDisplaySheetOpen(false)}
        title={isVi ? 'Tuỳ chỉnh 3D & Hiển thị' : '3D Scene & Display'}
      >
        <View style={styles.sheetStack}>
          <Text style={[typography.label, { color: colors.textSecondary }]}>
            {isVi ? 'Chủ đề 3D theo mùa' : 'Seasonal 3D Theme'}
          </Text>
          <SegmentedControl
            value={activeSceneType}
            onChange={v =>
              updateSeasonal({
                enabled: true,
                autoApply: false,
                manualThemeId: v as
                  | 'christmas'
                  | 'lunar-new-year'
                  | 'valentine'
                  | 'halloween'
                  | 'spring'
                  | 'autumn'
                  | 'winter',
              })
            }
            options={[
              {
                value: 'christmas',
                label: isVi ? 'Noel' : 'Xmas',
              },
              {
                value: 'lunar-new-year',
                label: isVi ? 'Tết' : 'Tet',
              },
              {
                value: 'valentine',
                label: 'Val',
              },
              {
                value: 'halloween',
                label: 'Hal',
              },
              {
                value: 'spring',
                label: isVi ? 'Xuân' : 'Spring',
              },
              {
                value: 'autumn',
                label: isVi ? 'Thu' : 'Fall',
              },
              {
                value: 'winter',
                label: isVi ? 'Đông' : 'Winter',
              },
            ]}
          />

          <Text style={[typography.label, { color: colors.textSecondary }]}>
            {isVi ? 'Giao diện (Sáng / Tối)' : 'Appearance (Light / Dark)'}
          </Text>
          <SegmentedControl
            value={preference}
            onChange={setPreference}
            options={[
              { value: 'light', label: isVi ? 'Sáng' : 'Light' },
              { value: 'dark', label: isVi ? 'Tối' : 'Dark' },
              { value: 'system', label: isVi ? 'Hệ thống' : 'System' },
            ]}
          />

          <View style={styles.switchRow}>
            <Text style={[typography.body, { color: colors.textPrimary }]}>
              {isVi ? 'Khung cảnh 3D tương tác' : 'Interactive 3D Scene'}
            </Text>
            <AppSwitch
              value={scene3dEnabled}
              onValueChange={v => updateSeasonal({ scene3dEnabled: v })}
            />
          </View>

          {isAutumn || isSpring || isWinter ? (
            <View style={styles.switchRow}>
              <Text style={[typography.body, { color: colors.textPrimary }]}>
                {isVi
                  ? 'Nền 3D trong suốt khi cuộn (Xuân / Thu / Đông)'
                  : 'Transparent 3D scroll bg (Spring / Fall / Winter)'}
              </Text>
              <AppSwitch
                value={seasonal.transparentScrollBg ?? false}
                onValueChange={v => updateSeasonal({ transparentScrollBg: v })}
              />
            </View>
          ) : null}

          <View style={styles.switchRow}>
            <Text style={[typography.body, { color: colors.textPrimary }]}>
              {isWinter
                ? isVi
                  ? 'Hiệu ứng tuyết rơi nhẹ'
                  : 'Gentle snowfall'
                : isSpring
                ? isVi
                  ? 'Hiệu ứng cánh hoa anh đào rơi'
                  : 'Falling Cherry Blossoms'
                : isAutumn
                ? isVi
                  ? 'Hiệu ứng lá phong rơi'
                  : 'Falling Maple Leaves'
                : isHalloween
                  ? isVi
                    ? 'Sương mù mặt đất & đàn dơi'
                    : 'Ground Fog & Bats'
                  : isValentine
                    ? isVi
                      ? 'Hiệu ứng cánh hoa hồng rơi'
                      : 'Falling Rose Petals'
                    : isTet
                      ? isVi
                        ? 'Hiệu ứng cánh hoa mai rơi'
                        : 'Falling Mai Petals'
                      : isVi
                        ? 'Hiệu ứng tuyết rơi'
                        : 'Falling Snow'}
            </Text>
            <AppSwitch
              value={snowEnabled}
              onValueChange={v => updateSeasonal({ snowEnabled: v })}
            />
          </View>

          <View style={styles.switchRow}>
            <Text style={[typography.body, { color: colors.textPrimary }]}>
              {isVi ? 'Hoạt ảnh mượt' : 'Animations'}
            </Text>
            <AppSwitch
              value={animationsEnabled}
              onValueChange={v => updateSeasonal({ animationsEnabled: v })}
            />
          </View>

          <Text style={[typography.label, { color: colors.textSecondary }]}>
            {isVi ? 'Chất lượng đồ hoạ 3D' : '3D Render Quality'}
          </Text>
          <SegmentedControl
            value={String(sceneQualityPreference) as 'auto' | '0' | '1' | '2'}
            onChange={v =>
              updateSeasonal({
                sceneQualityAuto: v === 'auto',
                ...(v === 'auto' ? {} : { sceneQuality: Number(v) as 0 | 1 | 2 }),
              })
            }
            options={[
              { value: 'auto', label: isVi ? 'Tự động' : 'Auto' },
              { value: '0', label: isVi ? 'Thấp' : 'Low' },
              { value: '1', label: isVi ? 'Vừa' : 'Medium' },
              { value: '2', label: isVi ? 'Cao' : 'High' },
            ]}
          />

          <Button
            label={
              isSpring
                ? isVi
                  ? '✦ Phát lại cảnh hồ hoa anh đào'
                  : '✦ Replay Sakura Lake'
                : isAutumn
                ? isVi
                  ? '✦ Phát lại khung cảnh mùa thu 3D'
                  : '✦ Replay Autumn Lake Entrance'
                : isHalloween
                ? isVi
                  ? '✦ Phát lại hiệu ứng Halloween 3D'
                  : '✦ Replay Halloween Entrance'
                : isValentine
                  ? isVi
                    ? '✦ Phát lại hoa hồng nở'
                    : '✦ Replay Opening Roses'
                  : isTet
                    ? isVi
                      ? '✦ Phát lại hoa mai nở'
                      : '✦ Replay Mai Blossoms'
                    : isVi
                      ? '✦ Phát lại hiệu ứng mở màn 3D'
                      : '✦ Replay 3D Entrance'
            }
            variant="secondary"
            onPress={() => {
              setDisplaySheetOpen(false);
              scrollRef.current?.scrollTo({ y: 0, animated: true });
              setTimeout(() => sceneRef.current?.replayEntrance(), 220);
            }}
          />

          {isHalloween ? (
            <Button
              label={
                isVi
                  ? '✦ Triệu hồi ma thuật & thắp đèn lồng'
                  : '✦ Cast Magic & Light Lantern'
              }
              variant="secondary"
              onPress={() => {
                setDisplaySheetOpen(false);
                scrollRef.current?.scrollTo({ y: 0, animated: true });
                setTimeout(() => {
                  sceneRef.current?.tapStar();
                  sceneRef.current?.addGift();
                }, 220);
              }}
            />
          ) : isValentine ? (
            <Button
              label={
                isVi
                  ? '✦ Mở hộp quà & thổi cánh hoa hồng'
                  : '✦ Open Gift & Petal Breeze'
              }
              variant="secondary"
              onPress={() => {
                setDisplaySheetOpen(false);
                scrollRef.current?.scrollTo({ y: 0, animated: true });
                setTimeout(() => {
                  sceneRef.current?.addGift();
                  sceneRef.current?.gust();
                }, 220);
              }}
            />
          ) : isTet ? (
            <Button
              label={
                isVi ? '✦ Gió thổi tung cánh mai' : '✦ Spring Wind Gust'
              }
              variant="secondary"
              onPress={() => {
                setDisplaySheetOpen(false);
                scrollRef.current?.scrollTo({ y: 0, animated: true });
                setTimeout(() => sceneRef.current?.gust(), 220);
              }}
            />
          ) : null}
        </View>
      </ModalSheet>

      {/* CELL PREVIEW SHEET */}
      <ModalSheet
        visible={previewCell !== null}
        onClose={() => setPreviewCell(null)}
        title={
          previewCell
            ? formatShortRange(
                previewCell.startDate,
                previewCell.endDate,
                i18n.language,
              )
            : ''
        }
      >
        {previewCell ? (
          <View style={styles.sheetStack}>
            <View style={styles.previewMetaRow}>
              <Badge
                label={t('gridDetail.ageAtPeriod', {
                  years: previewCell.ageYears,
                  months: previewCell.ageMonths,
                })}
                tone="accent"
              />
              <Badge
                label={t(`gridDetail.status.${previewCell.state}`)}
                tone="neutral"
              />
            </View>
            <Text style={[typography.body, { color: colors.textSecondary }]}>
              {t('gridDetail.previewSummary', {
                milestones: previewCounts.milestones,
                memories: previewCounts.memories,
              })}
            </Text>
            <View style={styles.previewActions}>
              <Button
                label={t('gridDetail.openFullDetail')}
                onPress={() => {
                  const target = previewCell;
                  setPreviewCell(null);
                  navigation.navigate('GridDetail', { cell: target });
                }}
              />
              <Button
                label={t('dashboard.addMilestone')}
                variant="secondary"
                onPress={() => {
                  const date = previewCell.startDate;
                  setPreviewCell(null);
                  navigation.navigate('MilestoneEditor', { presetDate: date });
                }}
              />
            </View>
          </View>
        ) : null}
      </ModalSheet>

      {/* FULL-SCREEN INTERACTIVE ZOOMABLE LIFE GRID MODAL */}
      <Modal
        visible={fullScreenGridOpen}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setFullScreenGridOpen(false)}
      >
        <SafeAreaView
          style={[
            styles.fullScreenWrap,
            { backgroundColor: colors.background },
          ]}
        >
          <View
            style={[
              styles.fullScreenHeader,
              { borderBottomColor: colors.border },
            ]}
          >
            <View style={styles.flex1}>
              <Text
                style={[
                  typography.editorialSection,
                  { color: colors.textPrimary },
                ]}
              >
                {t('common.appName')}
              </Text>
              <Text
                style={[typography.caption, { color: colors.textSecondary }]}
              >
                {t('dashboard.fullScreenSubtitle')}
              </Text>
            </View>
            <Pressable
              onPress={() => setFullScreenGridOpen(false)}
              style={[
                styles.iconBtn,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
            >
              <X size={20} color={colors.textPrimary} />
            </Pressable>
          </View>

          <View style={styles.fullScreenControls}>
            <SegmentedControl
              value={granularity}
              onChange={setGridGranularity}
              options={[
                { value: 'days', label: t('dashboard.granularity.days') },
                { value: 'weeks', label: t('dashboard.granularity.weeks') },
                { value: 'months', label: t('dashboard.granularity.months') },
                { value: 'years', label: t('dashboard.granularity.years') },
              ]}
            />
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.fullScreenBody}
          >
            <LifeGridCanvas
              birthDateISO={profile.birthDate}
              targetAgeYears={profile.targetAgeYears}
              granularity={granularity}
              focusChapter={focusChapter}
              milestones={milestones}
              chapters={chapters}
              showAgeAxis={showAgeAxis}
              showChapterTint={showChapterTint}
              containerWidth={contentMaxWidth - horizontalPadding * 2}
              onSelectCell={cell => {
                setFullScreenGridOpen(false);
                setPreviewCell(cell);
              }}
            />
            <View style={styles.fullScreenLegend}>
              <LifeGridLegend />
            </View>
            <View style={styles.switchRow}>
              <Text style={[typography.body, { color: colors.textPrimary }]}>
                {t('dashboard.showAgeAxis')}
              </Text>
              <AppSwitch
                value={showAgeAxis}
                onValueChange={setShowAgeAxis}
              />
            </View>
            <View style={styles.switchRow}>
              <Text style={[typography.body, { color: colors.textPrimary }]}>
                {t('dashboard.showChapterTint')}
              </Text>
              <AppSwitch
                value={showChapterTint}
                onValueChange={setShowChapterTint}
              />
            </View>
            <View style={styles.scopeRow}>
              <SegmentedControl
                value={viewScope}
                onChange={v =>
                  setGridViewScope(
                    v,
                    v === 'chapter' ? chapters[0]?.id ?? null : null,
                  )
                }
                options={[
                  { value: 'full', label: t('dashboard.scopeFull') },
                  { value: 'chapter', label: t('dashboard.scopeChapter') },
                ]}
              />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  statusBarShield: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 15,
  },
  transparentScroll: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: 'transparent',
  },
  heroWindow: {
    width: '100%',
    backgroundColor: 'transparent',
  },
  heroOrbitPad: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'transparent',
  },
  lightMistVeil: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  greetOverlay: {
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  greetTextCol: {
    flex: 1,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateOverline: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 11,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
  greetTitle: {
    marginTop: 5,
  },
  sceneControlBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: hairline,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bodyColumn: {
    width: '100%',
    alignSelf: 'center',
    backgroundColor: 'transparent',
  },
  heroSection: {
    marginTop: -12,
    backgroundColor: 'transparent',
  },
  ageHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  ageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 14,
  },
  ageMetaCol: {
    paddingBottom: 10,
    paddingLeft: 12,
    borderLeftWidth: 1.5,
  },
  ageUnitMain: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 15,
    lineHeight: 19,
  },
  ageUnitSub: {
    fontFamily: fontFamilies.sansRegular,
    fontSize: 13,
    marginTop: 2,
  },
  seasonPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: hairline,
    backgroundColor: 'transparent',
    marginBottom: 10,
  },
  seasonPillDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  seasonPillText: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 11,
  },
  statsRow: {
    flexDirection: 'row',
    marginTop: 22,
    borderTopWidth: hairline,
    borderBottomWidth: hairline,
  },
  statColLeft: {
    flex: 1,
    paddingVertical: 15,
    paddingRight: 12,
  },
  statColRight: {
    flex: 1,
    paddingVertical: 15,
    paddingLeft: 20,
    borderLeftWidth: hairline,
  },
  statLabel: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 11.5,
  },
  statValueLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 4,
    gap: 4,
  },
  statUnit: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 12.5,
  },
  lifeProgressWrap: {
    marginTop: 20,
  },
  lifeProgressTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  lifeProgressCap: {
    fontFamily: fontFamilies.sansRegular,
    fontSize: 12,
  },
  lifeProgressPct: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  lifeBarTrack: {
    height: 4,
    borderRadius: 99,
    overflow: 'hidden',
  },
  lifeBarFillWrap: {
    height: 4,
    borderRadius: 99,
    overflow: 'hidden',
  },
  onThisDayWrap: {
    marginTop: 14,
  },
  ornDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 28,
  },
  ornLine: {
    flex: 1,
    height: hairline,
  },
  sectionBlock: {
    marginTop: 24,
    backgroundColor: 'transparent',
  },
  sectionKicker: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1,
    marginBottom: 5,
  },
  moodHeadRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  linkTiny: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 12.5,
  },
  moodsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    position: 'relative',
  },
  moodItem: {
    alignItems: 'center',
    gap: 6,
    minWidth: 58,
  },
  baubleContainer: {
    width: 48,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  springMoodHalo: {
    position: 'absolute',
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1.5,
    backgroundColor: 'rgba(232, 161, 188, 0.1)',
  },
  moodLabel: {
    fontSize: 11.5,
  },
  flyingOrb: {
    position: 'absolute',
    left: '46%',
    top: 14,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    zIndex: 20,
  },
  moodCaption: {
    fontFamily: fontFamilies.sansRegular,
    fontSize: 12,
    marginTop: 14,
    minHeight: 18,
    lineHeight: 18,
  },
  shortcutGrid: {
    marginTop: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  shortcutItem: {
    width: '47%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 14,
    borderBottomWidth: hairline,
    backgroundColor: 'transparent',
  },
  shortcutIconSlot: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: hairline,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcutTextCol: {
    flex: 1,
    minWidth: 0,
  },
  shortcutTitle: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 13.5,
    lineHeight: 18,
  },
  shortcutSub: {
    fontFamily: fontFamilies.sansRegular,
    fontSize: 11,
    marginTop: 2,
  },
  timelineWrap: {
    marginTop: 16,
    paddingLeft: 20,
    position: 'relative',
  },
  timelineRail: {
    position: 'absolute',
    left: 5,
    top: 10,
    bottom: 16,
    width: 1,
  },
  tlItem: {
    position: 'relative',
    paddingLeft: 14,
    paddingBottom: 20,
  },
  tlDot: {
    position: 'absolute',
    left: -20,
    top: 5,
    width: 11,
    height: 11,
    borderRadius: 5.5,
    borderWidth: 1.6,
  },
  tlDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  tlDateText: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 11,
    letterSpacing: 0.7,
  },
  xmasBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
    borderWidth: hairline,
    backgroundColor: 'transparent',
  },
  xmasBadgeText: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 10.5,
  },
  xmasPanel: {
    marginTop: 6,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    borderLeftWidth: 2,
  },
  tlBodyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 4,
  },
  tlCopyCol: {
    flex: 1,
    minWidth: 0,
  },
  tlTitle: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 14.5,
    lineHeight: 20,
  },
  tlSub: {
    fontFamily: fontFamilies.sansRegular,
    fontSize: 12,
    marginTop: 3,
    lineHeight: 17,
  },
  goalPillBtn: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 36,
    justifyContent: 'center',
    marginTop: 2,
  },
  goalPillText: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 11.5,
  },
  toastWrap: {
    position: 'absolute',
    left: 22,
    right: 22,
    bottom: 20,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    zIndex: 20,
  },
  toastText: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 12.5,
  },
  sheetStack: {
    gap: spacing.md,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: 4,
  },
  previewMetaRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  previewActions: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  flex1: {
    flex: 1,
  },
  fullScreenWrap: {
    flex: 1,
  },
  fullScreenHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: hairline,
  },
  fullScreenControls: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  fullScreenBody: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  fullScreenLegend: {
    marginTop: spacing.xs,
  },
  scopeRow: {
    marginTop: spacing.xs,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
