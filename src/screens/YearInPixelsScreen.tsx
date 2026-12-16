import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Share2, Trash2 } from 'lucide-react-native';
import { RootStackParamList } from '../navigation/types';
import { ScreenContainer } from '../components/ScreenContainer';
import { Button } from '../components/Button';
import { ProgressBar } from '../components/ProgressBar';
import { SectionHeader } from '../components/SectionHeader';
import { ModalSheet } from '../components/ModalSheet';
import { TextField } from '../components/TextField';
import { useAppTheme } from '../hooks/useAppTheme';
import { useResponsive } from '../hooks/useResponsive';
import { useUIStore } from '../services/uiStore';
import { PixelMoodId } from '../types/domain';
import {
  hairline,
  pixelMoodColors,
  radius,
  spacing,
  touchTarget,
} from '../theme/tokens';
import { typography } from '../theme/typography';
import { formatReadableDate, toISODate } from '../utils/dateUtils';

type Props = NativeStackScreenProps<RootStackParamList, 'YearInPixels'>;

const MOODS: PixelMoodId[] = [
  'great',
  'happy',
  'neutral',
  'tired',
  'difficult',
];

function getDaysInMonth(year: number, monthIndex0: number): number {
  return new Date(year, monthIndex0 + 1, 0).getDate();
}

