import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, RefreshControl, Alert
} from 'react-native';
import { router } from 'expo-router';
import { getToken, getFarmer, clearStorage } from '../../constants/storage';
import { getFarmerProfile, getMyApplications } from '../../services/api';
import { colors } from '../../constants/colors';

export default function Home() {
  const [farmer, setFarmer] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const token = await getToken();
      const savedFarmer = await getFarmer();
      setFarmer(savedFarmer);

      const appsRes = await getMyApplications(token);
      setApplications(appsRes.data.applications || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleLogout = async () => {
    Alert.alert('Logout', 'Are you sure?', [
      { text: 'Cancel' },
      {
        text: 'Logout',
        onPress: async () => {
          await clearStorage();
          router.replace('/(auth)/login');
        }
      }
    ]);
  };

  const getStatusColor = (status) => {
    const map = {
      SUBMITTED: '#3498db',
      UNDER_DISTRICT_REVIEW: '#e67e22',
      APPROVED: '#27ae60',
      REJECTED: '#e74c3c',
      SENT_BACK: '#f39c12',
      FUND_PENDING: '#9b59b6',
      FUND_DISBURSED: '#27ae60',
    };
    return map[status] || '#95a5a6';
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => {
          setRefreshing(true);
          loadData();
        }} />
      }
    >
      {/* Header Card */}
      <View style={styles.headerCard}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.greeting}>नमस्कार 🙏</Text>
            <Text style={styles.farmerName}>
              {farmer?.profiles?.full_name || farmer?.farmer_id || 'Farmer'}
            </Text>
            <Text style={styles.farmerId}>ID: {farmer?.farmer_id}</Text>
          </View>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>

        {/* Quick stats */}
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{applications.length}</Text>
            <Text style={styles.statLabel}>Applications</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>
              {applications.filter(a => a.status === 'APPROVED').length}
            </Text>
            <Text style={styles.statLabel}>Approved</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>
              {applications.filter(a => a.status === 'SUBMITTED' || a.status === 'UNDER_DISTRICT_REVIEW').length}
            </Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
        </View>
      </View>

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/(tabs)/schemes')}
          >
            <Text style={styles.actionEmoji}>🌱</Text>
            <Text style={styles.actionLabel}>Apply Scheme</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/(tabs)/applications')}
          >
            <Text style={styles.actionEmoji}>📄</Text>
            <Text style={styles.actionLabel}>My Applications</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/(tabs)/notifications')}
          >
            <Text style={styles.actionEmoji}>🔔</Text>
            <Text style={styles.actionLabel}>Notifications</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Recent Applications */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Applications</Text>
        {applications.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyEmoji}>📭</Text>
            <Text style={styles.emptyText}>No applications yet</Text>
            <TouchableOpacity
              style={styles.applyBtn}
              onPress={() => router.push('/(tabs)/schemes')}
            >
              <Text style={styles.applyBtnText}>Apply for a scheme</Text>
            </TouchableOpacity>
          </View>
        ) : (
          applications.slice(0, 3).map((app) => (
            <View key={app.id} style={styles.appCard}>
              <View style={styles.appCardLeft}>
                <Text style={styles.appNumber}>{app.application_number}</Text>
                <Text style={styles.appScheme}>{app.schemes?.scheme_name}</Text>
                <Text style={styles.appDate}>
                  {new Date(app.created_at).toLocaleDateString('en-IN')}
                </Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(app.status) + '20' }]}>
                <Text style={[styles.statusText, { color: getStatusColor(app.status) }]}>
                  {app.status?.replace(/_/g, ' ')}
                </Text>
              </View>
            </View>
          ))
        )}
      </View>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  headerCard: {
    backgroundColor: colors.primary,
    padding: 20,
    paddingTop: 40,
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
  greeting: { color: '#a9cce3', fontSize: 14 },
  farmerName: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  farmerId: { color: '#a9cce3', fontSize: 12 },
  logoutBtn: { backgroundColor: 'rgba(255,255,255,0.2)', padding: 8, borderRadius: 8 },
  logoutText: { color: '#fff', fontSize: 12 },
  statsRow: { flexDirection: 'row', gap: 10 },
  statBox: {
    flex: 1, backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 10, padding: 12, alignItems: 'center'
  },
  statNum: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
  statLabel: { color: '#a9cce3', fontSize: 11 },
  section: { padding: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: colors.text, marginBottom: 12 },
  actionsRow: { flexDirection: 'row', gap: 10 },
  actionCard: {
    flex: 1, backgroundColor: '#fff', borderRadius: 12,
    padding: 16, alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 2
  },
  actionEmoji: { fontSize: 28, marginBottom: 6 },
  actionLabel: { fontSize: 11, color: colors.text, textAlign: 'center', fontWeight: '500' },
  emptyCard: {
    backgroundColor: '#fff', borderRadius: 12, padding: 24,
    alignItems: 'center',
  },
  emptyEmoji: { fontSize: 40, marginBottom: 8 },
  emptyText: { color: colors.textLight, marginBottom: 12 },
  applyBtn: { backgroundColor: colors.primary, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 8 },
  applyBtnText: { color: '#fff', fontSize: 13 },
  appCard: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14,
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 8,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1
  },
  appCardLeft: { flex: 1 },
  appNumber: { fontSize: 12, fontWeight: '600', color: colors.text, fontFamily: 'monospace' },
  appScheme: { fontSize: 13, color: colors.textLight, marginTop: 2 },
  appDate: { fontSize: 11, color: '#94a3b8', marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusText: { fontSize: 10, fontWeight: '600' },
});