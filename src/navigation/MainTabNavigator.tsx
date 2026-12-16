import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { BarChart3, Compass, Grid3x3, Settings } from 'lucide-react-native';
import { MainTabParamList } from './types';
import { LifeDashboardScreen } from '../screens/LifeDashboardScreen';
import { JourneyScreen } from '../screens/JourneyScreen';
import { InsightsScreen } from '../screens/InsightsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { useAppTheme } from '../hooks/useAppTheme';
import { hairline } from '../theme/tokens';

const Tab = createBottomTabNavigator<MainTabParamList>();

type TabIconProps = { color: string; size: number };

const renderLifeIcon = ({ color, size }: TabIconProps) => (
  <Grid3x3 size={size - 2} color={color} strokeWidth={1.75} />
);
const renderJourneyIcon = ({ color, size }: TabIconProps) => (
  <Compass size={size - 2} color={color} strokeWidth={1.75} />
);
const renderInsightsIcon = ({ color, size }: TabIconProps) => (
  <BarChart3 size={size - 2} color={color} strokeWidth={1.75} />
);
const renderSettingsIcon = ({ color, size }: TabIconProps) => (
  <Settings size={size - 2} color={color} strokeWidth={1.75} />
);

export const MainTabNavigator: React.FC = () => {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textTertiary,
        tabBarStyle: {
          backgroundColor: colors.tabBarBackground,
          borderTopColor: colors.border,
          borderTopWidth: hairline,
          height: 58 + Math.max(insets.bottom, 6),
          paddingTop: 6,
          paddingBottom: Math.max(insets.bottom, 8),
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
        },
      }}
    >
      <Tab.Screen
        name="LifeTab"
        component={LifeDashboardScreen}
        options={{
          title: t('tabs.life'),
          tabBarIcon: renderLifeIcon,
        }}
      />
      <Tab.Screen
        name="JourneyTab"
        component={JourneyScreen}
        options={{
          title: t('tabs.journey'),
          tabBarIcon: renderJourneyIcon,
        }}
      />
      <Tab.Screen
        name="InsightsTab"
        component={InsightsScreen}
        options={{
          title: t('tabs.insights'),
          tabBarIcon: renderInsightsIcon,
        }}
      />
      <Tab.Screen
        name="SettingsTab"
        component={SettingsScreen}
        options={{
          title: t('tabs.settings'),
          tabBarIcon: renderSettingsIcon,
        }}
      />
    </Tab.Navigator>
  );
};
