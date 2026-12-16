import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Mail, ShieldCheck, FileText } from 'lucide-react-native';
import { RootStackParamList } from '../navigation/types';
import { ScreenContainer } from '../components/ScreenContainer';
import { Button } from '../components/Button';
import { useAppTheme } from '../hooks/useAppTheme';
import { hairline, radius, spacing, touchTarget } from '../theme/tokens';
import { typography } from '../theme/typography';

type Props = NativeStackScreenProps<RootStackParamList, 'LegalDocument'>;

const SUPPORT_EMAIL = 'ngh10.tt@gmail.com';

export const LegalDocumentScreen: React.FC<Props> = ({ navigation, route }) => {
  const { docType } = route.params;
  const { t } = useTranslation();
  const { colors } = useAppTheme();

  const isPrivacy = docType === 'privacy';
  const title = isPrivacy
    ? t('settings.privacyPolicy')
    : t('settings.termsOfUse');

  const sections = isPrivacy
    ? [
        {
          heading: t('legal.privacy.s1Title'),
          body: t('legal.privacy.s1Body'),
        },
        {
          heading: t('legal.privacy.s2Title'),
          body: t('legal.privacy.s2Body'),
        },
        {
          heading: t('legal.privacy.s3Title'),
          body: t('legal.privacy.s3Body'),
        },
        {
          heading: t('legal.privacy.s4Title'),
          body: t('legal.privacy.s4Body'),
        },
      ]
    : [
        {
          heading: t('legal.terms.s1Title'),
          body: t('legal.terms.s1Body'),
        },
        {
          heading: t('legal.terms.s2Title'),
          body: t('legal.terms.s2Body'),
        },
        {
          heading: t('legal.terms.s3Title'),
          body: t('legal.terms.s3Body'),
        },
        {
          heading: t('legal.terms.s4Title'),
          body: t('legal.terms.s4Body'),
        },
      ];

  const handleContact = () => {
    const subject = encodeURIComponent(`[Life Grid] ${title}`);
    Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${subject}`).catch(
      () => undefined,
    );
  };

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
          {title}
        </Text>
        <View style={styles.backBtn} />
      </View>

      <View
        style={[
          styles.heroBanner,
          { backgroundColor: colors.accentSoft, borderColor: colors.border },
        ]}
      >
        {isPrivacy ? (
          <ShieldCheck size={22} color={colors.accent} strokeWidth={1.75} />
        ) : (
          <FileText size={22} color={colors.accent} strokeWidth={1.75} />
        )}
        <View style={styles.flex1}>
          <Text style={[typography.titleSmall, { color: colors.textPrimary }]}>
            {title}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {t('legal.lastUpdated')}
          </Text>
        </View>
      </View>

      <View style={styles.sectionList}>
        {sections.map(sec => (
          <View
            key={sec.heading}
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[typography.titleSmall, { color: colors.textPrimary }]}>
              {sec.heading}
            </Text>
            <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
              {sec.body}
            </Text>
          </View>
        ))}
      </View>

      <View
        style={[
          styles.contactCard,
          { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
        ]}
      >
        <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
          {t('legal.contactNote', { email: SUPPORT_EMAIL })}
        </Text>
        <Button
          label={t('settings.contactSupport')}
          variant="secondary"
          size="sm"
          leftIcon={<Mail size={15} color={colors.accent} strokeWidth={1.75} />}
          onPress={handleContact}
        />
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
  heroBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: hairline,
    marginBottom: spacing.lg,
  },
  flex1: {
    flex: 1,
  },
  sectionList: {
    gap: spacing.sm,
  },
  card: {
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  contactCard: {
    marginTop: spacing.xl,
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
});
