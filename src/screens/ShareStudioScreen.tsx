import React, { useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Share2 } from 'lucide-react-native';
import { captureRef } from 'react-native-view-shot';
import Share from 'react-native-share';
import { RootStackParamList } from '../navigation/types';
import { ScreenContainer } from '../components/ScreenContainer';
import { SegmentedControl } from '../components/SegmentedControl';
import { TextField } from '../components/TextField';
import { Button } from '../components/Button';
import { Divider } from '../components/Divider';
import { AppSwitch } from '../components/AppSwitch';
import { ShareCardPreview } from '../features/share/ShareCardPreview';
import { useAppTheme } from '../hooks/useAppTheme';
import { useResponsive } from '../hooks/useResponsive';
import { useLifeSummary } from '../hooks/useLifeSummary';
import { useUIStore } from '../services/uiStore';
import {
  ShareAspectRatio,
  ShareCardTone,
  ShareCellShape,
  ShareStudioConfig,
  ShareTemplateId,
  ShareTextAlign,
} from '../types/domain';
import {
  hairline,
  milestoneSwatches,
  radius,
  spacing,
  touchTarget,
} from '../theme/tokens';
import { typography } from '../theme/typography';

type Props = NativeStackScreenProps<RootStackParamList, 'ShareStudio'>;

const TEMPLATES: ShareTemplateId[] = [
  'life-in-weeks',
  'year-in-pixels',
  'year-progress',
  'life-chapters',
  'birthday-summary',
  'personal-milestones',
];

const CARD_TONES: Array<{ value: ShareCardTone; swatch: string }> = [
  { value: 'light', swatch: '#FFFFFF' },
  { value: 'paper', swatch: '#DBEAFE' },
  { value: 'sunset', swatch: '#FFEDD5' },
  { value: 'mint', swatch: '#D1FAE5' },
  { value: 'dark', swatch: '#0F172A' },
];

