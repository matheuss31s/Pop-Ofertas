import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import Layout from "../../components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import axios from "axios";
import { Users, Store, Package, ShoppingCart, DollarSign, AlertTriangle, UserCheck } from "lucide-react";

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && (!user || user.tipo !== "admin")) {
      navigate("/");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user && user.tipo === "admin") {
      fetchStats();
    }
  }, [user]);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/admin/dashboard`);
      setStats(response.data);
    } catch (error) {
      console.error("Error fetching stats:", error);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center">Carregando...</div>;
  }

  const statCards = [
    {
      title: "Total Usuários",
      value: stats?.total_users || 0,
      icon: Users,
      color: "text-blue-500",
      bg: "bg-blue-500/10"
    },
    {
      title: "Clientes",
      value: stats?.total_clientes || 0,
      icon: UserCheck,
      color: "text-green-500",
      bg: "bg-green-500/10"
    },
    {
      title: "Vendedores",
      value: stats?.total_vendedores || 0,
      icon: Store,
      color: "text-purple-500",
      bg: "bg-purple-500/10"
    },
    {
      title: "Admins",
      value: stats?.total_admins || 0,
      icon: Users,
      color: "text-orange-500",
      bg: "bg-orange-500/10"
    },
    {
      title: "Produtos Ativos",
      value: stats?.total_products || 0,
      icon: Package,
      color: "text-cyan-500",
      bg: "bg-cyan-500/10"
    },
    {
      title: "Total Pedidos",
      value: stats?.total_orders || 0,
      icon: ShoppingCart,
      color: "text-pink-500",
      bg: "bg-pink-500/10"
    },
    {
      title: "Vendas Totais",
      value: `R$ ${(stats?.total_sales || 0).toFixed(2)}`,
      icon: DollarSign,
      color: "text-primary",
      bg: "bg-primary/10"
    },
    {
      title: "Denúncias Pendentes",
      value: stats?.pending_reports || 0,
      icon: AlertTriangle,
      color: "text-red-500",
      bg: "bg-red-500/10"
    }
  ];

  return (
    <Layout title="Dashboard Administrativo">
      <div className="space-y-6">
        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {statCards.map((stat, index) => (
            <Card key={index} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg ${stat.bg} flex items-center justify-center`}>
                    <stat.icon className={`w-5 h-5 ${stat.color}`} />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">{stat.title}</p>
                    <p className="text-xl font-bold">{loading ? "..." : stat.value}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Online Users */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" />
              Usuários Online
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="animate-pulse h-10 bg-muted rounded" />
                ))}
              </div>
            ) : stats?.online_users?.length === 0 ? (
              <p className="text-muted-foreground text-center py-4">
                Nenhum usuário online no momento
              </p>
            ) : (
              <div className="space-y-2">
                {stats?.online_users?.map((onlineUser) => (
                  <div
                    key={onlineUser.id}
                    className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-3 h-3 bg-green-500 rounded-full" />
                      <span className="font-medium">{onlineUser.nome}</span>
                    </div>
                    <Badge variant="outline">{onlineUser.tipo}</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Ações Rápidas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card
                className="cursor-pointer hover:bg-muted/50 transition-colors"
                onClick={() => navigate("/admin/usuarios")}
                data-testid="quick-usuarios"
              >
                <CardContent className="p-4 text-center">
                  <Users className="w-8 h-8 mx-auto mb-2 text-primary" />
                  <p className="font-medium">Gerenciar Usuários</p>
                </CardContent>
              </Card>
              <Card
                className="cursor-pointer hover:bg-muted/50 transition-colors"
                onClick={() => navigate("/admin/denuncias")}
                data-testid="quick-denuncias"
              >
                <CardContent className="p-4 text-center">
                  <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-red-500" />
                  <p className="font-medium">Denúncias</p>
                  {stats?.pending_reports > 0 && (
                    <Badge variant="destructive" className="mt-2">
                      {stats.pending_reports} pendentes
                    </Badge>
                  )}
                </CardContent>
              </Card>
              <Card
                className="cursor-pointer hover:bg-muted/50 transition-colors"
                onClick={() => navigate("/admin/banners")}
                data-testid="quick-banners"
              >
                <CardContent className="p-4 text-center">
                  <Package className="w-8 h-8 mx-auto mb-2 text-primary" />
                  <p className="font-medium">Editar Vitrine</p>
                </CardContent>
              </Card>
              <Card
                className="cursor-pointer hover:bg-muted/50 transition-colors"
                onClick={() => navigate("/admin/usuarios?tipo=admin")}
                data-testid="quick-admins"
              >
                <CardContent className="p-4 text-center">
                  <UserCheck className="w-8 h-8 mx-auto mb-2 text-primary" />
                  <p className="font-medium">Gerenciar Admins</p>
                </CardContent>
              </Card>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
