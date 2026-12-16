import React from 'react';
import { View } from 'react-native';
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
  Theme,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from './types';
import { MainTabNavigator } from './MainTabNavigator';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { GridDetailScreen } from '../screens/GridDetailScreen';
import { MilestoneEditorScreen } from '../screens/MilestoneEditorScreen';
import { WeeklyJournalScreen } from '../screens/WeeklyJournalScreen';
import { ShareStudioScreen } from '../screens/ShareStudioScreen';
import { LegalDocumentScreen } from '../screens/LegalDocumentScreen';
import { LifeWrappedScreen } from '../screens/LifeWrappedScreen';
import { YearPlannerScreen } from '../screens/YearPlannerScreen';
import { TimeCapsuleScreen } from '../screens/TimeCapsuleScreen';
import { YearInPixelsScreen } from '../screens/YearInPixelsScreen';
import { BucketListScreen } from '../screens/BucketListScreen';
import { NotificationSettingsScreen } from '../screens/NotificationSettingsScreen';
import { SeasonalThemeSettingsScreen } from '../screens/SeasonalThemeSettingsScreen';
import { DailyReflectionScreen } from '../screens/DailyReflectionScreen';
import { PeriodReflectionScreen } from '../screens/PeriodReflectionScreen';
import { useAppTheme } from '../hooks/useAppTheme';
import { useUIStore } from '../services/uiStore';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const RootNavigator: React.FC = () => {
  const { colors, isDark } = useAppTheme();
  const hasHydrated = useUIStore(state => state.hasHydrated);
  const onboardingCompleted = useUIStore(
    state => state.profile.onboardingCompleted,
  );

  if (!hasHydrated) {
    return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  }

  const navTheme: Theme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    dark: isDark,
    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
      primary: colors.accent,
      background: colors.background,
      card: colors.surface,
      text: colors.textPrimary,
      border: colors.border,
      notification: colors.currentCell,
    },
  };

  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator
        initialRouteName={onboardingCompleted ? 'MainTabs' : 'Onboarding'}
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen
          name="Onboarding"
          component={OnboardingScreen}
          options={{ animation: 'fade' }}
        />
        <Stack.Screen name="MainTabs" component={MainTabNavigator} />
        <Stack.Screen name="GridDetail" component={GridDetailScreen} />
        <Stack.Screen
          name="MilestoneEditor"
          component={MilestoneEditorScreen}
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="WeeklyJournal"
          component={WeeklyJournalScreen}
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="ShareStudio"
          component={ShareStudioScreen}
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen name="LegalDocument" component={LegalDocumentScreen} />
        <Stack.Screen
          name="LifeWrapped"
          component={LifeWrappedScreen}
          options={{ presentation: 'fullScreenModal', animation: 'fade' }}
        />
        <Stack.Screen name="YearPlanner" component={YearPlannerScreen} />
        <Stack.Screen name="TimeCapsule" component={TimeCapsuleScreen} />
        <Stack.Screen name="YearInPixels" component={YearInPixelsScreen} />
        <Stack.Screen name="BucketList" component={BucketListScreen} />
        <Stack.Screen
          name="NotificationSettings"
          component={NotificationSettingsScreen}
        />
        <Stack.Screen
          name="SeasonalThemeSettings"
          component={SeasonalThemeSettingsScreen}
        />
        <Stack.Screen
          name="DailyReflection"
          component={DailyReflectionScreen}
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="PeriodReflection"
          component={PeriodReflectionScreen}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};
