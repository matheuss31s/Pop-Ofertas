import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import { ThemeProvider } from "./contexts/ThemeContext";
import { AuthProvider } from "./contexts/AuthContext";

// Pages
import LoginPage from "./pages/LoginPage";
import ClienteHome from "./pages/cliente/ClienteHome";
import ClienteProduct from "./pages/cliente/ClienteProduct";
import ClienteFavorites from "./pages/cliente/ClienteFavorites";
import ClienteOrders from "./pages/cliente/ClienteOrders";
import ClienteChat from "./pages/cliente/ClienteChat";
import ClienteNotifications from "./pages/cliente/ClienteNotifications";
import ClienteResponses from "./pages/cliente/ClienteResponses";
import VendedorDashboard from "./pages/vendedor/VendedorDashboard";
import VendedorProducts from "./pages/vendedor/VendedorProducts";
import VendedorSales from "./pages/vendedor/VendedorSales";
import VendedorChat from "./pages/vendedor/VendedorChat";
import VendedorQuestions from "./pages/vendedor/VendedorQuestions";
import VendedorIndicacoes from "./pages/vendedor/VendedorIndicacoes";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminReports from "./pages/admin/AdminReports";
import AdminBanners from "./pages/admin/AdminBanners";
import VisitorHome from "./pages/VisitorHome";

import "./App.css";

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LoginPage />} />
            <Route path="/visitante" element={<VisitorHome />} />
            
            {/* Cliente Routes */}
            <Route path="/cliente" element={<ClienteHome />} />
            <Route path="/cliente/produto/:id" element={<ClienteProduct />} />
            <Route path="/cliente/favoritos" element={<ClienteFavorites />} />
            <Route path="/cliente/pedidos" element={<ClienteOrders />} />
            <Route path="/cliente/conversas" element={<ClienteChat />} />
            <Route path="/cliente/conversas/:chatId" element={<ClienteChat />} />
            <Route path="/cliente/notificacoes" element={<ClienteNotifications />} />
            <Route path="/cliente/respostas" element={<ClienteResponses />} />
            
            {/* Vendedor Routes */}
            <Route path="/vendedor" element={<VendedorDashboard />} />
            <Route path="/vendedor/produtos" element={<VendedorProducts />} />
            <Route path="/vendedor/vendas" element={<VendedorSales />} />
            <Route path="/vendedor/conversas" element={<VendedorChat />} />
            <Route path="/vendedor/conversas/:chatId" element={<VendedorChat />} />
            <Route path="/vendedor/perguntas" element={<VendedorQuestions />} />
            <Route path="/vendedor/indicacoes" element={<VendedorIndicacoes />} />
            
            {/* Admin Routes */}
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/usuarios" element={<AdminUsers />} />
            <Route path="/admin/denuncias" element={<AdminReports />} />
            <Route path="/admin/banners" element={<AdminBanners />} />
            
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        <Toaster richColors position="top-right" />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
