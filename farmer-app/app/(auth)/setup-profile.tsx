import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, Alert, ActivityIndicator
} from 'react-native';
import { router } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { getToken, saveFarmer } from '../../constants/storage';
import { colors } from '../../constants/colors';
import api from '../../services/api';

export default function SetupProfile() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [ocrLoading, setOcrLoading] = useState(false);

  const [fullName, setFullName] = useState('');
  const [aadhaar, setAadhaar] = useState('');
  const [category, setCategory] = useState('');
  const [gender, setGender] = useState('');

  const [landArea, setLandArea] = useState('');
  const [surveyNumber, setSurveyNumber] = useState('');
  const [gutNumber, setGutNumber] = useState('');
  const [waterSource, setWaterSource] = useState(false);

  const categories = ['SC', 'ST', 'OBC', 'Open'];
  const genders = ['Male', 'Female', 'Other'];

  const handleUploadAadhaar = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['image/*', 'application/pdf'],
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      setOcrLoading(true);
      const file = result.assets[0];
      const token = await getToken();

      const formData = new FormData();
      formData.append('file', {
        uri: file.uri,
        name: file.name || 'aadhaar.jpg',
        type: file.mimeType || 'image/jpeg',
      });

      const uploadRes = await api.post(
        '/documents/upload-ocr?document_code=AADHAAR',
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data',
          },
          timeout: 120000,
        }
      );

      console.log('FULL RESPONSE:', JSON.stringify(uploadRes.data));
      console.log('OCR RESULT:', JSON.stringify(uploadRes.data?.ocr_result));
      console.log('FIELDS:', JSON.stringify(uploadRes.data?.ocr_result?.extracted_fields));

      const fields = uploadRes.data?.ocr_result?.extracted_fields || {};

      console.log('NAME:', fields.name);
      console.log('AADHAAR:', fields.aadhaar_number);
      console.log('GENDER:', fields.gender);

      if (fields.name) setFullName(fields.name);
      if (fields.aadhaar_number) setAadhaar(fields.aadhaar_number);
      if (fields.gender) setGender(fields.gender);

      const extracted = Object.keys(fields).length > 0
        ? Object.entries(fields).map(([k, v]) => `${k.replace(/_/g, ' ')}: ${v}`).join('\n')
        : 'No data extracted — please fill manually';

      Alert.alert('✅ Aadhaar scanned', extracted);

    } catch (err) {
      console.log('AADHAAR OCR ERROR:', err.response?.data || err.message);
      Alert.alert('OCR failed', 'Please fill details manually');
    } finally {
      setOcrLoading(false);
    }
  };

  const handleUploadLandDoc = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['image/*', 'application/pdf'],
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      setOcrLoading(true);
      const file = result.assets[0];
      const token = await getToken();

      const formData = new FormData();
      formData.append('file', {
        uri: file.uri,
        name: file.name || 'land_doc.jpg',
        type: file.mimeType || 'image/jpeg',
      });

      const uploadRes = await api.post(
        '/documents/upload-ocr?document_code=LAND_DOC',
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data',
          },
          timeout: 120000,
        }
      );

      console.log('FULL RESPONSE:', JSON.stringify(uploadRes.data));
      console.log('FIELDS:', JSON.stringify(uploadRes.data?.ocr_result?.extracted_fields));

      const fields = uploadRes.data?.ocr_result?.extracted_fields || {};

      console.log('LAND AREA:', fields.land_area);
      console.log('SURVEY:', fields.survey_number);

      if (fields.land_area) setLandArea(fields.land_area.toString());
      if (fields.survey_number) setSurveyNumber(fields.survey_number);
      if (fields.gut_number) setGutNumber(fields.gut_number);
      if (fields.water_source) setWaterSource(true);

      const extracted = Object.keys(fields).length > 0
        ? Object.entries(fields).map(([k, v]) => `${k.replace(/_/g, ' ')}: ${v}`).join('\n')
        : 'No data extracted — please fill manually';

      Alert.alert('✅ 7/12 scanned', extracted);

    } catch (err) {
      console.log('LAND OCR ERROR:', err.response?.data || err.message);
      Alert.alert('OCR failed', 'Please fill details manually');
    } finally {
      setOcrLoading(false);
    }
  };

  const handleSavePersonalInfo = async () => {
    if (!fullName.trim()) {
      Alert.alert('Error', 'Please enter your full name');
      return;
    }
    if (!aadhaar.trim() || aadhaar.length < 12) {
      Alert.alert('Error', 'Please enter valid 12-digit Aadhaar number');
      return;
    }
    if (!category) {
      Alert.alert('Error', 'Please select your category');
      return;
    }
    if (!gender) {
      Alert.alert('Error', 'Please select your gender');
      return;
    }
    setStep(2);
  };

  const handleSaveProfile = async () => {
    if (!landArea || parseFloat(landArea) <= 0) {
      Alert.alert('Error', 'Please enter valid land area');
      return;
    }

    try {
      setLoading(true);
      const token = await getToken();

      const res = await api.put(
        '/farmers/profile/setup',
        {
          full_name: fullName,
          aadhaar_number: aadhaar,
          category,
          gender,
          land_area: parseFloat(landArea),
          survey_number: surveyNumber,
          gut_number: gutNumber,
          water_source: waterSource,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 30000,
        }
      );

      if (res.data.success) {
        await saveFarmer(res.data.farmer);
        Alert.alert(
          'Profile Complete! ✅',
          'Your profile has been set up successfully.',
          [{ text: 'Continue', onPress: () => router.replace('/(tabs)/home') }]
        );
      }
    } catch (err) {
      console.log('SAVE ERROR:', err.response?.data || err.message);
      Alert.alert('Error', err.response?.data?.message || 'Failed to save profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Complete Your Profile</Text>
        <Text style={styles.headerSubtitle}>
          Step {step} of 2 — {step === 1 ? 'Personal Information' : 'Land Details'}
        </Text>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: step === 1 ? '50%' : '100%' }]} />
        </View>
      </View>

      <View style={styles.body}>
        {step === 1 ? (
          <>
            <TouchableOpacity
              style={styles.ocrBtn}
              onPress={handleUploadAadhaar}
              disabled={ocrLoading}
            >
              {ocrLoading ? (
                <ActivityIndicator color={colors.primary} />
              ) : (
                <>
                  <Text style={styles.ocrBtnEmoji}>📷</Text>
                  <Text style={styles.ocrBtnText}>Scan Aadhaar Card (Auto-fill)</Text>
                  <Text style={styles.ocrBtnSub}>Upload photo/PDF to auto-fill details</Text>
                </>
              )}
            </TouchableOpacity>

            <Text style={styles.divider}>— or fill manually —</Text>

            <Text style={styles.label}>Full Name *</Text>
            <TextInput
              style={styles.input}
              value={fullName}
              onChangeText={setFullName}
              placeholder="Enter your full name"
              placeholderTextColor={colors.textLight}
            />

            <Text style={styles.label}>Aadhaar Number *</Text>
            <TextInput
              style={styles.input}
              value={aadhaar}
              onChangeText={setAadhaar}
              placeholder="12-digit Aadhaar number"
              keyboardType="number-pad"
              maxLength={12}
              placeholderTextColor={colors.textLight}
            />

            <Text style={styles.label}>Category *</Text>
            <View style={styles.optionRow}>
              {categories.map(cat => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.optionBtn, category === cat && styles.optionBtnSelected]}
                  onPress={() => setCategory(cat)}
                >
                  <Text style={[styles.optionText, category === cat && styles.optionTextSelected]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Gender *</Text>
            <View style={styles.optionRow}>
              {genders.map(g => (
                <TouchableOpacity
                  key={g}
                  style={[styles.optionBtn, gender === g && styles.optionBtnSelected]}
                  onPress={() => setGender(g)}
                >
                  <Text style={[styles.optionText, gender === g && styles.optionTextSelected]}>
                    {g}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.nextBtn} onPress={handleSavePersonalInfo}>
              <Text style={styles.nextBtnText}>Next — Land Details →</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TouchableOpacity
              style={styles.ocrBtn}
              onPress={handleUploadLandDoc}
              disabled={ocrLoading}
            >
              {ocrLoading ? (
                <ActivityIndicator color={colors.primary} />
              ) : (
                <>
                  <Text style={styles.ocrBtnEmoji}>📄</Text>
                  <Text style={styles.ocrBtnText}>Scan 7/12 Extract (Auto-fill)</Text>
                  <Text style={styles.ocrBtnSub}>Upload to auto-fill land details</Text>
                </>
              )}
            </TouchableOpacity>

            <Text style={styles.divider}>— or fill manually —</Text>

            <Text style={styles.label}>Land Area (acres) *</Text>
            <TextInput
              style={styles.input}
              value={landArea}
              onChangeText={setLandArea}
              placeholder="e.g. 2.5"
              keyboardType="decimal-pad"
              placeholderTextColor={colors.textLight}
            />

            <Text style={styles.label}>Survey Number</Text>
            <TextInput
              style={styles.input}
              value={surveyNumber}
              onChangeText={setSurveyNumber}
              placeholder="e.g. 123"
              placeholderTextColor={colors.textLight}
            />

            <Text style={styles.label}>Gut Number</Text>
            <TextInput
              style={styles.input}
              value={gutNumber}
              onChangeText={setGutNumber}
              placeholder="e.g. 7"
              placeholderTextColor={colors.textLight}
            />

            <Text style={styles.label}>Water Source Available?</Text>
            <View style={styles.optionRow}>
              <TouchableOpacity
                style={[styles.optionBtn, waterSource && styles.optionBtnSelected]}
                onPress={() => setWaterSource(true)}
              >
                <Text style={[styles.optionText, waterSource && styles.optionTextSelected]}>
                  Yes ✅
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.optionBtn, !waterSource && styles.optionBtnSelected]}
                onPress={() => setWaterSource(false)}
              >
                <Text style={[styles.optionText, !waterSource && styles.optionTextSelected]}>
                  No ❌
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.btnRow}>
              <TouchableOpacity
                style={styles.backBtn}
                onPress={() => setStep(1)}
              >
                <Text style={styles.backBtnText}>← Back</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.nextBtn, { flex: 1 }, loading && styles.nextBtnDisabled]}
                onPress={handleSaveProfile}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.nextBtnText}>Save Profile ✅</Text>
                )}
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    backgroundColor: colors.primary,
    padding: 24,
    paddingTop: 50,
  },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold', marginBottom: 4 },
  headerSubtitle: { color: '#a9cce3', fontSize: 13, marginBottom: 12 },
  progressBar: { height: 4, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 2 },
  progressFill: { height: 4, backgroundColor: '#fff', borderRadius: 2 },
  body: { padding: 20 },
  ocrBtn: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderStyle: 'dashed',
    marginBottom: 16,
  },
  ocrBtnEmoji: { fontSize: 32, marginBottom: 6 },
  ocrBtnText: { fontSize: 14, fontWeight: '600', color: colors.primary, marginBottom: 2 },
  ocrBtnSub: { fontSize: 11, color: colors.textLight },
  divider: { textAlign: 'center', color: colors.textLight, fontSize: 12, marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '500', color: colors.text, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    color: colors.text,
    backgroundColor: '#fff',
    marginBottom: 14,
  },
  optionRow: { flexDirection: 'row', gap: 8, marginBottom: 14, flexWrap: 'wrap' },
  optionBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#fff',
  },
  optionBtnSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  optionText: { fontSize: 13, color: colors.text },
  optionTextSelected: { color: '#fff', fontWeight: '600' },
  nextBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  nextBtnDisabled: { opacity: 0.6 },
  nextBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  backBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    backgroundColor: '#fff',
    width: 80,
  },
  backBtnText: { fontSize: 13, color: colors.textLight },
});