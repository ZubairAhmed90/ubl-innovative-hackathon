import { useCallback } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeIn } from '../components/FadeIn';
import { Card } from '../components/ui/Card';
import { theme } from '../constants/theme';
import { api } from '../lib/api';
import { useAppStore, type AppNotification } from '../store/useAppStore';

function openNotification(item: AppNotification) {
  if (item.screen === 'savings') {
    router.push('/(tabs)/savings');
  } else if (item.screen === 'explore') {
    router.push('/(tabs)/explore');
  } else if (item.screen === 'radar') {
    router.push('/(tabs)/radar');
  } else if (item.screen === 'cards') {
    router.push('/(tabs)/cards');
  } else if (item.screen === 'offer' && item.offerId) {
    router.push({ pathname: '/offer/[id]', params: { id: item.offerId } });
  } else if (item.screen === 'home') {
    router.push('/(tabs)');
  }
}

export default function NotificationsScreen() {
  const notifications = useAppStore((s) => s.notifications);
  const setNotifications = useAppStore((s) => s.setNotifications);
  const markNotificationRead = useAppStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useAppStore(
    (s) => s.markAllNotificationsRead
  );
  const unread = notifications.filter((n) => !n.read).length;

  useFocusEffect(
    useCallback(() => {
      (async () => {
        try {
          const rows = (await api.getNotifications()) as any[];
          if (Array.isArray(rows)) {
            setNotifications(
              rows.map((n) => ({
                id: n.id,
                title: n.title,
                body: n.body,
                createdAt: n.createdAt,
                read: !!n.read,
                screen: n.screen,
                offerId: n.offerId,
              }))
            );
          }
        } catch {
          // keep local inbox
        }
      })();
    }, [setNotifications])
  );

  const onMarkOne = async (id: string) => {
    markNotificationRead(id);
    try {
      await api.markNotificationRead(id);
    } catch {
      // offline
    }
  };

  const onMarkAll = async () => {
    markAllNotificationsRead();
    try {
      await api.markAllNotificationsRead();
    } catch {
      // offline
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable style={styles.back} onPress={() => router.back()}>
          <Feather
            name="chevron-left"
            size={22}
            color={theme.colors.textPrimary}
          />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.title}>Notifications</Text>
          <Text style={styles.sub}>
            {unread > 0 ? `${unread} unread` : 'You are all caught up'}
          </Text>
        </View>
        {unread > 0 ? (
          <Pressable onPress={onMarkAll} hitSlop={8}>
            <Text style={styles.markAll}>Mark all</Text>
          </Pressable>
        ) : (
          <View style={{ width: 64 }} />
        )}
      </View>

      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <Card style={styles.empty}>
            <Feather name="bell-off" size={28} color={theme.colors.textMuted} />
            <Text style={styles.emptyTitle}>No notifications yet</Text>
            <Text style={styles.emptySub}>
              Missed-opportunity alerts and offer updates will show up here.
            </Text>
          </Card>
        }
        renderItem={({ item, index }) => (
          <FadeIn delay={40 + index * 35}>
            <Pressable
              onPress={() => {
                onMarkOne(item.id);
                openNotification(item);
              }}
              style={({ pressed }) => pressed && styles.pressed}
            >
              <Card style={[styles.row, !item.read && styles.rowUnread]}>
                <View
                  style={[
                    styles.iconWrap,
                    !item.read ? styles.iconUnread : styles.iconRead,
                  ]}
                >
                  <Feather
                    name={
                      item.screen === 'savings'
                        ? 'trending-up'
                        : item.screen === 'radar'
                          ? 'radio'
                          : item.screen === 'offer'
                            ? 'map-pin'
                            : 'bell'
                    }
                    size={16}
                    color={
                      !item.read ? theme.colors.navy : theme.colors.textMuted
                    }
                  />
                </View>
                <View style={styles.body}>
                  <View style={styles.rowTop}>
                    <Text style={styles.rowTitle} numberOfLines={1}>
                      {item.title}
                    </Text>
                    {!item.read ? <View style={styles.dot} /> : null}
                  </View>
                  <Text style={styles.rowBody} numberOfLines={2}>
                    {item.body}
                  </Text>
                  <Text style={styles.time}>{item.createdAt}</Text>
                </View>
                <Feather
                  name="chevron-right"
                  size={16}
                  color={theme.colors.textMuted}
                />
              </Card>
            </Pressable>
          </FadeIn>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing[16],
    paddingVertical: theme.spacing[8],
    gap: theme.spacing[8],
  },
  back: {
    width: 42,
    height: 42,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.card,
  },
  headerText: { flex: 1 },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  sub: { ...theme.typography.caption, marginTop: 2 },
  markAll: {
    color: theme.colors.blue,
    fontWeight: '700',
    fontSize: 13,
  },
  list: {
    padding: theme.spacing[16],
    paddingBottom: theme.spacing[32],
  },
  pressed: { opacity: 0.92, transform: [{ scale: 0.99 }] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[12],
  },
  rowUnread: {
    borderColor: theme.colors.navy,
    backgroundColor: theme.colors.softBlue,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconUnread: { backgroundColor: theme.colors.surface },
  iconRead: { backgroundColor: theme.colors.softGray },
  body: { flex: 1 },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.red,
  },
  rowBody: {
    ...theme.typography.caption,
    marginTop: 4,
    lineHeight: 17,
    color: theme.colors.textSecondary,
  },
  time: {
    ...theme.typography.caption,
    marginTop: 6,
    fontWeight: '600',
    color: theme.colors.textMuted,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 36,
    gap: 8,
  },
  emptyTitle: {
    fontWeight: '800',
    fontSize: 16,
    color: theme.colors.textPrimary,
    marginTop: 8,
  },
  emptySub: {
    ...theme.typography.subtitle,
    textAlign: 'center',
    lineHeight: 20,
  },
});
