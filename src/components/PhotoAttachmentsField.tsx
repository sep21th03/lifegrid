import React, { useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  Asset,
  launchCamera,
  launchImageLibrary,
} from 'react-native-image-picker';
import {
  Camera,
  Image as ImageIcon,
  ImagePlus,
  X,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { MediaAttachment } from '../types/domain';
import { useAppTheme } from '../hooks/useAppTheme';
import { ModalSheet } from './ModalSheet';
import { hairline, radius, spacing, touchTarget } from '../theme/tokens';
import { typography } from '../theme/typography';

export function isRealImageUri(uri?: string): boolean {
  if (!uri) {
    return false;
  }
  return (
    uri.startsWith('file://') ||
    uri.startsWith('content://') ||
    uri.startsWith('ph://') ||
    uri.startsWith('assets-library://') ||
    uri.startsWith('http://') ||
    uri.startsWith('https://') ||
    uri.startsWith('data:image/')
  );
}

function assetsToAttachments(
  assets: Asset[] | undefined,
  fallbackTone: string,
): MediaAttachment[] {
  if (!assets || assets.length === 0) {
    return [];
  }
  const now = Date.now();
  return assets
    .filter(a => Boolean(a.uri))
    .map((asset, idx) => ({
      id: `att-${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      uri: asset.uri!,
      caption: asset.fileName ?? undefined,
      placeholderTone: fallbackTone,
    }));
}

interface PhotoAttachmentsFieldProps {
  label?: string;
  attachments: MediaAttachment[];
  onChange: (next: MediaAttachment[]) => void;
  maxPhotos?: number;
  fallbackTone?: string;
}

export const PhotoAttachmentsField: React.FC<PhotoAttachmentsFieldProps> = ({
  label,
  attachments,
  onChange,
  maxPhotos = 6,
  fallbackTone,
}) => {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const [sourceSheetOpen, setSourceSheetOpen] = useState(false);
  const [previewUri, setPreviewUri] = useState<string | null>(null);

  const remaining = Math.max(0, maxPhotos - attachments.length);
  const tone = fallbackTone ?? colors.accent;

  const handlePickFromLibrary = async () => {
    setSourceSheetOpen(false);
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        quality: 0.8,
        maxWidth: 1600,
        maxHeight: 1600,
        selectionLimit: Math.max(1, remaining),
      });
      if (result.didCancel) {
        return;
      }
      if (result.errorCode === 'permission') {
        Alert.alert(
          t('photoPicker.permissionTitle'),
          t('photoPicker.permissionBody'),
        );
        return;
      }
      const added = assetsToAttachments(result.assets, tone);
      if (added.length > 0) {
        onChange([...attachments, ...added].slice(0, maxPhotos));
      }
    } catch {
      Alert.alert(t('common.error'), t('photoPicker.errorBody'));
    }
  };

  const handleTakePhoto = async () => {
    setSourceSheetOpen(false);
    try {
      const result = await launchCamera({
        mediaType: 'photo',
        quality: 0.8,
        maxWidth: 1600,
        maxHeight: 1600,
        saveToPhotos: false,
      });
      if (result.didCancel) {
        return;
      }
      if (result.errorCode === 'permission') {
        Alert.alert(
          t('photoPicker.permissionTitle'),
          t('photoPicker.cameraPermissionBody'),
        );
        return;
      }
      if (result.errorCode === 'camera_unavailable') {
        Alert.alert(t('common.error'), t('photoPicker.cameraUnavailable'));
        return;
      }
      const added = assetsToAttachments(result.assets, tone);
      if (added.length > 0) {
        onChange([...attachments, ...added].slice(0, maxPhotos));
      }
    } catch {
      Alert.alert(t('common.error'), t('photoPicker.errorBody'));
    }
  };

  const handleRemove = (id: string) => {
    onChange(attachments.filter(a => a.id !== id));
  };

  return (
    <View style={styles.container}>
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

      <View style={styles.grid}>
        {attachments.map(att => {
          const hasRealUri = isRealImageUri(att.uri);
          return (
            <View
              key={att.id}
              style={[
                styles.thumbWrap,
                {
                  backgroundColor: hasRealUri
                    ? colors.surfaceSubtle
                    : att.placeholderTone || tone,
                  borderColor: colors.border,
                },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('photoPicker.previewPhoto')}
                onPress={() => {
                  if (hasRealUri) {
                    setPreviewUri(att.uri);
                  }
                }}
                style={styles.thumbPress}
              >
                {hasRealUri ? (
                  <Image
                    source={{ uri: att.uri }}
                    style={styles.thumbImage}
                    resizeMode="cover"
                  />
                ) : (
                  <ImageIcon size={22} color="#FFFFFF" strokeWidth={1.6} />
                )}
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('milestoneEditor.removePhoto')}
                onPress={() => handleRemove(att.id)}
                hitSlop={6}
                style={styles.removeBadge}
              >
                <X size={12} color="#FFFFFF" strokeWidth={2.5} />
              </Pressable>
            </View>
          );
        })}

        {remaining > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('photoPicker.addPhoto')}
            onPress={() => setSourceSheetOpen(true)}
            style={({ pressed }) => [
              styles.addTile,
              {
                backgroundColor: colors.surfaceSubtle,
                borderColor: colors.borderStrong,
                opacity: pressed ? 0.78 : 1,
              },
            ]}
          >
            <ImagePlus size={20} color={colors.accent} strokeWidth={1.85} />
            <Text
              numberOfLines={1}
              style={[
                typography.caption,
                { color: colors.textSecondary, fontWeight: '600' },
              ]}
            >
              {t('photoPicker.addPhoto')}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {/* Source Picker Sheet */}
      <ModalSheet
        visible={sourceSheetOpen}
        onClose={() => setSourceSheetOpen(false)}
        title={t('photoPicker.chooseSource')}
      >
        <View style={styles.sheetList}>
          <Pressable
            accessibilityRole="button"
            onPress={handlePickFromLibrary}
            style={({ pressed }) => [
              styles.sheetRow,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <View
              style={[
                styles.sheetIcon,
                { backgroundColor: colors.accentSoft },
              ]}
            >
              <ImageIcon size={20} color={colors.accent} strokeWidth={1.85} />
            </View>
            <View style={styles.sheetText}>
              <Text style={[typography.titleSmall, { color: colors.textPrimary }]}>
                {t('photoPicker.fromLibrary')}
              </Text>
              <Text
                style={[typography.caption, { color: colors.textSecondary }]}
              >
                {t('photoPicker.fromLibrarySub')}
              </Text>
            </View>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={handleTakePhoto}
            style={({ pressed }) => [
              styles.sheetRow,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <View
              style={[
                styles.sheetIcon,
                { backgroundColor: colors.accentSoft },
              ]}
            >
              <Camera size={20} color={colors.accent} strokeWidth={1.85} />
            </View>
            <View style={styles.sheetText}>
              <Text style={[typography.titleSmall, { color: colors.textPrimary }]}>
                {t('photoPicker.takePhoto')}
              </Text>
              <Text
                style={[typography.caption, { color: colors.textSecondary }]}
              >
                {t('photoPicker.takePhotoSub')}
              </Text>
            </View>
          </Pressable>
        </View>
      </ModalSheet>

      {/* Fullscreen Photo Preview Modal */}
      <PhotoPreviewModal
        uri={previewUri}
        onClose={() => setPreviewUri(null)}
      />
    </View>
  );
};

interface AttachmentGalleryProps {
  attachments: MediaAttachment[];
  tileSize?: number;
}

export const AttachmentGallery: React.FC<AttachmentGalleryProps> = ({
  attachments,
  tileSize = 76,
}) => {
  const { colors } = useAppTheme();
  const [previewUri, setPreviewUri] = useState<string | null>(null);

  if (attachments.length === 0) {
    return null;
  }

  return (
    <>
      <View style={styles.grid}>
        {attachments.map(att => {
          const hasRealUri = isRealImageUri(att.uri);
          return (
            <Pressable
              key={att.id}
              onPress={() => {
                if (hasRealUri) {
                  setPreviewUri(att.uri);
                }
              }}
              style={[
                styles.thumbWrap,
                {
                  width: tileSize,
                  height: tileSize,
                  backgroundColor: hasRealUri
                    ? colors.surfaceSubtle
                    : att.placeholderTone || colors.accent,
                  borderColor: colors.border,
                },
              ]}
            >
              {hasRealUri ? (
                <Image
                  source={{ uri: att.uri }}
                  style={styles.thumbImage}
                  resizeMode="cover"
                />
              ) : (
                <ImageIcon size={20} color="#FFFFFF" strokeWidth={1.6} />
              )}
            </Pressable>
          );
        })}
      </View>

      <PhotoPreviewModal
        uri={previewUri}
        onClose={() => setPreviewUri(null)}
      />
    </>
  );
};

const PhotoPreviewModal: React.FC<{
  uri: string | null;
  onClose: () => void;
}> = ({ uri, onClose }) => {
  const { t } = useTranslation();

  return (
    <Modal
      visible={Boolean(uri)}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.previewBackdrop}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={onClose}
          style={styles.previewCloseBtn}
        >
          <X size={22} color="#FFFFFF" strokeWidth={2.2} />
        </Pressable>
        {uri ? (
          <Image
            source={{ uri }}
            style={styles.previewImage}
            resizeMode="contain"
          />
        ) : null}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.sm,
  },
  label: {
    marginBottom: spacing.xs,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  thumbWrap: {
    width: 82,
    height: 82,
    borderRadius: radius.sm,
    borderWidth: hairline,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  thumbPress: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  removeBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addTile: {
    width: 82,
    height: 82,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 4,
  },
  sheetList: {
    gap: spacing.xs,
    paddingBottom: spacing.sm,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: hairline,
    borderRadius: radius.md,
    padding: spacing.sm,
    minHeight: touchTarget.min + 12,
  },
  sheetIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetText: {
    flex: 1,
    gap: 2,
  },
  previewBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  previewCloseBtn: {
    position: 'absolute',
    top: 52,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  previewImage: {
    width: '100%',
    height: '80%',
  },
});
