import React, { createContext, useContext, useState, useEffect } from "react";
import axios from "axios";

const AuthContext = createContext();

const API_URL = process.env.REACT_APP_BACKEND_URL;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem("popoferta-token"));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;
      fetchUser();
    } else {
      setLoading(false);
    }
  }, [token]);

  const fetchUser = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/auth/me`);
      setUser(response.data);
    } catch (error) {
      console.error("Error fetching user:", error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = async (cpf, senha, lembrar = false) => {
    const response = await axios.post(`${API_URL}/api/auth/login`, {
      cpf,
      senha,
      lembrar
    });
    
    const { token: newToken, user: userData } = response.data;
    
    localStorage.setItem("popoferta-token", newToken);
    if (lembrar) {
      localStorage.setItem("popoferta-remember-cpf", cpf);
      localStorage.setItem("popoferta-remember-senha", senha);
    } else {
      localStorage.removeItem("popoferta-remember-cpf");
      localStorage.removeItem("popoferta-remember-senha");
    }
    
    axios.defaults.headers.common["Authorization"] = `Bearer ${newToken}`;
    setToken(newToken);
    setUser(userData);
    
    return userData;
  };

  const registerCliente = async (data) => {
    const response = await axios.post(`${API_URL}/api/auth/register/cliente`, data);
    const { token: newToken, user: userData } = response.data;
    
    localStorage.setItem("popoferta-token", newToken);
    axios.defaults.headers.common["Authorization"] = `Bearer ${newToken}`;
    setToken(newToken);
    setUser(userData);
    
    return userData;
  };

  const registerVendedor = async (data) => {
    const response = await axios.post(`${API_URL}/api/auth/register/vendedor`, data);
    const { token: newToken, user: userData } = response.data;
    
    localStorage.setItem("popoferta-token", newToken);
    axios.defaults.headers.common["Authorization"] = `Bearer ${newToken}`;
    setToken(newToken);
    setUser(userData);
    
    return userData;
  };

  const logout = async () => {
    try {
      await axios.post(`${API_URL}/api/auth/logout`);
    } catch (error) {
      console.error("Logout error:", error);
    }
    
    localStorage.removeItem("popoferta-token");
    delete axios.defaults.headers.common["Authorization"];
    setToken(null);
    setUser(null);
  };

  const getRememberedCredentials = () => {
    return {
      cpf: localStorage.getItem("popoferta-remember-cpf") || "",
      senha: localStorage.getItem("popoferta-remember-senha") || ""
    };
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        logout,
        registerCliente,
        registerVendedor,
        getRememberedCredentials,
        isAuthenticated: !!user
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