export const ShareStudioScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const { colors, activeSeasonalTheme } = useAppTheme();
  const { contentMaxWidth, horizontalPadding } = useResponsive();
  const summary = useLifeSummary();

  const profile = useUIStore(state => state.profile);
  const chapters = useUIStore(state => state.chapters);
  const milestones = useUIStore(state => state.milestones);
  const dayPixels = useUIStore(state => state.dayPixels);
  const pixelsYear = route.params?.pixelsYear ?? new Date().getFullYear();

  const [config, setConfig] = useState<ShareStudioConfig>({
    template:
      route.params?.initialTemplate ??
      activeSeasonalTheme?.shareTemplate ??
      'life-in-weeks',
    aspectRatio: route.params?.presetRatio ?? '4:5',
    cardTheme: activeSeasonalTheme?.shareTone ?? 'light',
    accentColor:
      activeSeasonalTheme?.lightTokens.accent ?? milestoneSwatches[0],
    cellShape: 'rounded',
    textAlign: 'left',
    customTitle: route.params?.presetTitle ?? '',
    customQuote: route.params?.presetQuote ?? '',
    showPersonalInfo: true,
    showDate: true,
    showPercentage: true,
    showBranding: true,
  });
  const [exportFeedback, setExportFeedback] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const cardRef = useRef<React.ComponentRef<typeof View>>(null);

  const previewWidth = contentMaxWidth - horizontalPadding * 2;

  const handleExportAndShare = async () => {
    if (!cardRef.current || isExporting) {
      return;
    }
    setIsExporting(true);
    setExportFeedback(false);
    try {
      const capturedPath = await captureRef(cardRef, {
        format: 'png',
        quality: 1,
        result: 'tmpfile',
      });
      const fileUri = capturedPath.startsWith('file://')
        ? capturedPath
        : `file://${capturedPath}`;

      const result = await Share.open({
        title: t('shareStudio.shareDialogTitle'),
        url: fileUri,
        type: 'image/png',
        failOnCancel: false,
      });

      if (!result?.dismissedAction) {
        setExportFeedback(true);
      }
    } catch {
      Alert.alert(t('common.error'), t('shareStudio.shareError'));
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <ScreenContainer
      scroll
      keyboardAvoiding
      edges={['top', 'bottom', 'left', 'right']}
      footer={
        <View
          style={[
            styles.footer,
            { backgroundColor: colors.background, borderTopColor: colors.border },
          ]}
        >
          {exportFeedback ? (
            <Text
              style={[
                typography.caption,
                styles.exportNotice,
                { color: colors.accent },
              ]}
            >
              {t('shareStudio.shareSuccess')}
            </Text>
          ) : null}
          <Button
            label={
              isExporting
                ? t('shareStudio.exportingButton')
                : t('shareStudio.exportButton')
            }
            loading={isExporting}
            onPress={handleExportAndShare}
            leftIcon={
              <Share2 size={16} color={colors.accentText} strokeWidth={2} />
            }
          />
        </View>
      }
    >
      {/* Top Bar */}
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
        >
          <ArrowLeft size={20} color={colors.textPrimary} strokeWidth={1.75} />
        </Pressable>
        <Text style={[typography.titleMedium, { color: colors.textPrimary }]}>
          {t('shareStudio.title')}
        </Text>
        <View style={styles.backBtn} />
      </View>

      {/* Template Selector */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.templateRow}
      >
        {TEMPLATES.map(tpl => {
          const active = config.template === tpl;
          return (
            <Pressable
              key={tpl}
              onPress={() => {
                setConfig(prev => ({ ...prev, template: tpl }));
                setExportFeedback(false);
              }}
              style={[
                styles.templateChip,
                {
                  backgroundColor: active ? colors.accentSoft : colors.surface,
                  borderColor: active ? colors.accent : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  typography.caption,
                  {
                    color: active ? colors.accent : colors.textSecondary,
                    fontWeight: active ? '600' : '400',
                  },
                ]}
              >
                {t(`shareStudio.templates.${tpl}`)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Live Preview Canvas */}
      <View
        style={[
          styles.previewStage,
          { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
        ]}
      >
        <View ref={cardRef} collapsable={false}>
          <ShareCardPreview
            config={config}
            profile={profile}
            summary={summary}
            chapters={chapters}
            milestones={milestones}
            dayPixels={dayPixels}
            pixelsYear={pixelsYear}
            previewWidth={previewWidth - spacing.xl}
          />
        </View>
      </View>

      {/* Customization Controls */}
      <View style={styles.controls}>
        <Text style={[typography.label, { color: colors.textSecondary }]}>
          {t('shareStudio.aspectRatio')}
        </Text>
        <SegmentedControl
          options={[
            { value: '9:16' as ShareAspectRatio, label: '9:16' },
            { value: '1:1' as ShareAspectRatio, label: '1:1' },
            { value: '4:5' as ShareAspectRatio, label: '4:5' },
          ]}
          value={config.aspectRatio}
          onChange={aspectRatio => setConfig(prev => ({ ...prev, aspectRatio }))}
        />

        <Text style={[typography.label, { color: colors.textSecondary }]}>
          {t('shareStudio.cardTheme')}
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.toneRow}
        >
          {CARD_TONES.map(tone => {
            const active = config.cardTheme === tone.value;
            return (
              <Pressable
                key={tone.value}
                onPress={() =>
                  setConfig(prev => ({ ...prev, cardTheme: tone.value }))
                }
                style={[
                  styles.toneChip,
                  {
                    backgroundColor: active ? colors.accentSoft : colors.surface,
                    borderColor: active ? colors.accent : colors.border,
                  },
                ]}
              >
                <View
                  style={[
                    styles.toneSwatch,
                    {
                      backgroundColor: tone.swatch,
                      borderColor: colors.borderStrong,
                    },
                  ]}
                />
                <Text
                  style={[
                    typography.caption,
                    {
                      color: active ? colors.accent : colors.textSecondary,
                      fontWeight: active ? '600' : '400',
                    },
                  ]}
                >
                  {t(`shareStudio.tones.${tone.value}`)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={[typography.label, { color: colors.textSecondary }]}>
          {t('shareStudio.accentColor')}
        </Text>
        <View style={styles.swatchRow}>
          {milestoneSwatches.map(hex => {
            const active = config.accentColor === hex;
            return (
              <Pressable
                key={hex}
                onPress={() =>
                  setConfig(prev => ({ ...prev, accentColor: hex }))
                }
                style={[
                  styles.swatchOuter,
                  { borderColor: active ? colors.textPrimary : 'transparent' },
                ]}
              >
                <View style={[styles.swatchInner, { backgroundColor: hex }]} />
              </Pressable>
            );
          })}
        </View>

        <Text style={[typography.label, { color: colors.textSecondary }]}>
          {t('shareStudio.cellShape')}
        </Text>
        <SegmentedControl
          options={[
            {
              value: 'rounded' as ShareCellShape,
              label: t('shareStudio.shapeRounded'),
            },
            {
              value: 'circle' as ShareCellShape,
              label: t('shareStudio.shapeCircle'),
            },
            {
              value: 'square' as ShareCellShape,
              label: t('shareStudio.shapeSquare'),
            },
          ]}
          value={config.cellShape}
          onChange={cellShape => setConfig(prev => ({ ...prev, cellShape }))}
        />

        <Text style={[typography.label, { color: colors.textSecondary }]}>
          {t('shareStudio.textAlign')}
        </Text>
        <SegmentedControl
          options={[
            {
              value: 'left' as ShareTextAlign,
              label: t('shareStudio.alignLeft'),
            },
            {
              value: 'center' as ShareTextAlign,
              label: t('shareStudio.alignCenter'),
            },
          ]}
          value={config.textAlign}
          onChange={textAlign => setConfig(prev => ({ ...prev, textAlign }))}
        />

        <TextField
          label={t('shareStudio.customTitleLabel')}
          value={config.customTitle}
          onChangeText={customTitle =>
            setConfig(prev => ({ ...prev, customTitle }))
          }
          placeholder={t('shareStudio.customTitlePlaceholder')}
        />

        <TextField
          label={t('shareStudio.customQuoteLabel')}
          value={config.customQuote}
          onChangeText={customQuote =>
            setConfig(prev => ({ ...prev, customQuote }))
          }
          placeholder={t('shareStudio.customQuotePlaceholder')}
        />

        <View
          style={[
            styles.toggleGroup,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.toggleRow}>
            <Text style={[typography.bodySmall, { color: colors.textPrimary }]}>
              {t('shareStudio.showPersonalInfo')}
            </Text>
            <AppSwitch
              value={config.showPersonalInfo}
              onValueChange={showPersonalInfo =>
                setConfig(prev => ({ ...prev, showPersonalInfo }))
              }
            />
          </View>
          <Divider />
          <View style={styles.toggleRow}>
            <Text style={[typography.bodySmall, { color: colors.textPrimary }]}>
              {t('shareStudio.showDate')}
            </Text>
            <AppSwitch
              value={config.showDate}
              onValueChange={showDate =>
                setConfig(prev => ({ ...prev, showDate }))
              }
            />
          </View>
          <Divider />
          <View style={styles.toggleRow}>
            <Text style={[typography.bodySmall, { color: colors.textPrimary }]}>
              {t('shareStudio.showPercentage')}
            </Text>
            <AppSwitch
              value={config.showPercentage}
              onValueChange={showPercentage =>
                setConfig(prev => ({ ...prev, showPercentage }))
              }
            />
          </View>
          <Divider />
          <View style={styles.toggleRow}>
            <Text style={[typography.bodySmall, { color: colors.textPrimary }]}>
              {t('shareStudio.showBranding')}
            </Text>
            <AppSwitch
              value={config.showBranding}
              onValueChange={showBranding =>
                setConfig(prev => ({ ...prev, showBranding }))
              }
            />
          </View>
        </View>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  backBtn: {
    width: touchTarget.min,
    height: touchTarget.min,
    justifyContent: 'center',
  },
  templateRow: {
    gap: spacing.xs,
    paddingBottom: spacing.md,
  },
  templateChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: hairline,
  },
  previewStage: {
    borderWidth: hairline,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
  },
  controls: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  toneRow: {
    gap: spacing.xs,
  },
  toneChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: hairline,
  },
  toneSwatch: {
    width: 14,
    height: 14,
    borderRadius: radius.pill,
    borderWidth: hairline,
  },
  swatchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  swatchOuter: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchInner: {
    width: 24,
    height: 24,
    borderRadius: radius.pill,
  },
  toggleGroup: {
    borderWidth: hairline,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  footer: {
    borderTopWidth: hairline,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.xs,
  },
  exportNotice: {
    textAlign: 'center',
  },
});