export const YearInPixelsScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const { contentMaxWidth, horizontalPadding } = useResponsive();

  const dayPixels = useUIStore(state => state.dayPixels);
  const saveDayPixel = useUIStore(state => state.saveDayPixel);
  const deleteDayPixel = useUIStore(state => state.deleteDayPixel);

  const [year, setYear] = useState(new Date().getFullYear());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedMood, setSelectedMood] = useState<PixelMoodId>('happy');
  const [note, setNote] = useState('');

  const todayISO = toISODate(new Date());

  const rawMonths = t('shareStudio.monthsShort', { returnObjects: true });
  const monthLabels = Array.isArray(rawMonths)
    ? (rawMonths as string[])
    : ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'];

  // Compute exact uniform square pixel size so all 12 columns stay crisp & aligned
  const gridInnerWidth =
    contentMaxWidth - horizontalPadding * 2 - spacing.sm * 2;
  const dayAxisWidth = 22;
  const cellGap = 3;
  const pixelSize = Math.max(
    14,
    Math.min(22, Math.floor((gridInnerWidth - dayAxisWidth - cellGap * 12) / 12)),
  );

  const openEditor = (iso: string) => {
    const existing = dayPixels[iso];
    setSelectedDate(iso);
    setSelectedMood(existing?.mood ?? 'happy');
    setNote(existing?.note ?? '');
  };

  const handleSave = () => {
    if (!selectedDate) {
      return;
    }
    saveDayPixel(selectedDate, selectedMood, note.trim());
    setSelectedDate(null);
  };

  const yearStats = useMemo(() => {
    const prefix = `${year}-`;
    const entries = Object.values(dayPixels).filter(p =>
      p.date.startsWith(prefix),
    );
    const counts = new Map<PixelMoodId, number>();
    for (const e of entries) {
      counts.set(e.mood, (counts.get(e.mood) ?? 0) + 1);
    }
    const maxCount = Math.max(1, ...Array.from(counts.values()));
    return {
      total: entries.length,
      breakdown: MOODS.map(m => ({
        mood: m,
        count: counts.get(m) ?? 0,
        ratio: (counts.get(m) ?? 0) / maxCount,
      })),
    };
  }, [dayPixels, year]);

  return (
    <ScreenContainer scroll edges={['top', 'bottom', 'left', 'right']}>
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
          {t('pixels.title')}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('pixels.shareCta')}
          onPress={() =>
            navigation.navigate('ShareStudio', {
              initialTemplate: 'year-in-pixels',
              presetTitle: `${t('pixels.title')} ${year}`,
              pixelsYear: year,
            })
          }
          style={styles.shareBtn}
        >
          <Share2 size={18} color={colors.accent} strokeWidth={1.8} />
        </Pressable>
      </View>

      {/* Year Switcher + Quick Log Today */}
      <View style={styles.controlsRow}>
        <View style={styles.yearRow}>
          <Button
            label={String(year - 1)}
            variant="secondary"
            size="sm"
            onPress={() => setYear(y => y - 1)}
          />
          <Text style={[typography.titleLarge, { color: colors.textPrimary }]}>
            {year}
          </Text>
          <Button
            label={String(year + 1)}
            variant="secondary"
            size="sm"
            onPress={() => setYear(y => y + 1)}
          />
        </View>
        <Button
          label={t('pixels.logToday')}
          size="sm"
          onPress={() => openEditor(todayISO)}
        />
      </View>

      {/* Legend */}
      <View style={styles.legendRow}>
        {MOODS.map(m => (
          <View key={m} style={styles.legendItem}>
            <View
              style={[
                styles.legendDot,
                { backgroundColor: pixelMoodColors[m] },
              ]}
            />
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {t(`pixels.moods.${m}`)}
            </Text>
          </View>
        ))}
      </View>

      {/* 12 Months x 31 Days Pixel Matrix */}
      <View
        style={[
          styles.gridCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={[styles.monthHeaderRow, { gap: cellGap }]}>
          <View style={{ width: dayAxisWidth }} />
          {monthLabels.map((mLabel, mIdx) => (
            <Text
              key={mIdx}
              numberOfLines={1}
              style={[
                styles.monthColLabel,
                { width: pixelSize, color: colors.textTertiary },
              ]}
            >
              {mLabel}
            </Text>
          ))}
        </View>

        {Array.from({ length: 31 }, (_, dIdx) => {
          const dayNum = dIdx + 1;
          return (
            <View key={dayNum} style={[styles.dayRow, { gap: cellGap }]}>
              <Text
                style={[
                  styles.dayAxisLabel,
                  { width: dayAxisWidth, color: colors.textTertiary },
                ]}
              >
                {dayNum}
              </Text>
              {Array.from({ length: 12 }, (_, mIdx) => {
                const maxDay = getDaysInMonth(year, mIdx);
                if (dayNum > maxDay) {
                  return (
                    <View
                      key={mIdx}
                      style={{ width: pixelSize, height: pixelSize }}
                    />
                  );
                }
                const iso = `${year}-${String(mIdx + 1).padStart(
                  2,
                  '0',
                )}-${String(dayNum).padStart(2, '0')}`;
                const entry = dayPixels[iso];
                const isToday = iso === todayISO;
                return (
                  <Pressable
                    key={mIdx}
                    accessibilityRole="button"
                    accessibilityLabel={formatReadableDate(iso)}
                    onPress={() => openEditor(iso)}
                    style={[
                      styles.pixelCell,
                      {
                        width: pixelSize,
                        height: pixelSize,
                        backgroundColor: entry
                          ? pixelMoodColors[entry.mood]
                          : colors.futureCell,
                        borderColor: isToday ? colors.accent : 'transparent',
                        borderWidth: isToday ? 1.5 : 0,
                      },
                    ]}
                  />
                );
              })}
            </View>
          );
        })}
      </View>

      {/* Mood Distribution Stats */}
      <View style={styles.statsSection}>
        <SectionHeader title={t('pixels.statsTitle', { year })} />
        <View
          style={[
            styles.statsCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {yearStats.breakdown.map(row => (
            <View key={row.mood} style={styles.statRow}>
              <View style={styles.statMeta}>
                <Text
                  style={[typography.bodySmall, { color: colors.textPrimary }]}
                >
                  {t(`pixels.moods.${row.mood}`)}
                </Text>
                <Text
                  style={[
                    typography.monoNumber,
                    { color: colors.textSecondary },
                  ]}
                >
                  {row.count}
                </Text>
              </View>
              <ProgressBar
                ratio={row.ratio}
                color={pixelMoodColors[row.mood]}
                height={6}
              />
            </View>
          ))}
        </View>

        <View
          style={[
            styles.gentleBox,
            { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
          ]}
        >
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {t('pixels.gentleNote')}
          </Text>
        </View>
      </View>

      {/* Edit Day Mood Sheet */}
      <ModalSheet
        visible={selectedDate !== null}
        title={
          selectedDate
            ? t('pixels.editDayTitle', {
                date: formatReadableDate(selectedDate),
              })
            : ''
        }
        onClose={() => setSelectedDate(null)}
      >
        <View style={styles.moodPicker}>
          {MOODS.map(m => {
            const active = selectedMood === m;
            return (
              <Pressable
                key={m}
                onPress={() => setSelectedMood(m)}
                style={[
                  styles.moodChoice,
                  {
                    backgroundColor: active
                      ? colors.accentSoft
                      : colors.surface,
                    borderColor: active ? pixelMoodColors[m] : colors.border,
                  },
                ]}
              >
                <View
                  style={[
                    styles.moodSwatch,
                    { backgroundColor: pixelMoodColors[m] },
                  ]}
                />
                <Text
                  style={[
                    typography.bodySmall,
                    { color: colors.textPrimary, fontWeight: active ? '600' : '400' },
                  ]}
                >
                  {t(`pixels.moods.${m}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <TextField
          label={t('pixels.noteLabel')}
          value={note}
          onChangeText={setNote}
          placeholder={t('pixels.notePlaceholder')}
          multiline
        />

        <View style={styles.sheetActions}>
          {selectedDate && dayPixels[selectedDate] ? (
            <Button
              label={t('common.delete')}
              variant="danger"
              size="sm"
              leftIcon={
                <Trash2 size={15} color={colors.danger} strokeWidth={1.75} />
              }
              onPress={() => {
                deleteDayPixel(selectedDate);
                setSelectedDate(null);
              }}
            />
          ) : null}
          <Button
            label={t('common.save')}
            onPress={handleSave}
            style={styles.flex1}
          />
        </View>
      </ModalSheet>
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
  shareBtn: {
    width: touchTarget.min,
    height: touchTarget.min,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  controlsRow: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  yearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  gridCard: {
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.sm,
    gap: 3,
  },
  monthHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  monthColLabel: {
    textAlign: 'center',
    fontSize: 9,
    fontWeight: '600',
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayAxisLabel: {
    fontSize: 9,
    textAlign: 'right',
    paddingRight: 4,
    fontVariant: ['tabular-nums'],
  },
  pixelCell: {
    borderRadius: 4,
  },
  statsSection: {
    marginTop: spacing.xl,
    gap: spacing.sm,
  },
  statsCard: {
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  statRow: {
    gap: 4,
  },
  statMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  gentleBox: {
    borderWidth: hairline,
    borderRadius: radius.sm,
    padding: spacing.md,
  },
  moodPicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  moodChoice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.sm,
    borderWidth: 1.5,
  },
  moodSwatch: {
    width: 12,
    height: 12,
    borderRadius: radius.pill,
  },
  sheetActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  flex1: {
    flex: 1,
  },
});
