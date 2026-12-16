import { NavigatorScreenParams } from '@react-navigation/native';
import {
  GridCellSelection,
  PixelMoodId,
  ReflectionType,
  ShareTemplateId,
  WrappedMode,
} from '../types/domain';

export type MainTabParamList = {
  LifeTab: undefined;
  JourneyTab: undefined;
  InsightsTab: undefined;
  SettingsTab: undefined;
};

export type RootStackParamList = {
  Onboarding: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  GridDetail: {
    cell: GridCellSelection;
  };
  MilestoneEditor: {
    milestoneId?: string;
    presetDate?: string;
  };
  WeeklyJournal: {
    weekStartDate?: string;
  };
  ShareStudio: {
    initialTemplate?: ShareTemplateId;
    presetTitle?: string;
    presetQuote?: string;
    presetRatio?: '9:16' | '1:1' | '4:5';
    pixelsYear?: number;
  };
  LegalDocument: {
    docType: 'privacy' | 'terms';
  };
  LifeWrapped: {
    mode?: WrappedMode;
  };
  YearPlanner: {
    initialPeriod?: 'year' | 'month' | 'week';
  };
  TimeCapsule: undefined;
  YearInPixels: undefined;
  BucketList: undefined;
  NotificationSettings: undefined;
  SeasonalThemeSettings: undefined;
  DailyReflection: {
    dateISO?: string;
    presetMood?: PixelMoodId;
  };
  PeriodReflection: {
    type: Exclude<ReflectionType, 'daily'>;
    periodKey?: string;
  };
};
