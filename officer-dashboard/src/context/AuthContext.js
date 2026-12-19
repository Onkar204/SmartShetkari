import React, { createContext, useContext, useState, useEffect } from "react";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [officer, setOfficer] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem("officer_token");
    const savedOfficer = localStorage.getItem("officer_data");
    if (savedToken && savedOfficer) {
      setToken(savedToken);
      setOfficer(JSON.parse(savedOfficer));
    }
    setLoading(false);
  }, []);

  const login = (officerData, officerToken) => {
    setOfficer(officerData);
    setToken(officerToken);
    localStorage.setItem("officer_token", officerToken);
    localStorage.setItem("officer_data", JSON.stringify(officerData));
  };

  const logout = () => {
    setOfficer(null);
    setToken(null);
    localStorage.removeItem("officer_token");
    localStorage.removeItem("officer_data");
  };

  return (
    <AuthContext.Provider value={{ officer, token, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);