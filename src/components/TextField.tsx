import React from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { useAppTheme } from '../hooks/useAppTheme';
import { hairline, radius, spacing, touchTarget } from '../theme/tokens';
import { typography } from '../theme/typography';

interface TextFieldProps extends TextInputProps {
  label?: string;
  helperText?: string;
  errorText?: string | null;
}

export const TextField: React.FC<TextFieldProps> = ({
  label,
  helperText,
  errorText,
  style,
  multiline,
  ...rest
}) => {
  const { colors } = useAppTheme();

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
      <TextInput
        placeholderTextColor={colors.textTertiary}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        style={[
          typography.body,
          styles.input,
          multiline && styles.multiline,
          {
            color: colors.textPrimary,
            backgroundColor: colors.surface,
            borderColor: errorText ? colors.danger : colors.borderStrong,
          },
          style,
        ]}
        {...rest}
      />
      {errorText ? (
        <Text
          style={[typography.caption, styles.helper, { color: colors.danger }]}
        >
          {errorText}
        </Text>
      ) : helperText ? (
        <Text
          style={[
            typography.caption,
            styles.helper,
            { color: colors.textTertiary },
          ]}
        >
          {helperText}
        </Text>
      ) : null}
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
  input: {
    minHeight: touchTarget.comfortable,
    borderWidth: hairline,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  multiline: {
    minHeight: 100,
    paddingTop: spacing.sm,
  },
  helper: {
    marginTop: spacing.xxs,
  },
});
