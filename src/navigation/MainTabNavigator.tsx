import React from 'react';
import { StyleSheet, View } from 'react-native';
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
import { getElevation, radius } from '../theme/tokens';

const Tab = createBottomTabNavigator<MainTabParamList>();

type TabIconProps = { color: string; size: number; focused: boolean };

const TabIconPill: React.FC<{
  focused: boolean;
  accentSoft: string;
  children: React.ReactNode;
}> = ({ focused, accentSoft, children }) => (
  <View
    style={[
      styles.iconPill,
      focused ? { backgroundColor: accentSoft } : null,
    ]}
  >
    {children}
  </View>
);

export const MainTabNavigator: React.FC = () => {
  const { t } = useTranslation();
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();

  const barShadow = getElevation('floating', isDark);

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textTertiary,
        tabBarStyle: {
          backgroundColor: colors.tabBarBackground,
          borderTopWidth: isDark ? 1 : 0,
          borderTopColor: colors.border,
          height: 64 + Math.max(insets.bottom, 6),
          paddingTop: 8,
          paddingBottom: Math.max(insets.bottom, 10),
          ...barShadow,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 2,
        },
      }}
    >
      <Tab.Screen
        name="LifeTab"
        component={LifeDashboardScreen}
        options={{
          title: t('tabs.life'),
          tabBarIcon: ({ color, size, focused }: TabIconProps) => (
            <TabIconPill focused={focused} accentSoft={colors.accentSoft}>
              <Grid3x3
                size={size - 3}
                color={color}
                strokeWidth={focused ? 2.2 : 1.75}
              />
            </TabIconPill>
          ),
        }}
      />
      <Tab.Screen
        name="JourneyTab"
        component={JourneyScreen}
        options={{
          title: t('tabs.journey'),
          tabBarIcon: ({ color, size, focused }: TabIconProps) => (
            <TabIconPill focused={focused} accentSoft={colors.accentSoft}>
              <Compass
                size={size - 3}
                color={color}
                strokeWidth={focused ? 2.2 : 1.75}
              />
            </TabIconPill>
          ),
        }}
      />
      <Tab.Screen
        name="InsightsTab"
        component={InsightsScreen}
        options={{
          title: t('tabs.insights'),
          tabBarIcon: ({ color, size, focused }: TabIconProps) => (
            <TabIconPill focused={focused} accentSoft={colors.accentSoft}>
              <BarChart3
                size={size - 3}
                color={color}
                strokeWidth={focused ? 2.2 : 1.75}
              />
            </TabIconPill>
          ),
        }}
      />
      <Tab.Screen
        name="SettingsTab"
        component={SettingsScreen}
        options={{
          title: t('tabs.settings'),
          tabBarIcon: ({ color, size, focused }: TabIconProps) => (
            <TabIconPill focused={focused} accentSoft={colors.accentSoft}>
              <Settings
                size={size - 3}
                color={color}
                strokeWidth={focused ? 2.2 : 1.75}
              />
            </TabIconPill>
          ),
        }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  iconPill: {
    width: 48,
    height: 30,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
