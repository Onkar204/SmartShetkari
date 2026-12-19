import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { verifyOTP } from '../../services/api';
import { saveToken, saveFarmer } from '../../constants/storage';
import { colors } from '../../constants/colors';

export default function VerifyOTP() {
  const { identifier, maskedMobile, otp: devOtp } = useLocalSearchParams();
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);

  useEffect(() => {
    // Show OTP in development mode
    if (devOtp) {
      Alert.alert(
        '🔐 OTP (Dev Mode)',
        `Your OTP is: ${devOtp}\n\nIn production this will be sent via SMS only.`
      );
    }

    const interval = setInterval(() => {
      setTimer(prev => {
        if (prev <= 1) {
          setCanResend(true);
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const handleVerify = async () => {
    if (!otp.trim() || otp.length < 6) {
      Alert.alert('Error', 'Please enter 6-digit OTP');
      return;
    }

    try {
      setLoading(true);
      const res = await verifyOTP(identifier, otp.trim());

      if (res.data.success) {
        await saveToken(res.data.token);
        await saveFarmer(res.data.farmer);
        router.replace('/(tabs)/home');
      }
    } catch (err) {
      Alert.alert('Invalid OTP', err.response?.data?.message || 'Please check and try again');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.emoji}>📱</Text>
        <Text style={styles.title}>Enter OTP</Text>
        <Text style={styles.subtitle}>{maskedMobile}</Text>

        <TextInput
          style={styles.otpInput}
          value={otp}
          onChangeText={setOtp}
          placeholder="● ● ● ● ● ●"
          keyboardType="number-pad"
          maxLength={6}
          placeholderTextColor={colors.textLight}
        />

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleVerify}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Verify & Login</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          disabled={!canResend}
          onPress={() => router.back()}
        >
          <Text style={[styles.resend, !canResend && styles.resendDisabled]}>
            {canResend ? 'Resend OTP' : `Resend in ${timer}s`}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
  },
  emoji: { fontSize: 48, marginBottom: 12 },
  title: { fontSize: 22, fontWeight: 'bold', color: colors.text, marginBottom: 8 },
  subtitle: {
    fontSize: 13, color: colors.textLight,
    textAlign: 'center', marginBottom: 28,
  },
  otpInput: {
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: 12,
    padding: 16,
    fontSize: 24,
    color: colors.text,
    textAlign: 'center',
    letterSpacing: 12,
    width: '100%',
    marginBottom: 20,
    backgroundColor: '#f8fafc',
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    padding: 16,
    alignItems: 'center',
    width: '100%',
    marginBottom: 16,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  resend: { fontSize: 13, color: colors.primary, fontWeight: '500' },
  resendDisabled: { color: colors.textLight },
});