import React, { useEffect, useState } from 'react';
import {
  LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  BottomTabBarProps,
  createBottomTabNavigator,
} from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { BarChart3, Compass, LayoutGrid, Settings } from 'lucide-react-native';
import { MainTabParamList } from './types';
import { LifeDashboardScreen } from '../screens/LifeDashboardScreen';
import { JourneyScreen } from '../screens/JourneyScreen';
import { InsightsScreen } from '../screens/InsightsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { useAppTheme } from '../hooks/useAppTheme';
import { fontFamilies } from '../theme/typography';

const Tab = createBottomTabNavigator<MainTabParamList>();

const PILL_INSET = 6;
const BAR_HEIGHT = 64;
const BAR_RADIUS = 32;

const LiquidGlassTabBar: React.FC<BottomTabBarProps> = ({
  state,
  descriptors,
  navigation,
}) => {
  const { colors, isDark, activeSeasonalTheme } = useAppTheme();
  const isSpring = activeSeasonalTheme?.id === 'spring';
  const isWinter = activeSeasonalTheme?.id === 'winter';
  const isSeasonGlass = isSpring || isWinter;
  const springGlassBase = isDark ? '#141B32' : '#183B35';
  const winterGlassBase = isDark ? '#101C35' : '#285775';
  const seasonGlassBase = isSpring ? springGlassBase : winterGlassBase;
  const seasonAccent = isSpring ? '#E8A1BC' : '#B5DDF5';
  const seasonBorder = isSpring
    ? 'rgba(232, 161, 188, 0.4)'
    : 'rgba(181, 221, 245, 0.42)';
  const insets = useSafeAreaInsets();
  const [barWidth, setBarWidth] = useState(0);

  const tabCount = state.routes.length;
  const innerWidth = Math.max(0, barWidth - PILL_INSET * 2);
  const slotWidth = tabCount > 0 ? innerWidth / tabCount : 0;

  const indicatorX = useSharedValue(0);

  useEffect(() => {
    if (slotWidth > 0) {
      indicatorX.value = withSpring(state.index * slotWidth, {
        damping: 20,
        stiffness: 230,
        mass: 0.72,
      });
    }
  }, [indicatorX, slotWidth, state.index]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
  }));

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - barWidth) > 1) {
      setBarWidth(w);
      indicatorX.value = (state.index * Math.max(0, w - PILL_INSET * 2)) / tabCount;
    }
  };

  const renderIcon = (routeName: string, color: string, focused: boolean) => {
    const strokeWidth = focused ? 2.15 : 1.7;
    switch (routeName) {
      case 'LifeTab':
        return <LayoutGrid size={20} color={color} strokeWidth={strokeWidth} />;
      case 'JourneyTab':
        return <Compass size={20} color={color} strokeWidth={strokeWidth} />;
      case 'InsightsTab':
        return <BarChart3 size={20} color={color} strokeWidth={strokeWidth} />;
      case 'SettingsTab':
      default:
        return <Settings size={20} color={color} strokeWidth={strokeWidth} />;
    }
  };

  const bottomOffset = Math.max(insets.bottom + 8, 14);

  return (
    <View
      pointerEvents="box-none"
      style={[styles.dockHost, { bottom: bottomOffset }]}
    >
      <View
        onLayout={handleLayout}
        style={[
          styles.glassShell,
          {
            borderColor: isDark
              ? isSeasonGlass
                ? seasonBorder
                : 'rgba(255, 255, 255, 0.22)'
              : isSeasonGlass
                ? seasonBorder
                : 'rgba(255, 255, 255, 0.72)',
            shadowColor: colors.shadowTint,
          },
        ]}
      >
        {/* Translucent Liquid Glass Optical Layer (multi-stop specular sheen + rim refraction) */}
        <View pointerEvents="none" style={styles.glassBackdrop}>
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="lgBase" x1="0%" y1="0%" x2="0%" y2="100%">
                <Stop
                  offset="0%"
                  stopColor={isSeasonGlass ? seasonGlassBase : isDark ? colors.surfaceElevated : '#FFFFFF'}
                  stopOpacity={isSeasonGlass ? (isDark ? '0.82' : '0.78') : isDark ? '0.62' : '0.72'}
                />
                <Stop
                  offset="48%"
                  stopColor={isSeasonGlass ? seasonGlassBase : isDark ? colors.background : colors.surface}
                  stopOpacity={isSeasonGlass ? '0.84' : isDark ? '0.48' : '0.52'}
                />
                <Stop
                  offset="100%"
                  stopColor={isSeasonGlass ? seasonGlassBase : colors.background}
                  stopOpacity={isSeasonGlass ? '0.9' : isDark ? '0.64' : '0.66'}
                />
              </LinearGradient>
              <LinearGradient id="lgSpecular" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop
                  offset="0%"
                  stopColor="#FFFFFF"
                  stopOpacity={isSeasonGlass ? (isDark ? '0.12' : '0.1') : isDark ? '0.24' : '0.65'}
                />
                <Stop
                  offset="38%"
                  stopColor="#FFFFFF"
                  stopOpacity={isSeasonGlass ? '0.06' : isDark ? '0.04' : '0.16'}
                />
                <Stop
                  offset="75%"
                  stopColor={colors.gold}
                  stopOpacity={isSeasonGlass ? '0.14' : isDark ? '0.06' : '0.08'}
                />
                <Stop
                  offset="100%"
                  stopColor="#FFFFFF"
                  stopOpacity={isSeasonGlass ? '0.08' : isDark ? '0.14' : '0.42'}
                />
              </LinearGradient>
              <LinearGradient id="lgTopRim" x1="0%" y1="0%" x2="100%" y2="0%">
                <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
                <Stop
                  offset="25%"
                  stopColor="#FFFFFF"
                  stopOpacity={isSeasonGlass ? '0.34' : isDark ? '0.42' : '0.92'}
                />
                <Stop
                  offset="75%"
                  stopColor="#FFFFFF"
                  stopOpacity={isSeasonGlass ? '0.28' : isDark ? '0.32' : '0.84'}
                />
                <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill="url(#lgBase)" />
            <Rect x="0" y="0" width="100%" height="100%" fill="url(#lgSpecular)" />
            <Rect x="16" y="0.5" width="90%" height="1.25" fill="url(#lgTopRim)" />
          </Svg>
        </View>

        {/* Spring-sliding Liquid Glass Lens behind active tab */}
        {slotWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.activeLens,
              {
                width: slotWidth,
                backgroundColor: isSeasonGlass
                  ? isSpring
                    ? 'rgba(232, 161, 188, 0.22)'
                    : 'rgba(181, 221, 245, 0.22)'
                  : isDark
                    ? 'rgba(255, 255, 255, 0.13)'
                    : 'rgba(255, 255, 255, 0.68)',
                borderColor: isSeasonGlass
                  ? seasonBorder
                  : isDark
                    ? `${colors.gold}52`
                    : 'rgba(255, 255, 255, 0.92)',
              },
              indicatorStyle,
            ]}
          />
        ) : null}

        {/* Interactive Tab Buttons */}
        <View style={styles.tabRow}>
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const label =
              typeof options.title === 'string' ? options.title : route.name;
            const focused = state.index === index;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            const onLongPress = () => {
              navigation.emit({
                type: 'tabLongPress',
                target: route.key,
              });
            };

            const tint = focused
              ? isSeasonGlass
                ? seasonAccent
                : colors.gold
              : isDark
                ? 'rgba(243, 235, 224, 0.72)'
                : isSeasonGlass
                  ? 'rgba(241, 246, 250, 0.82)'
                  : 'rgba(20, 31, 27, 0.68)';

            return (
              <Pressable
                key={route.key}
                accessibilityRole="button"
                accessibilityState={focused ? { selected: true } : {}}
                accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
                onPress={onPress}
                onLongPress={onLongPress}
                style={({ pressed }) => [
                  styles.tabButton,
                  pressed && styles.tabButtonPressed,
                ]}
              >
                <View style={focused ? styles.iconFocused : undefined}>
                  {renderIcon(route.name, tint, focused)}
                </View>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.tabLabel,
                    {
                      color: tint,
                      fontFamily: focused
                        ? fontFamilies.sansSemiBold
                        : fontFamilies.sansMedium,
                    },
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
};

