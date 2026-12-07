import { font } from '../../../../theme/typography';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import ImagePicker from 'react-native-image-crop-picker';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppDispatch, useAppSelector } from '../../../../store/hooks';
import { logoutUser, updateProfileUser } from '../../../../store/slices/authSlice';
import { s } from '../../../../theme/responsive';
import { useThemeColors, useResolvedThemeMode } from '../../../../theme/colors';
import BackButton from '../../../../components/buttons/BackButton';
import { fetchAdminProfile, updateAdminProfile, uploadAdminAvatar } from '../api/adminProfileApi';
import { AppVersionControl } from '../../../../components/appVersionControl/AppVersion';
import AdminAccountSettings from '../components/AdminAccountSettings';
import AdminContactInformation from '../components/AdminContactInformation';
import AdminEditProfileModal from '../components/AdminEditProfileModal';

function withImageCacheBust(uri) {
  if (!uri || !/^https?:\/\//i.test(uri)) {
    return uri;
  }
  const separator = uri.includes('?') ? '&' : '?';
  return `${uri}${separator}t=${Date.now()}`;
}

const AdminProfileScreen = () => {
  const dispatch = useAppDispatch();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const user = useAppSelector(state => state.auth.user);
  const token = useAppSelector(state => state.auth.token);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [localAvatarUri, setLocalAvatarUri] = useState(null);

  const effectiveMode = useResolvedThemeMode();
  const isDark = effectiveMode === 'dark';
  const cardBackground = isDark ? colors.cardElevated : colors.cardHighlight;

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    navigation.navigate('AdminHome');
  };

  useEffect(() => {
    let isMounted = true;
    async function loadProfile() {
      const result = await fetchAdminProfile(token);
      if (isMounted && result.user) {
        dispatch(updateProfileUser(result.user));
      }
    }
    loadProfile();
    return () => {
      isMounted = false;
    };
  }, [dispatch, token]);

  const profileImage =
    localAvatarUri ??
    user?.profileImage ??
    user?.profilePicture ??
    user?.avatar ??
    user?.image ??
    user?.photo;

  const handleOpenEditModal = () => {
    setName(user?.name ?? '');
    setPhone(user?.phone ?? user?.phoneNumber ?? user?.mobile ?? '');
    setIsEditModalVisible(true);
  };

  const handleSaveProfile = async () => {
    if (isSavingProfile) {
      return;
    }
    if (!name.trim()) {
      Alert.alert('Missing details', 'Please enter your name.');
      return;
    }

    setIsSavingProfile(true);
    try {
      const result = await updateAdminProfile({
        name,
        phone,
        token,
      });

      if (!result.isSuccess) {
        Alert.alert('Update failed', result.error || 'Unable to update profile.');
        return;
      }

      dispatch(updateProfileUser({
        ...(user ?? {}),
        ...(result.user ?? {}),
        mobile: phone.trim(),
        name: name.trim(),
        phone: phone.trim(),
        phoneNumber: phone.trim(),
      }));
      setIsEditModalVisible(false);
    } catch (error) {
      Alert.alert(
        'Update failed',
        error instanceof Error ? error.message : 'Unable to update profile right now.',
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleAvatarPress = async () => {
    if (isUploadingAvatar) {
      return;
    }

    try {
      const image = await ImagePicker.openPicker({
        width: 400,
        height: 400,
        cropping: true,
        cropperCircleOverlay: true,
        mediaType: 'photo',
        compressImageQuality: 1,
      });

      if (!image?.path) {
        Alert.alert('Image missing', 'Please select another image.');
        return;
      }

      setLocalAvatarUri(image.path);
      setIsUploadingAvatar(true);

      const result = await uploadAdminAvatar({
        file: {
          name: image.filename || 'avatar.jpg',
          type: image.mime,
          uri: image.path,
        },
        token,
      });

      if (!result.isSuccess) {
        Alert.alert('Upload failed', result.error || 'Unable to update profile image.');
        return;
      }

      const nextAvatar = withImageCacheBust(result.avatar ?? image.path);
      dispatch(updateProfileUser({
        ...(user ?? { email: '' }),
        ...(result.user ?? {}),
        avatar: nextAvatar,
        image: nextAvatar,
        photo: nextAvatar,
        profileImage: nextAvatar,
        profilePicture: nextAvatar,
      }));
      setLocalAvatarUri(nextAvatar);
    } catch (error) {
      if (error?.code === 'E_PICKER_CANCELLED') {
        return;
      }
      const message = error instanceof Error
        ? error.message
        : 'Unable to update profile image right now.';
      Alert.alert('Upload failed', message);
    } finally {
      setIsUploadingAvatar(false);
    }
  };

 

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.background}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + s(12),
            paddingBottom: Math.max(insets.bottom, s(24)) + s(16),
          },
        ]}>
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <BackButton onPress={handleBack} />
            <Text style={[styles.title, { color: colors.text }]}>Profile</Text>
          </View>
          <Pressable
            onPress={handleOpenEditModal}
            style={[styles.editPill, { backgroundColor: colors.accentSoft }]}
            accessibilityRole="button">
            <FontAwesome name="pencil" size={14} color={colors.accent} />
            <Text style={[styles.editPillText, { color: colors.accent }]}>Edit</Text>
          </Pressable>
        </View>

        <View style={[styles.profileCard, { backgroundColor: cardBackground }]}>
          <Pressable
            onPress={handleAvatarPress}
            disabled={isUploadingAvatar}
            accessibilityRole="button"
            accessibilityLabel="Change profile photo"
            style={styles.avatarPressable}>
            <View
              style={[
                styles.avatar,
                {
                  backgroundColor: colors.cardHighlight,
                  borderColor: colors.accentSoft,
                },
              ]}>
              {profileImage ? (
                <Image source={{ uri: profileImage }} style={styles.avatarImage} />
              ) : (
                <FontAwesome name="user" size={46} color={colors.accent} />
              )}
            </View>
            <View
              style={[
                styles.cameraButton,
                { backgroundColor: colors.accent, borderColor: colors.surface },
              ]}>
              {isUploadingAvatar ? (
                <ActivityIndicator size="small" color={colors.buttonText} />
              ) : (
                <FontAwesome name="camera" size={18} color={colors.buttonText} />
              )}
            </View>
          </Pressable>
          <Text style={[styles.name, { color: colors.text }]}>
            {user?.name || 'Admin'}
          </Text>
          <Text style={[styles.subtitle, { color: colors.muted }]}>
            {user?.email || 'Admin Portal Account'}
          </Text>
          <View style={[styles.roleBadge, { backgroundColor: colors.accentSoft }]}>
            <Text style={[styles.roleBadgeText, { color: colors.accent }]}>
              {user?.role || 'admin'}
            </Text>
          </View>
        </View>

        <AdminContactInformation user={user} />

        <AdminAccountSettings />

        <Pressable
          onPress={() => dispatch(logoutUser())}
          accessibilityRole="button"
          style={[styles.logoutButton, { backgroundColor: colors.buttonBackground }]}>
          <FontAwesome name="sign-out" size={17} color={colors.buttonText} />
          <Text style={[styles.logoutText, { color: colors.buttonText }]}>
            Logout
          </Text>
        </Pressable>

        <Text style={[styles.versionText, { color: colors.subtle }]}>
          <AppVersionControl />
        </Text>
      </ScrollView>

      <AdminEditProfileModal
        visible={isEditModalVisible}
        onClose={() => setIsEditModalVisible(false)}
        onSave={handleSaveProfile}
        name={name}
        phone={phone}
        onChangeName={setName}
        onChangePhone={setPhone}
        isSaving={isSavingProfile}
      />
    </View>
  );
};

