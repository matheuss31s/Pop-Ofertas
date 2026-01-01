import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { Button } from "./ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from "./ui/sheet";
import { Badge } from "./ui/badge";
import axios from "axios";
import {
  Menu,
  X,
  Home,
  Heart,
  ShoppingBag,
  MessageCircle,
  Bell,
  LogOut,
  Moon,
  Sun,
  Store,
  Package,
  BarChart3,
  HelpCircle,
  Users,
  AlertTriangle,
  Image,
  Award,
  User
} from "lucide-react";

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function Layout({ children, title }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);

  useEffect(() => {
    if (user) {
      fetchCounts();
    }
  }, [user, location.pathname]);

  const fetchCounts = async () => {
    try {
      const [notifRes, msgRes] = await Promise.all([
        axios.get(`${API_URL}/api/notifications`),
        axios.get(`${API_URL}/api/messages`)
      ]);
      setUnreadNotifications(notifRes.data.unread_count || 0);
      const totalUnread = msgRes.data.reduce((acc, chat) => acc + (chat.unread_count || 0), 0);
      setUnreadMessages(totalUnread);
    } catch (error) {
      console.error("Error fetching counts:", error);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const getMenuItems = () => {
    if (!user) return [];

    switch (user.tipo) {
      case "cliente":
        return [
          { icon: Home, label: "Vitrine", path: "/cliente" },
          { icon: Heart, label: "Favoritos", path: "/cliente/favoritos" },
          { icon: ShoppingBag, label: "Meus Pedidos", path: "/cliente/pedidos" },
          { icon: MessageCircle, label: "Conversas", path: "/cliente/conversas", badge: unreadMessages },
          { icon: Bell, label: "Notificações", path: "/cliente/notificacoes", badge: unreadNotifications },
          { icon: HelpCircle, label: "Respostas", path: "/cliente/respostas" },
        ];
      case "vendedor":
        return [
          { icon: BarChart3, label: "Dashboard", path: "/vendedor" },
          { icon: Package, label: "Meus Produtos", path: "/vendedor/produtos" },
          { icon: ShoppingBag, label: "Minhas Vendas", path: "/vendedor/vendas" },
          { icon: MessageCircle, label: "Conversas", path: "/vendedor/conversas", badge: unreadMessages },
          { icon: HelpCircle, label: "Perguntas", path: "/vendedor/perguntas" },
          { icon: Award, label: "Indicações", path: "/vendedor/indicacoes" },
        ];
      case "admin":
        return [
          { icon: BarChart3, label: "Dashboard", path: "/admin" },
          { icon: Users, label: "Usuários", path: "/admin/usuarios" },
          { icon: AlertTriangle, label: "Denúncias", path: "/admin/denuncias" },
          { icon: Image, label: "Banners", path: "/admin/banners" },
        ];
      default:
        return [];
    }
  };

  const menuItems = getMenuItems();

  const NavItem = ({ item, mobile = false }) => {
    const isActive = location.pathname === item.path;
    
    return (
      <Button
        variant={isActive ? "secondary" : "ghost"}
        className={`w-full justify-start gap-3 ${mobile ? "h-12" : "h-11"} ${isActive ? "bg-primary/10 text-primary" : ""}`}
        onClick={() => {
          navigate(item.path);
          if (mobile) setIsOpen(false);
        }}
        data-testid={`nav-${item.label.toLowerCase().replace(/\s/g, "-")}`}
      >
        <item.icon className="w-5 h-5" />
        <span className="flex-1 text-left">{item.label}</span>
        {item.badge > 0 && (
          <Badge variant="destructive" className="ml-auto">
            {item.badge > 99 ? "99+" : item.badge}
          </Badge>
        )}
      </Button>
    );
  };

  const SidebarContent = ({ mobile = false }) => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="p-4 border-b flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
          <Store className="w-6 h-6 text-primary-foreground" />
        </div>
        <div>
          <h1 className="font-heading font-black text-lg text-primary">PopOferta</h1>
          <p className="text-xs text-muted-foreground capitalize">{user?.tipo}</p>
        </div>
      </div>

      {/* User Info */}
      {user && (
        <div className="p-4 border-b">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
              <User className="w-5 h-5 text-muted-foreground" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{user.nome}</p>
              {user.numero_banca && (
                <p className="text-xs text-muted-foreground">Banca {user.numero_banca}</p>
              )}
              {user.nivel && (
                <Badge variant="outline" className="text-xs mt-1">
                  {user.nivel}
                </Badge>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {menuItems.map((item, index) => (
          <NavItem key={index} item={item} mobile={mobile} />
        ))}
      </nav>

      {/* Footer Actions */}
      <div className="p-4 border-t space-y-2">
        <Button
          variant="ghost"
          className="w-full justify-start gap-3"
          onClick={toggleTheme}
          data-testid="toggle-theme"
        >
          {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          <span>{theme === "dark" ? "Modo Claro" : "Modo Escuro"}</span>
        </Button>
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 text-destructive hover:text-destructive hover:bg-destructive/10"
          onClick={handleLogout}
          data-testid="btn-logout"
        >
          <LogOut className="w-5 h-5" />
          <span>Sair</span>
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 border-r bg-card fixed h-full flex-col">
        <SidebarContent />
      </aside>

      {/* Main Content */}
      <div className="flex-1 md:ml-64">
        {/* Mobile Header */}
        <header className="md:hidden sticky top-0 z-40 bg-background border-b px-4 py-3 flex items-center justify-between">
          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" data-testid="btn-menu">
                <Menu className="w-6 h-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-72">
              <SheetHeader className="sr-only">
                <SheetTitle>Menu de Navegação</SheetTitle>
              </SheetHeader>
              <SidebarContent mobile />
            </SheetContent>
          </Sheet>

          <h1 className="font-heading font-bold text-lg">{title}</h1>

          <div className="flex items-center gap-2">
            {user?.tipo === "cliente" && (
              <Button
                variant="ghost"
                size="icon"
                className="relative"
                onClick={() => navigate("/cliente/notificacoes")}
                data-testid="btn-notifications-mobile"
              >
                <Bell className="w-5 h-5" />
                {unreadNotifications > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-destructive text-destructive-foreground text-xs rounded-full flex items-center justify-center">
                    {unreadNotifications > 9 ? "9+" : unreadNotifications}
                  </span>
                )}
              </Button>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 md:p-8">
          {/* Desktop Title */}
          <div className="hidden md:block mb-8">
            <h1 className="text-3xl font-heading font-bold">{title}</h1>
          </div>
          {children}
        </main>

        {/* Footer */}
        <footer className="p-4 text-center text-xs text-muted-foreground border-t">
          <p>PopOferta é uma plataforma de divulgação. Cada vendedor é responsável pelo produto que está vendendo.</p>
          <p>Nós apenas conectamos o cliente ao vendedor.</p>
        </footer>
      </div>
    </div>
  );
}
