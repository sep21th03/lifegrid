import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Calendar, ChevronDown, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useAppTheme } from '../hooks/useAppTheme';
import { hairline, radius, spacing, touchTarget } from '../theme/tokens';
import { typography } from '../theme/typography';
import { formatReadableDate, isValidISODate } from '../utils/dateUtils';
import { ModalSheet } from './ModalSheet';
import { Button } from './Button';

interface DatePickerFieldProps {
  label?: string;
  value: string; // ISO YYYY-MM-DD or ''
  onChange: (nextISO: string) => void;
  placeholder?: string;
  optional?: boolean;
  minYear?: number;
  maxYear?: number;
  errorText?: string | null;
}

const ITEM_HEIGHT = 42;

function getDaysInMonth(year: number, month1Based: number): number {
  return new Date(year, month1Based, 0).getDate();
}

function parseParts(iso: string, fallbackYear: number) {
  if (isValidISODate(iso)) {
    const [y, m, d] = iso.split('-').map(Number);
    return {
      year: y ?? fallbackYear,
      month: m ?? 1,
      day: d ?? 1,
    };
  }
  return { year: fallbackYear, month: 5, day: 14 };
}

export const DatePickerField: React.FC<DatePickerFieldProps> = ({
  label,
  value,
  onChange,
  placeholder,
  optional = false,
  minYear = 1920,
  maxYear = new Date().getFullYear() + 30,
  errorText,
}) => {
  const { t, i18n } = useTranslation();
  const { colors } = useAppTheme();

  const [open, setOpen] = useState(false);
  const initialParts = useMemo(
    () => parseParts(value, Math.min(1996, maxYear)),
    [maxYear, value],
  );

  const [selYear, setSelYear] = useState(initialParts.year);
  const [selMonth, setSelMonth] = useState(initialParts.month);
  const [selDay, setSelDay] = useState(initialParts.day);

  const dayScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const monthScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const yearScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const years = useMemo(() => {
    const list: number[] = [];
    for (let y = maxYear; y >= minYear; y -= 1) {
      list.push(y);
    }
    return list;
  }, [maxYear, minYear]);

  const months = useMemo(() => Array.from({ length: 12 }, (_, i) => i + 1), []);

  const daysInCurrentMonth = useMemo(
    () => getDaysInMonth(selYear, selMonth),
    [selMonth, selYear],
  );

  const days = useMemo(
    () => Array.from({ length: daysInCurrentMonth }, (_, i) => i + 1),
    [daysInCurrentMonth],
  );

  useEffect(() => {
    if (selDay > daysInCurrentMonth) {
      setSelDay(daysInCurrentMonth);
    }
  }, [daysInCurrentMonth, selDay]);

  const handleOpen = () => {
    Keyboard.dismiss();
    const parts = parseParts(value, Math.min(1996, maxYear));
    setSelYear(parts.year);
    setSelMonth(parts.month);
    setSelDay(parts.day);
    setOpen(true);

    setTimeout(() => {
      const yearIdx = Math.max(0, years.indexOf(parts.year));
      dayScrollRef.current?.scrollTo({
        y: Math.max(0, (parts.day - 2) * ITEM_HEIGHT),
        animated: false,
      });
      monthScrollRef.current?.scrollTo({
        y: Math.max(0, (parts.month - 2) * ITEM_HEIGHT),
        animated: false,
      });
      yearScrollRef.current?.scrollTo({
        y: Math.max(0, (yearIdx - 1) * ITEM_HEIGHT),
        animated: false,
      });
    }, 60);
  };

  const handleConfirm = () => {
    const clampedDay = Math.min(selDay, getDaysInMonth(selYear, selMonth));
    const iso = `${selYear}-${String(selMonth).padStart(2, '0')}-${String(
      clampedDay,
    ).padStart(2, '0')}`;
    onChange(iso);
    setOpen(false);
  };

  const formattedDisplay = isValidISODate(value)
    ? formatReadableDate(value, i18n.language)
    : '';

  return (
    <View style={styles.wrapper}>
      {label ? (
        <Text
          style={[
            typography.label,
            styles.label,
            { color: colors.textSecondary },
          ]}
        >
          {label}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label ?? t('datePicker.title')}
        onPress={handleOpen}
        style={[
          styles.trigger,
          {
            backgroundColor: colors.surface,
            borderColor: errorText ? colors.danger : colors.borderStrong,
          },
        ]}
      >
        <View style={styles.triggerLeft}>
          <Calendar size={17} color={colors.accent} strokeWidth={1.75} />
          <Text
            numberOfLines={1}
            style={[
              typography.body,
              {
                color: formattedDisplay
                  ? colors.textPrimary
                  : colors.textTertiary,
              },
            ]}
          >
            {formattedDisplay || placeholder || t('datePicker.selectDate')}
          </Text>
        </View>
        <View style={styles.triggerRight}>
          {optional && formattedDisplay ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.reset')}
              hitSlop={10}
              onPress={e => {
                e.stopPropagation();
                onChange('');
              }}
              style={styles.clearBtn}
            >
              <X size={15} color={colors.textTertiary} strokeWidth={1.75} />
            </Pressable>
          ) : null}
          <ChevronDown
            size={17}
            color={colors.textTertiary}
            strokeWidth={1.75}
          />
        </View>
      </Pressable>

      {errorText ? (
        <Text
          style={[typography.caption, styles.error, { color: colors.danger }]}
        >
          {errorText}
        </Text>
      ) : null}

      <ModalSheet
        visible={open}
        title={label || t('datePicker.title')}
        onClose={() => setOpen(false)}
      >
        {/* Selected Date Preview */}
        <View
          style={[
            styles.previewBox,
            {
              backgroundColor: colors.accentSoft,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[typography.titleMedium, { color: colors.accent }]}>
            {formatReadableDate(
              `${selYear}-${String(selMonth).padStart(2, '0')}-${String(
                Math.min(selDay, daysInCurrentMonth),
              ).padStart(2, '0')}`,
              i18n.language,
            )}
          </Text>
        </View>

        {/* 3-column Day / Month / Year Picker */}
        <View style={styles.columnsHeader}>
          <Text
            style={[
              typography.label,
              styles.colHeaderText,
              { color: colors.textTertiary },
            ]}
          >
            {t('datePicker.day')}
          </Text>
          <Text
            style={[
              typography.label,
              styles.colHeaderText,
              { color: colors.textTertiary },
            ]}
          >
            {t('datePicker.month')}
          </Text>
          <Text
            style={[
              typography.label,
              styles.colHeaderText,
              { color: colors.textTertiary },
            ]}
          >
            {t('datePicker.year')}
          </Text>
        </View>

        <View
          style={[
            styles.columnsRow,
            {
              backgroundColor: colors.surfaceSubtle,
              borderColor: colors.border,
            },
          ]}
        >
          {/* Day Column */}
          <ScrollView
            ref={dayScrollRef}
            style={styles.column}
            showsVerticalScrollIndicator={false}
            nestedScrollEnabled
          >
            {days.map(d => {
              const active = d === selDay;
              return (
                <Pressable
                  key={d}
                  onPress={() => setSelDay(d)}
                  style={[
                    styles.item,
                    active && {
                      backgroundColor: colors.surface,
                      borderColor: colors.accent,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.monoNumber,
                      {
                        color: active ? colors.accent : colors.textSecondary,
                      },
                    ]}
                  >
                    {String(d).padStart(2, '0')}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Month Column */}
          <ScrollView
            ref={monthScrollRef}
            style={styles.column}
            showsVerticalScrollIndicator={false}
            nestedScrollEnabled
          >
            {months.map(m => {
              const active = m === selMonth;
              return (
                <Pressable
                  key={m}
                  onPress={() => setSelMonth(m)}
                  style={[
                    styles.item,
                    active && {
                      backgroundColor: colors.surface,
                      borderColor: colors.accent,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.monoNumber,
                      {
                        color: active ? colors.accent : colors.textSecondary,
                      },
                    ]}
                  >
                    {String(m).padStart(2, '0')}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Year Column */}
          <ScrollView
            ref={yearScrollRef}
            style={styles.column}
            showsVerticalScrollIndicator={false}
            nestedScrollEnabled
          >
            {years.map(y => {
              const active = y === selYear;
              return (
                <Pressable
                  key={y}
                  onPress={() => setSelYear(y)}
                  style={[
                    styles.item,
                    active && {
                      backgroundColor: colors.surface,
                      borderColor: colors.accent,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.monoNumber,
                      {
                        color: active ? colors.accent : colors.textSecondary,
                      },
                    ]}
                  >
                    {y}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.confirmWrap}>
          <Button label={t('common.done')} onPress={handleConfirm} />
        </View>
      </ModalSheet>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: spacing.md,
  },
  label: {
    marginBottom: spacing.xs,
  },
  trigger: {
    minHeight: touchTarget.comfortable,
    borderWidth: hairline,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  triggerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  triggerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  clearBtn: {
    padding: 4,
  },
  error: {
    marginTop: spacing.xxs,
  },
  previewBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: hairline,
    marginBottom: spacing.md,
  },
  columnsHeader: {
    flexDirection: 'row',
    marginBottom: spacing.xxs,
  },
  colHeaderText: {
    flex: 1,
    textAlign: 'center',
  },
  columnsRow: {
    flexDirection: 'row',
    height: ITEM_HEIGHT * 5,
    borderRadius: radius.sm,
    borderWidth: hairline,
    padding: spacing.xxs,
    gap: spacing.xxs,
  },
  column: {
    flex: 1,
  },
  item: {
    height: ITEM_HEIGHT,
    borderRadius: radius.xs,
    borderWidth: hairline,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmWrap: {
    marginTop: spacing.md,
  },
});
