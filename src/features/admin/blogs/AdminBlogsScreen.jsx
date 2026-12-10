import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { font } from '../../../theme/typography';
import { useThemeColors, useResolvedThemeMode } from '../../../theme/colors';
import { useAppSelector } from '../../../store/hooks';
import AdminCreateBlogForm from './AdminCreateBlogForm';
import {
  deleteAdminBlogPost,
  fetchAdminBlogPost,
  fetchAdminBlogPosts,
} from './api/adminBlogsApi';

const getDateLabel = value => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
};

const AdminBlogsScreen = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const isDark = useResolvedThemeMode() === 'dark';
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const token = useAppSelector(state => state.auth.token);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [loadingEditSlug, setLoadingEditSlug] = useState('');
  const [loadError, setLoadError] = useState('');

  const loadPosts = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setLoadError('');
    try {
      const result = await fetchAdminBlogPosts(token);
      setPosts(
        [...result].sort((first, second) => {
          const firstDate = new Date(
            first.updated_at || first.created_at || 0,
          ).getTime();
          const secondDate = new Date(
            second.updated_at || second.created_at || 0,
          ).getTime();
          return (
            (Number.isNaN(secondDate) ? 0 : secondDate) -
            (Number.isNaN(firstDate) ? 0 : firstDate)
          );
        }),
      );
    } catch (error) {
      const message = error?.message || 'Unable to load blogs.';
      setLoadError(message);
      setPosts([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      loadPosts();
    }, [loadPosts]),
  );

  const openCreateForm = () => {
    setEditingPost(null);
    setShowCreateForm(true);
  };

  const openEditForm = async post => {
    if (!post.slug || loadingEditSlug) return;
    setLoadingEditSlug(post.slug);
    try {
      const fullPost = await fetchAdminBlogPost({ token, slug: post.slug });
      setEditingPost(fullPost);
      setShowCreateForm(true);
    } catch (error) {
      Alert.alert('Unable to load blog post', error.message);
    } finally {
      setLoadingEditSlug('');
    }
  };

  const handleViewLive = async post => {
    if (!post.slug) return;
    try {
      await Linking.openURL(`https://companyvista.com/blog/${post.slug}`);
    } catch {
      Alert.alert('Unable to open link', 'Could not open the live blog post.');
    }
  };

  const confirmDelete = post => {
    Alert.alert('Delete blog post?', `Delete "${post.title}"? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteAdminBlogPost({ token, slug: post.slug });
            setPosts(current => current.filter(item => item.slug !== post.slug));
          } catch (error) {
            Alert.alert('Unable to delete post', error.message);
          }
        },
      },
    ]);
  };

  const renderPost = ({ item }) => {
    const published = item.status === 'published';
    return (
      <View style={[styles.postCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.postHeading}>
          <View style={styles.postTitleWrap}>
            <Text style={styles.postTitle} numberOfLines={2}>
              {item.title || 'Untitled post'}
            </Text>
            <Text style={styles.postSlug} numberOfLines={1}>
              /{item.slug}
            </Text>
          </View>
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: published ? colors.accentSoft : colors.sheet,
                borderColor: published ? colors.accent : colors.border,
              },
            ]}>
            <Text
              style={[
                styles.statusText,
                { color: published ? colors.accent : colors.muted },
              ]}>
              {item.status || 'draft'}
            </Text>
          </View>
        </View>
        <View style={styles.postFooter}>
          <View style={styles.postMeta}>
            <Text style={styles.categoryText}>{item.category || 'Uncategorized'}</Text>
            <Text style={styles.dateText}>
              Updated {getDateLabel(item.updated_at)}
            </Text>
          </View>
          {published ? (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`View live ${item.title || 'blog post'}`}
              onPress={() => handleViewLive(item)}
              style={[styles.viewLiveButton, { backgroundColor: colors.accentSoft }]}>
              <Ionicons name="globe-outline" size={18} color={colors.accent} />
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`Edit ${item.title || 'blog post'}`}
            onPress={() => openEditForm(item)}
            disabled={Boolean(loadingEditSlug)}
            style={[styles.editButton, { backgroundColor: colors.accentSoft }]}>
            {loadingEditSlug === item.slug ? (
              <ActivityIndicator size="small" color={colors.accent} />
            ) : (
              <Ionicons name="create-outline" size={18} color={colors.accent} />
            )}
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`Delete ${item.title || 'blog post'}`}
            onPress={() => confirmDelete(item)}
            style={[styles.deleteButton, { backgroundColor: colors.alertBackground }]}>
            <Ionicons name="trash-outline" size={18} color={colors.danger} />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.background}
      />
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => {
            if (showCreateForm) setShowCreateForm(false);
            else navigation.goBack();
          }}
          style={styles.backButton}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.headerTextWrap}>
          <Text style={styles.headerTitle}>
            {showCreateForm
              ? editingPost
                ? 'Edit blog post'
                : 'Create blog post'
              : 'Blog'}
          </Text>
          {!showCreateForm && (
            <Text style={styles.headerSubtitle}>
              Manage your blog posts · Total: {posts.length}
            </Text>
          )}
        </View>
        {!showCreateForm && (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={openCreateForm}
            style={styles.newPostButton}>
            <Ionicons name="add" size={20} color={colors.buttonText} />
            <Text style={styles.newPostText}>New</Text>
          </TouchableOpacity>
        )}
      </View>

      {showCreateForm ? (
        <AdminCreateBlogForm
          post={editingPost}
          onCancel={() => setShowCreateForm(false)}
          onCreated={async () => {
            setShowCreateForm(false);
            setEditingPost(null);
            await loadPosts();
          }}
        />
      ) : loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.helperText}>Loading blog posts...</Text>
        </View>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(item, index) => String(item.id || item.slug || index)}
          renderItem={renderPost}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(insets.bottom, 20) + 16 },
            posts.length === 0 && styles.emptyList,
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadPosts(true)}
              tintColor={colors.accent}
              colors={[colors.accent]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <View style={[styles.emptyIcon, { backgroundColor: colors.sheet }]}>
                <Ionicons
                  name={loadError ? 'alert-circle-outline' : 'document-text-outline'}
                  size={30}
                  color={loadError ? colors.danger : colors.muted}
                />
              </View>
              <Text style={styles.emptyTitle}>
                {loadError ? 'Could not load blog posts' : 'No blog posts yet'}
              </Text>
              <Text style={styles.emptyDescription}>
                {loadError || 'Create a post to get started.'}
              </Text>
              <TouchableOpacity
                onPress={loadError ? () => loadPosts() : openCreateForm}
                style={styles.emptyButton}>
                <Text style={styles.emptyButtonText}>
                  {loadError ? 'Retry' : 'Create blog post'}
                </Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
    </View>
  );
};

export default AdminBlogsScreen;

const makeStyles = colors =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      minHeight: 68,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      backgroundColor: colors.surface,
    },
    backButton: {
      width: 40,
      height: 40,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 8,
    },
    headerTextWrap: { flex: 1 },
    headerTitle: {
      color: colors.text,
      fontSize: font.lg,
      fontWeight: '700',
    },
    headerSubtitle: {
      color: colors.muted,
      fontSize: font.xs,
      marginTop: 2,
    },
    newPostButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.buttonBackground,
      paddingHorizontal: 12,
      paddingVertical: 9,
      borderRadius: 10,
    },
    newPostText: {
      color: colors.buttonText,
      fontSize: font.sm,
      fontWeight: '700',
    },
    listContent: {
      paddingHorizontal: 16,
      paddingTop: 16,
      gap: 12,
    },
    emptyList: { flexGrow: 1 },
    postCard: {
      borderWidth: 1,
      borderRadius: 14,
      padding: 16,
    },
    postHeading: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
    },
    postTitleWrap: { flex: 1 },
    postTitle: {
      color: colors.text,
      fontSize: font.base,
      fontWeight: '700',
    },
    postSlug: {
      color: colors.subtle,
      fontSize: font.xs,
      marginTop: 4,
    },
    statusBadge: {
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 20,
      borderWidth: 1,
    },
    statusText: {
      fontSize: font.xs,
      fontWeight: '700',
      textTransform: 'capitalize',
    },
    postFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderTopWidth: 1,
      borderTopColor: colors.border,
      marginTop: 14,
      paddingTop: 12,
    },
    postMeta: { flex: 1, gap: 4, marginRight: 8 },
    categoryText: { color: colors.muted, fontSize: font.xs, fontWeight: '600' },
    dateText: { color: colors.subtle, fontSize: font.xs },
    viewLiveButton: {
      width: 38,
      height: 38,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 10,
      marginRight: 8,
    },
    editButton: {
      width: 38,
      height: 38,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 10,
      marginRight: 8,
    },
    deleteButton: {
      width: 38,
      height: 38,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 10,
    },
    centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
    helperText: { color: colors.muted, fontSize: font.sm },
    emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
    emptyIcon: {
      width: 60,
      height: 60,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14,
    },
    emptyTitle: { color: colors.text, fontSize: font.base, fontWeight: '700' },
    emptyDescription: { color: colors.muted, fontSize: font.sm, marginTop: 5 },
    emptyButton: {
      marginTop: 18,
      backgroundColor: colors.buttonBackground,
      paddingHorizontal: 16,
      paddingVertical: 11,
      borderRadius: 10,
    },
    emptyButtonText: { color: colors.buttonText, fontSize: font.sm, fontWeight: '700' },
  });
