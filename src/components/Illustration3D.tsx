import React from 'react';
import { Image, ImageSourcePropType, ImageStyle, StyleProp } from 'react-native';

export type Illustration3DName =
  | 'hourglass'
  | 'calendar'
  | 'journal'
  | 'capsule'
  | 'trophy'
  | 'target'
  | 'memories'
  | 'mood_great'
  | 'mood_happy'
  | 'mood_neutral'
  | 'mood_tired'
  | 'mood_difficult'
  | 'tet_envelope'
  | 'christmas_tree'
  | 'halloween_pumpkin'
  | 'summer_sun'
  | 'midautumn_moon';

const ASSET_MAP: Record<Illustration3DName, ImageSourcePropType> = {
  hourglass: require('../assets/3d/hourglass.png'),
  calendar: require('../assets/3d/calendar.png'),
  journal: require('../assets/3d/journal.png'),
  capsule: require('../assets/3d/capsule.png'),
  trophy: require('../assets/3d/trophy.png'),
  target: require('../assets/3d/target.png'),
  memories: require('../assets/3d/memories.png'),
  mood_great: require('../assets/3d/mood_great.png'),
  mood_happy: require('../assets/3d/mood_happy.png'),
  mood_neutral: require('../assets/3d/mood_neutral.png'),
  mood_tired: require('../assets/3d/mood_tired.png'),
  mood_difficult: require('../assets/3d/mood_difficult.png'),
  tet_envelope: require('../assets/3d/tet_envelope.png'),
  christmas_tree: require('../assets/3d/christmas_tree.png'),
  halloween_pumpkin: require('../assets/3d/halloween_pumpkin.png'),
  summer_sun: require('../assets/3d/summer_sun.png'),
  midautumn_moon: require('../assets/3d/midautumn_moon.png'),
};

interface Illustration3DProps {
  name: Illustration3DName;
  size?: number;
  style?: StyleProp<ImageStyle>;
}

export const Illustration3D: React.FC<Illustration3DProps> = ({
  name,
  size = 64,
  style,
}) => (
  <Image
    source={ASSET_MAP[name]}
    style={[{ width: size, height: size }, style]}
    resizeMode="contain"
  />
);
