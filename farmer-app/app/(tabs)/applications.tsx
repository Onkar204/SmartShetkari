import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  RefreshControl, ActivityIndicator, TouchableOpacity
} from 'react-native';
import { getToken } from '../../constants/storage';
import { getMyApplications } from '../../services/api';
import { colors } from '../../constants/colors';

const getStatusColor = (status) => {
  const map = {
    SUBMITTED: '#3498db',
    AI_VALIDATED: '#9b59b6',
    UNDER_TALUKA_REVIEW: '#e67e22',
    UNDER_DISTRICT_REVIEW: '#e67e22',
    SENT_BACK: '#f39c12',
    RE_SUBMITTED: '#3498db',
    APPROVED: '#27ae60',
    REJECTED: '#e74c3c',
    FUND_PENDING: '#9b59b6',
    FUND_DISBURSED: '#27ae60',
  };
  return map[status] || '#95a5a6';
};

const getStatusEmoji = (status) => {
  const map = {
    SUBMITTED: '📤',
    AI_VALIDATED: '🤖',
    UNDER_TALUKA_REVIEW: '👨‍💼',
    UNDER_DISTRICT_REVIEW: '🏛️',
    SENT_BACK: '🔄',
    RE_SUBMITTED: '📤',
    APPROVED: '✅',
    REJECTED: '❌',
    FUND_PENDING: '💰',
    FUND_DISBURSED: '🎉',
  };
  return map[status] || '📄';
};

export default function Applications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    loadApplications();
  }, []);

  const loadApplications = async () => {
    try {
      const token = await getToken();
      const res = await getMyApplications(token);
      setApplications(res.data.applications || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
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
          loadApplications();
        }} />
      }
    >
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>My Applications ({applications.length})</Text>

        {applications.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyEmoji}>📭</Text>
            <Text style={styles.emptyText}>No applications yet</Text>
          </View>
        ) : (
          applications.map((app) => (
            <TouchableOpacity
              key={app.id}
              style={styles.appCard}
              onPress={() => setSelected(selected === app.id ? null : app.id)}
            >
              {/* Card Header */}
              <View style={styles.cardHeader}>
                <View style={styles.cardLeft}>
                  <Text style={styles.appNumber}>{app.application_number}</Text>
                  <Text style={styles.schemeName}>{app.schemes?.scheme_name}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(app.status) + '20' }]}>
                  <Text style={{ fontSize: 16 }}>{getStatusEmoji(app.status)}</Text>
                  <Text style={[styles.statusText, { color: getStatusColor(app.status) }]}>
                    {app.status?.replace(/_/g, ' ')}
                  </Text>
                </View>
              </View>

              {/* Expanded Details */}
              {selected === app.id && (
                <View style={styles.details}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Date submitted</Text>
                    <Text style={styles.detailValue}>
                      {new Date(app.created_at).toLocaleDateString('en-IN')}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Documents</Text>
                    <Text style={styles.detailValue}>
                      {app.application_documents?.length || 0} uploaded
                    </Text>
                  </View>
                  {app.ai_analysis?.[0] && (
                    <>
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>AI Decision</Text>
                        <Text style={[styles.detailValue, {
                          color: app.ai_analysis[0].ai_decision === 'RECOMMENDED_APPROVE'
                            ? colors.success : colors.danger
                        }]}>
                          {app.ai_analysis[0].ai_decision?.replace(/_/g, ' ')}
                        </Text>
                      </View>
                      <View style={styles.aiSummary}>
                        <Text style={styles.aiSummaryText}>
                          {app.ai_analysis[0].ai_summary}
                        </Text>
                      </View>
                    </>
                  )}
                  {app.status === 'SENT_BACK' && (
                    <View style={styles.sentBackAlert}>
                      <Text style={styles.sentBackText}>
                        ⚠️ Action required — check officer remarks and resubmit
                      </Text>
                    </View>
                  )}
                  {app.status === 'APPROVED' && (
                    <View style={styles.approvedAlert}>
                      <Text style={styles.approvedText}>
                        🎉 Congratulations! Your application has been approved.
                      </Text>
                    </View>
                  )}
                </View>
              )}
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
  sectionTitle: { fontSize: 16, fontWeight: '600', color: colors.text, marginBottom: 12 },
  emptyCard: {
    backgroundColor: '#fff', borderRadius: 12,
    padding: 40, alignItems: 'center'
  },
  emptyEmoji: { fontSize: 40, marginBottom: 8 },
  emptyText: { color: colors.textLight },
  appCard: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14,
    marginBottom: 10,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 2
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardLeft: { flex: 1 },
  appNumber: { fontSize: 12, fontWeight: '600', color: colors.text, fontFamily: 'monospace' },
  schemeName: { fontSize: 13, color: colors.textLight, marginTop: 2 },
  statusBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8
  },
  statusText: { fontSize: 10, fontWeight: '600' },
  details: { marginTop: 12, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  detailLabel: { fontSize: 12, color: colors.textLight },
  detailValue: { fontSize: 12, fontWeight: '500', color: colors.text },
  aiSummary: {
    backgroundColor: '#f0f9ff', borderRadius: 8, padding: 10, marginTop: 4
  },
  aiSummaryText: { fontSize: 12, color: '#0369a1', lineHeight: 18 },
  sentBackAlert: {
    backgroundColor: '#fff7ed', borderRadius: 8, padding: 10, marginTop: 8
  },
  sentBackText: { fontSize: 12, color: '#c2410c' },
  approvedAlert: {
    backgroundColor: '#f0fdf4', borderRadius: 8, padding: 10, marginTop: 8
  },
  approvedText: { fontSize: 12, color: '#15803d' },
});

