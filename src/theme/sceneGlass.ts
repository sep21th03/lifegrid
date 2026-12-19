import { ViewStyle } from 'react-native';

export const getSceneGlassSurfaceStyle = (accent: string): ViewStyle => ({
  backgroundColor: 'rgba(18, 35, 32, 0.46)',
  borderColor: `${accent}88`,
  borderTopColor: 'rgba(245, 250, 247, 0.56)',
  shadowColor: '#071A18',
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.18,
  shadowRadius: 12,
  elevation: 3,
});