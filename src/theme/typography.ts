import { Platform, TextStyle } from 'react-native';

export const fontFamilies = {
  sansExtraLight: Platform.select({
    android: 'BeVietnamPro-ExtraLight',
    ios: 'System',
    default: 'System',
  }),
  sansLight: Platform.select({
    android: 'BeVietnamPro-Light',
    ios: 'System',
    default: 'System',
  }),
  sansRegular: Platform.select({
    android: 'BeVietnamPro-Regular',
    ios: 'System',
    default: 'System',
  }),
  sansMedium: Platform.select({
    android: 'BeVietnamPro-Medium',
    ios: 'System',
    default: 'System',
  }),
  sansSemiBold: Platform.select({
    android: 'BeVietnamPro-SemiBold',
    ios: 'System',
    default: 'System',
  }),
  sansBold: Platform.select({
    android: 'BeVietnamPro-Bold',
    ios: 'System',
    default: 'System',
  }),
};

export const typography = {
  editorialHero: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 21,
    lineHeight: 28,
    letterSpacing: -0.3,
  } satisfies TextStyle,

  editorialAge: {
    fontFamily: fontFamilies.sansExtraLight,
    fontSize: 94,
    lineHeight: 88,
    letterSpacing: -4.2,
    fontVariant: ['tabular-nums'],
  } satisfies TextStyle,

  editorialStat: {
    fontFamily: fontFamilies.sansLight,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  } satisfies TextStyle,

  editorialSection: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 19,
    lineHeight: 25,
    letterSpacing: -0.25,
  } satisfies TextStyle,

  editorialWish: {
    fontFamily: fontFamilies.sansRegular,
    fontSize: 13.5,
    lineHeight: 20,
  } satisfies TextStyle,

  displayHero: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.5,
  } satisfies TextStyle,

  displayNumber: {
    fontFamily: fontFamilies.sansLight,
    fontSize: 36,
    lineHeight: 42,
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'],
  } satisfies TextStyle,

  statNumber: {
    fontFamily: fontFamilies.sansLight,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  } satisfies TextStyle,

  titleLarge: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.3,
  } satisfies TextStyle,

  titleMedium: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 17,
    lineHeight: 23,
    letterSpacing: -0.2,
  } satisfies TextStyle,

  titleSmall: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 14.5,
    lineHeight: 20,
    letterSpacing: -0.1,
  } satisfies TextStyle,

  body: {
    fontFamily: fontFamilies.sansRegular,
    fontSize: 14.5,
    lineHeight: 21,
  } satisfies TextStyle,

  bodySmall: {
    fontFamily: fontFamilies.sansRegular,
    fontSize: 13,
    lineHeight: 19,
  } satisfies TextStyle,

  label: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 0.85,
    textTransform: 'uppercase',
  } satisfies TextStyle,

  caption: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 12,
    lineHeight: 17,
  } satisfies TextStyle,

  monoNumber: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 14,
    lineHeight: 18,
    fontVariant: ['tabular-nums'],
  } satisfies TextStyle,
} as const;
