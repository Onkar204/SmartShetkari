import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, RefreshControl, Alert,
  ActivityIndicator, Modal
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { getToken } from '../../constants/storage';
import {
  getEligibleSchemes,
  getRequiredDocuments,
  uploadDocument,
  applyForScheme
} from '../../services/api';
import { colors } from '../../constants/colors';

export default function Schemes() {
  const [eligibleSchemes, setEligibleSchemes] = useState([]);
  const [rejectedSchemes, setRejectedSchemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Application modal state
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedScheme, setSelectedScheme] = useState(null);
  const [requiredDocs, setRequiredDocs] = useState([]);
  const [uploadedDocs, setUploadedDocs] = useState({});
  const [applicationId, setApplicationId] = useState(null);
  const [step, setStep] = useState('docs'); // 'docs' | 'submitting' | 'done'
  const [uploadingDoc, setUploadingDoc] = useState(null);

  useEffect(() => {
    loadSchemes();
  }, []);

  const loadSchemes = async () => {
    try {
      const token = await getToken();
      const res = await getEligibleSchemes(token);
      setEligibleSchemes(res.data.eligible_schemes || []);
      setRejectedSchemes(res.data.rejected_schemes || []);
    } catch (err) {
      Alert.alert('Error', 'Failed to load schemes');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleSelectScheme = async (scheme) => {
    try {
      setSelectedScheme(scheme);
      setUploadedDocs({});
      setApplicationId(null);
      setStep('docs');

      const token = await getToken();

      // Step 1: Create application first
      const appRes = await applyForScheme(token, scheme.scheme_id);
      if (!appRes.data.success) {
        Alert.alert('Error', appRes.data.message);
        return;
      }
      setApplicationId(appRes.data.application.id);

      // Step 2: Fetch required documents
      const docsRes = await getRequiredDocuments(token, scheme.scheme_id);
      setRequiredDocs(docsRes.data.documents || []);

      setModalVisible(true);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to start application');
    }
  };

  const handleUploadDocument = async (doc) => {
    try {
      // Pick document
      const result = await DocumentPicker.getDocumentAsync({
        type: ['image/*', 'application/pdf'],
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      const file = result.assets[0];
      setUploadingDoc(doc.document_code);

      const token = await getToken();

      // Create form data
      const formData = new FormData();
      formData.append('file', {
        uri: file.uri,
        name: file.name,
        type: file.mimeType || 'image/jpeg',
      });
      formData.append('application_id', applicationId);
      formData.append('document_code', doc.document_code);
      formData.append('required_document_id', doc.id);

      // Upload with OCR
      const uploadRes = await uploadDocument(
        token,
        formData,
        doc.document_code
      );

      if (uploadRes.data.success) {
        const ocrData = uploadRes.data.ocr_result?.extracted_fields || {};

        // Cross-check OCR data
        const warnings = [];

        if (doc.document_code === 'LAND_DOC' && ocrData.land_area) {
          const ocrLand = parseFloat(ocrData.land_area);
          const schemeLand = selectedScheme.max_subsidy;
          console.log('OCR Land:', ocrLand);
          if (ocrLand > 5) {
            warnings.push(`OCR detected land area: ${ocrData.land_area} — please verify`);
          }
        }

        setUploadedDocs(prev => ({
          ...prev,
          [doc.document_code]: {
            uploaded: true,
            ocr_data: ocrData,
            warnings
          }
        }));

        if (warnings.length > 0) {
          Alert.alert(
            'Document uploaded ✅',
            `OCR extracted:\n${Object.entries(ocrData).map(([k, v]) => `${k}: ${v}`).join('\n')}\n\n⚠️ ${warnings.join('\n')}`
          );
        } else {
          Alert.alert(
            'Document uploaded ✅',
            ocrData && Object.keys(ocrData).length > 0
              ? `OCR extracted:\n${Object.entries(ocrData).map(([k, v]) => `${k}: ${v}`).join('\n')}`
              : 'Document uploaded successfully'
          );
        }
      }
    } catch (err) {
      Alert.alert('Upload failed', err.response?.data?.message || err.message);
    } finally {
      setUploadingDoc(null);
    }
  };

  const allMandatoryUploaded = () => {
    const mandatory = requiredDocs.filter(d => d.mandatory);
    return mandatory.every(d => uploadedDocs[d.document_code]?.uploaded);
  };

  const handleSubmitApplication = () => {
    if (!allMandatoryUploaded()) {
      Alert.alert('Missing documents', 'Please upload all mandatory documents before submitting');
      return;
    }
    setStep('done');
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Checking eligibility...</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={styles.container}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => {
            setRefreshing(true);
            loadSchemes();
          }} />
        }
      >
        {/* Eligible Schemes */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>✅ Eligible Schemes</Text>
            <Text style={styles.sectionCount}>{eligibleSchemes.length}</Text>
          </View>

          {eligibleSchemes.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No eligible schemes found</Text>
            </View>
          ) : (
            eligibleSchemes.map((scheme) => (
              <View key={scheme.scheme_id} style={styles.schemeCard}>
                <View style={styles.schemeHeader}>
                  <Text style={styles.schemeName}>{scheme.scheme_name}</Text>
                  <Text style={styles.subsidyBadge}>{scheme.subsidy}% subsidy</Text>
                </View>
                <Text style={styles.maxSubsidy}>
                  Max subsidy: ₹{scheme.max_subsidy?.toLocaleString()}
                </Text>
                <TouchableOpacity
                  style={styles.applyBtn}
                  onPress={() => handleSelectScheme(scheme)}
                >
                  <Text style={styles.applyBtnText}>Apply Now →</Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>

        {/* Not Eligible */}
        {rejectedSchemes.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitleGray}>❌ Not Eligible</Text>
              <Text style={styles.sectionCount}>{rejectedSchemes.length}</Text>
            </View>
            {rejectedSchemes.map((scheme) => (
              <View key={scheme.scheme_id} style={styles.rejectedCard}>
                <Text style={styles.rejectedName}>{scheme.scheme_name}</Text>
                {scheme.reasons?.map((reason, i) => (
                  <Text key={i} style={styles.reason}>• {reason}</Text>
                ))}
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Document Upload Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          {/* Modal Header */}
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Text style={styles.modalClose}>✕</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>{selectedScheme?.scheme_name}</Text>
            <View style={{ width: 24 }} />
          </View>

          {step === 'done' ? (
            // Success screen
            <View style={styles.successContainer}>
              <Text style={styles.successEmoji}>🎉</Text>
              <Text style={styles.successTitle}>Application Submitted!</Text>
              <Text style={styles.successText}>
                Your application has been submitted successfully. Our AI system will review it and assign it to the concerned officer.
              </Text>
              <TouchableOpacity
                style={styles.doneBtn}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.doneBtnText}>Done</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <ScrollView style={styles.modalBody}>

              {/* Eligibility reminder */}
              <View style={styles.eligibilityBox}>
                <Text style={styles.eligibilityTitle}>✅ You are eligible for this scheme</Text>
                <Text style={styles.eligibilityText}>
                  Subsidy: {selectedScheme?.subsidy}% | Max: ₹{selectedScheme?.max_subsidy?.toLocaleString()}
                </Text>
              </View>

              {/* Document upload section */}
              <Text style={styles.docsTitle}>Upload Required Documents</Text>
              <Text style={styles.docsSubtitle}>
                OCR will automatically extract information from your documents
              </Text>

              {requiredDocs.map((doc) => {
                const isUploaded = uploadedDocs[doc.document_code]?.uploaded;
                const isUploading = uploadingDoc === doc.document_code;
                const ocrData = uploadedDocs[doc.document_code]?.ocr_data;
                const warnings = uploadedDocs[doc.document_code]?.warnings || [];

                return (
                  <View key={doc.id} style={[
                    styles.docCard,
                    isUploaded && styles.docCardUploaded
                  ]}>
                    <View style={styles.docCardHeader}>
                      <View style={styles.docInfo}>
                        <Text style={styles.docName}>{doc.document_name}</Text>
                        <Text style={styles.docFormats}>
                          {doc.allowed_file_types?.join(', ').toUpperCase()} • Max {doc.max_file_size_mb}MB
                        </Text>
                        {doc.mandatory && (
                          <Text style={styles.mandatory}>* Required</Text>
                        )}
                      </View>
                      <TouchableOpacity
                        style={[
                          styles.uploadBtn,
                          isUploaded && styles.uploadBtnDone,
                          isUploading && styles.uploadBtnLoading
                        ]}
                        onPress={() => handleUploadDocument(doc)}
                        disabled={isUploading}
                      >
                        {isUploading ? (
                          <ActivityIndicator size="small" color="#fff" />
                        ) : (
                          <Text style={styles.uploadBtnText}>
                            {isUploaded ? '✓ Uploaded' : '↑ Upload'}
                          </Text>
                        )}
                      </TouchableOpacity>
                    </View>

                    {/* OCR extracted data */}
                    {isUploaded && ocrData && Object.keys(ocrData).length > 0 && (
                      <View style={styles.ocrBox}>
                        <Text style={styles.ocrTitle}>🤖 OCR Extracted:</Text>
                        {Object.entries(ocrData).map(([key, val]) => (
                          <Text key={key} style={styles.ocrField}>
                            {key.replace(/_/g, ' ')}: <Text style={styles.ocrValue}>{val}</Text>
                          </Text>
                        ))}
                      </View>
                    )}

                    {/* Warnings */}
                    {warnings.map((w, i) => (
                      <View key={i} style={styles.warningBox}>
                        <Text style={styles.warningText}>⚠️ {w}</Text>
                      </View>
                    ))}
                  </View>
                );
              })}

              {/* Progress */}
              <View style={styles.progressBox}>
                <Text style={styles.progressText}>
                  {Object.keys(uploadedDocs).length} of {requiredDocs.length} documents uploaded
                </Text>
                <View style={styles.progressBar}>
                  <View style={[
                    styles.progressFill,
                    {
                      width: `${requiredDocs.length > 0
                        ? (Object.keys(uploadedDocs).length / requiredDocs.length) * 100
                        : 0}%`
                    }
                  ]} />
                </View>
              </View>

              {/* Submit button */}
              <TouchableOpacity
                style={[
                  styles.submitBtn,
                  !allMandatoryUploaded() && styles.submitBtnDisabled
                ]}
                onPress={handleSubmitApplication}
                disabled={!allMandatoryUploaded()}
              >
                <Text style={styles.submitBtnText}>
                  {allMandatoryUploaded()
                    ? '✅ Submit Application'
                    : `Upload ${requiredDocs.filter(d => d.mandatory && !uploadedDocs[d.document_code]?.uploaded).length} more document(s)`
                  }
                </Text>
              </TouchableOpacity>

              <View style={{ height: 40 }} />
            </ScrollView>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, color: colors.textLight },
  section: { padding: 16 },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 12
  },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
  sectionTitleGray: { fontSize: 16, fontWeight: '600', color: colors.textLight },
  sectionCount: {
    backgroundColor: colors.primary, color: '#fff',
    fontSize: 12, fontWeight: '600',
    paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10
  },
  schemeCard: {
    backgroundColor: '#fff', borderRadius: 12, padding: 16,
    marginBottom: 10, borderLeftWidth: 4, borderLeftColor: colors.success,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 2
  },
  schemeHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 6
  },
  schemeName: { fontSize: 15, fontWeight: '600', color: colors.text, flex: 1 },
  subsidyBadge: {
    backgroundColor: '#e8f5e9', color: colors.success,
    fontSize: 12, fontWeight: '600',
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8
  },
  maxSubsidy: { fontSize: 12, color: colors.textLight, marginBottom: 12 },
  applyBtn: {
    backgroundColor: colors.primary, borderRadius: 8,
    padding: 12, alignItems: 'center'
  },
  applyBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  rejectedCard: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14,
    marginBottom: 8, borderLeftWidth: 4, borderLeftColor: colors.danger,
  },
  rejectedName: { fontSize: 14, fontWeight: '600', color: colors.textLight, marginBottom: 6 },
  reason: { fontSize: 12, color: colors.danger, marginBottom: 2 },
  emptyCard: {
    backgroundColor: '#fff', borderRadius: 12,
    padding: 20, alignItems: 'center'
  },
  emptyText: { color: colors.textLight },

  // Modal styles
  modalContainer: { flex: 1, backgroundColor: colors.background },
  modalHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: colors.primary, padding: 16, paddingTop: 50
  },
  modalClose: { color: '#fff', fontSize: 18 },
  modalTitle: { color: '#fff', fontSize: 16, fontWeight: '600', flex: 1, textAlign: 'center' },
  modalBody: { flex: 1, padding: 16 },

  eligibilityBox: {
    backgroundColor: '#e8f5e9', borderRadius: 10, padding: 12, marginBottom: 16
  },
  eligibilityTitle: { fontSize: 13, fontWeight: '600', color: colors.success, marginBottom: 2 },
  eligibilityText: { fontSize: 12, color: '#388e3c' },

  docsTitle: { fontSize: 15, fontWeight: '600', color: colors.text, marginBottom: 4 },
  docsSubtitle: { fontSize: 12, color: colors.textLight, marginBottom: 14 },

  docCard: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14,
    marginBottom: 10, borderWidth: 1, borderColor: colors.border
  },
  docCardUploaded: { borderColor: colors.success, borderWidth: 1.5 },
  docCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  docInfo: { flex: 1 },
  docName: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 2 },
  docFormats: { fontSize: 11, color: colors.textLight },
  mandatory: { fontSize: 11, color: colors.danger, marginTop: 2 },
  uploadBtn: {
    backgroundColor: colors.primary, borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 8, marginLeft: 8
  },
  uploadBtnDone: { backgroundColor: colors.success },
  uploadBtnLoading: { backgroundColor: colors.textLight },
  uploadBtnText: { color: '#fff', fontSize: 12, fontWeight: '600' },

  ocrBox: {
    backgroundColor: '#f0f9ff', borderRadius: 8, padding: 10, marginTop: 10
  },
  ocrTitle: { fontSize: 11, fontWeight: '600', color: '#0369a1', marginBottom: 4 },
  ocrField: { fontSize: 11, color: '#374151', marginBottom: 2 },
  ocrValue: { fontWeight: '600', color: '#1e40af' },

  warningBox: {
    backgroundColor: '#fff7ed', borderRadius: 8, padding: 8, marginTop: 6
  },
  warningText: { fontSize: 11, color: '#c2410c' },

  progressBox: { marginTop: 16, marginBottom: 12 },
  progressText: { fontSize: 12, color: colors.textLight, marginBottom: 6 },
  progressBar: {
    height: 6, backgroundColor: '#e2e8f0', borderRadius: 3, overflow: 'hidden'
  },
  progressFill: { height: 6, backgroundColor: colors.primary, borderRadius: 3 },

  submitBtn: {
    backgroundColor: colors.success, borderRadius: 12,
    padding: 16, alignItems: 'center', marginTop: 8
  },
  submitBtnDisabled: { backgroundColor: '#94a3b8' },
  submitBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },

  successContainer: {
    flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32
  },
  successEmoji: { fontSize: 64, marginBottom: 16 },
  successTitle: { fontSize: 22, fontWeight: 'bold', color: colors.text, marginBottom: 12 },
  successText: {
    fontSize: 14, color: colors.textLight, textAlign: 'center', lineHeight: 22, marginBottom: 32
  },
  doneBtn: {
    backgroundColor: colors.primary, borderRadius: 12,
    paddingHorizontal: 40, paddingVertical: 14
  },
  doneBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});