export default AdminProfileScreen;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { paddingHorizontal: s(10) },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(12),
  },
  title: {
    fontSize: font.display,
    fontWeight: '400',
  },
  editPill: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(7),
    paddingHorizontal: s(14),
    borderRadius: 18,
  },
  editPillText: {
    fontSize: font.sm,
    fontWeight: '600',
  },
  profileCard: {
    alignItems: 'center',
    borderRadius: 29,
    marginTop: s(24),
    paddingVertical: s(24),
  },
  avatarPressable: {
    position: 'relative',
  },
  avatar: {
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0.4,
    borderRadius: 60,
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  cameraButton: {
    position: 'absolute',
    right: -2,
    bottom: 0,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0.4,
    borderRadius: 18,
  },
  name: {
    fontSize: font.displayXL,
    fontWeight: '400',
    marginTop: s(14),
    textAlign: 'center',
  },
  subtitle: {
    fontSize: font.bodySmall,
    fontWeight: '400',
    marginTop: s(4),
    textAlign: 'center',
  },
  roleBadge: {
    marginTop: s(10),
    paddingHorizontal: s(12),
    paddingVertical: s(4),
    borderRadius: 12,
  },
  roleBadgeText: {
    fontSize: font.xs,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
 
  logoutButton: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: s(10),
    borderRadius: 34,
    marginTop: s(32),
  },
  logoutText: {
    fontSize: font.lg,
    fontWeight: '400',
  },
  versionText: {
    fontSize: font.sm,
    fontWeight: '400',
    marginTop: s(18),
    textAlign: 'center',
  },
 
});
