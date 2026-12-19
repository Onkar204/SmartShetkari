import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, KeyboardAvoidingView,
  Platform, ScrollView, ActivityIndicator
} from 'react-native';
import { router } from 'expo-router';
import { sendOTP } from '../../services/api';
import { colors } from '../../constants/colors';

export default function Login() {
  const [mobile, setMobile] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSendOTP = async () => {
    if (!mobile.trim()) {
      Alert.alert('Error', 'Please enter your mobile number');
      return;
    }

    if (!/^[6-9]\d{9}$/.test(mobile.trim())) {
      Alert.alert('Error', 'Please enter a valid 10-digit mobile number');
      return;
    }

    try {
      setLoading(true);
      const res = await sendOTP(mobile.trim());

      if (res.data.success) {
        router.push({
          pathname: '/(auth)/verify-otp',
          params: {
            identifier: mobile.trim(),
            maskedMobile: res.data.message,
            // Only in dev mode
            otp: res.data.otp || ''
          }
        });
      }
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scroll}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.emoji}>🌾</Text>
          <Text style={styles.title}>SmartShetakari</Text>
          <Text style={styles.subtitle}>शेतकरी अनुदान पोर्टल</Text>
          <Text style={styles.tagline}>Maharashtra Agriculture Department</Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <Text style={styles.formTitle}>Login / Register</Text>
          <Text style={styles.formSubtitle}>
            Enter your mobile number to receive OTP
          </Text>

          <Text style={styles.label}>Mobile Number</Text>
          <View style={styles.mobileRow}>
            <View style={styles.countryCode}>
              <Text style={styles.countryCodeText}>+91</Text>
            </View>
            <TextInput
              style={styles.mobileInput}
              value={mobile}
              onChangeText={setMobile}
              placeholder="9876543210"
              placeholderTextColor={colors.textLight}
              keyboardType="phone-pad"
              maxLength={10}
            />
          </View>

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleSendOTP}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Send OTP →</Text>
            )}
          </TouchableOpacity>

          <Text style={styles.hint}>
            New farmer? We'll create your account automatically
          </Text>
        </View>

        {/* Language selector */}
        <View style={styles.langRow}>
          <Text style={styles.langActive}>English</Text>
          <Text style={styles.langDot}>•</Text>
          <Text style={styles.lang}>मराठी</Text>
          <Text style={styles.langDot}>•</Text>
          <Text style={styles.lang}>हिंदी</Text>
        </View>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.primary },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  header: { alignItems: 'center', marginBottom: 40 },
  emoji: { fontSize: 60, marginBottom: 12 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#fff', marginBottom: 4 },
  subtitle: { fontSize: 16, color: '#a9cce3', marginBottom: 4 },
  tagline: { fontSize: 12, color: '#7fb3d3' },
  form: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
  },
  formTitle: { fontSize: 18, fontWeight: '600', color: colors.text, marginBottom: 4 },
  formSubtitle: { fontSize: 13, color: colors.textLight, marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '500', color: colors.text, marginBottom: 8 },
  mobileRow: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 16,
    backgroundColor: '#f8fafc',
  },
  countryCode: {
    backgroundColor: '#e2e8f0',
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRightWidth: 1,
    borderRightColor: colors.border,
  },
  countryCodeText: { fontSize: 15, color: colors.text, fontWeight: '500' },
  mobileInput: {
    flex: 1,
    padding: 14,
    fontSize: 16,
    color: colors.text,
    letterSpacing: 1,
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  hint: { fontSize: 12, color: colors.textLight, textAlign: 'center' },
  langRow: {
    flexDirection: 'row', justifyContent: 'center',
    alignItems: 'center', gap: 8
  },
  langActive: { color: '#fff', fontSize: 13, fontWeight: '600' },
  lang: { color: '#a9cce3', fontSize: 13 },
  langDot: { color: '#a9cce3', fontSize: 13 },
});