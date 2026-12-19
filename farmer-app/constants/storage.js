import * as SecureStore from 'expo-secure-store';

export const saveToken = async (token) => {
  await SecureStore.setItemAsync('farmer_token', token);
};

export const getToken = async () => {
  return await SecureStore.getItemAsync('farmer_token');
};

export const saveFarmer = async (farmer) => {
  await SecureStore.setItemAsync('farmer_data', JSON.stringify(farmer));
};

export const getFarmer = async () => {
  const data = await SecureStore.getItemAsync('farmer_data');
  return data ? JSON.parse(data) : null;
};

export const clearStorage = async () => {
  await SecureStore.deleteItemAsync('farmer_token');
  await SecureStore.deleteItemAsync('farmer_data');
};