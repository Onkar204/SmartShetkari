import { useEffect } from 'react';
import { router } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';
import { getToken, getFarmer } from '../constants/storage';

export default function Index() {
  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const token = await getToken();
      const farmer = await getFarmer();

      if (token && farmer) {
        // Check if profile is complete
        const isProfileComplete =
          farmer.profiles?.full_name &&
          !farmer.profiles.full_name.startsWith('Farmer ') &&
          farmer.land_details?.length > 0;

        if (!isProfileComplete) {
          router.replace('/(auth)/setup-profile');
        } else {
          router.replace('/(tabs)/home');
        }
      } else {
        router.replace('/(auth)/login');
      }
    } catch (err) {
      router.replace('/(auth)/login');
    }
  };

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#1a5276' }}>
      <ActivityIndicator size="large" color="#fff" />
    </View>
  );
}