export const MainTabNavigator: React.FC = () => {
  const { t } = useTranslation();

  return (
    <Tab.Navigator
      tabBar={props => <LiquidGlassTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen
        name="LifeTab"
        component={LifeDashboardScreen}
        options={{ title: t('tabs.life') }}
      />
      <Tab.Screen
        name="JourneyTab"
        component={JourneyScreen}
        options={{ title: t('tabs.journey') }}
      />
      <Tab.Screen
        name="InsightsTab"
        component={InsightsScreen}
        options={{ title: t('tabs.insights') }}
      />
      <Tab.Screen
        name="SettingsTab"
        component={SettingsScreen}
        options={{ title: t('tabs.settings') }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  dockHost: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 30,
  },
  glassShell: {
    height: BAR_HEIGHT,
    borderRadius: BAR_RADIUS,
    borderWidth: 1,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.22,
        shadowRadius: 20,
      },
      android: {
        elevation: 0,
      },
    }),
  },
  glassBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  activeLens: {
    position: 'absolute',
    top: PILL_INSET,
    bottom: PILL_INSET,
    left: PILL_INSET,
    borderRadius: BAR_RADIUS - PILL_INSET,
    borderWidth: 1,
  },
  tabRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: PILL_INSET,
  },
  tabButton: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabButtonPressed: {
    opacity: 0.78,
    transform: [{ scale: 0.96 }],
  },
  iconFocused: {
    transform: [{ translateY: -1 }],
  },
  tabLabel: {
    fontSize: 10.5,
    letterSpacing: 0.1,
  },
});
