import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  RefreshControl, ActivityIndicator, TouchableOpacity
} from 'react-native';
import { getToken } from '../../constants/storage';
import { getNotifications, markNotificationRead } from '../../services/api';
import { colors } from '../../constants/colors';

const getNotifEmoji = (title) => {
  if (title?.includes('Approved')) return '✅';
  if (title?.includes('Rejected')) return '❌';
  if (title?.includes('Correction') || title?.includes('Sent Back')) return '🔄';
  if (title?.includes('Scheme')) return '🌾';
  if (title?.includes('Submitted')) return '📤';
  if (title?.includes('AI')) return '🤖';
  return '🔔';
};

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    try {
      const token = await getToken();
      const res = await getNotifications(token);
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unread_count || 0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleMarkRead = async (id) => {
    try {
      const token = await getToken();
      await markNotificationRead(token, id);
      setNotifications(prev =>
        prev.map(n => n.id === id ? { ...n, is_read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => {
          setRefreshing(true);
          loadNotifications();
        }} />
      }
    >
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Notifications</Text>
          {unreadCount > 0 && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadText}>{unreadCount} unread</Text>
            </View>
          )}
        </View>

        {notifications.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyEmoji}>🔔</Text>
            <Text style={styles.emptyText}>No notifications yet</Text>
          </View>
        ) : (
          notifications.map((notif) => (
            <TouchableOpacity
              key={notif.id}
              style={[styles.notifCard, !notif.is_read && styles.unreadCard]}
              onPress={() => !notif.is_read && handleMarkRead(notif.id)}
            >
              <View style={styles.notifIcon}>
                <Text style={styles.notifEmoji}>{getNotifEmoji(notif.title)}</Text>
              </View>
              <View style={styles.notifContent}>
                <View style={styles.notifHeader}>
                  <Text style={styles.notifTitle}>{notif.title}</Text>
                  {!notif.is_read && <View style={styles.blueDot} />}
                </View>
                <Text style={styles.notifMessage}>{notif.message}</Text>
                <Text style={styles.notifTime}>
                  {new Date(notif.created_at).toLocaleString('en-IN')}
                </Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  section: { padding: 16 },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 12
  },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
  unreadBadge: {
    backgroundColor: colors.primary, borderRadius: 10,
    paddingHorizontal: 8, paddingVertical: 2
  },
  unreadText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  emptyCard: {
    backgroundColor: '#fff', borderRadius: 12,
    padding: 40, alignItems: 'center'
  },
  emptyEmoji: { fontSize: 40, marginBottom: 8 },
  emptyText: { color: colors.textLight },
  notifCard: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14,
    marginBottom: 8, flexDirection: 'row', gap: 12,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1
  },
  unreadCard: { backgroundColor: '#eff6ff' },
  notifIcon: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center', alignItems: 'center'
  },
  notifEmoji: { fontSize: 20 },
  notifContent: { flex: 1 },
  notifHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  notifTitle: { fontSize: 13, fontWeight: '600', color: colors.text, flex: 1 },
  blueDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#3b82f6' },
  notifMessage: { fontSize: 12, color: colors.textLight, lineHeight: 18, marginBottom: 4 },
  notifTime: { fontSize: 10, color: '#94a3b8' },
});
