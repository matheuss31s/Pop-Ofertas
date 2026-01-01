import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import Layout from "../../components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import axios from "axios";
import { Eye, MousePointer, ShoppingCart, DollarSign, Package, TrendingUp } from "lucide-react";

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function VendedorDashboard() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && (!user || user.tipo !== "vendedor")) {
      navigate("/");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user && user.tipo === "vendedor") {
      fetchStats();
    }
  }, [user]);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/vendedor/stats`);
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
      title: "Produtos",
      value: stats?.total_products || 0,
      icon: Package,
      color: "text-blue-500",
      bg: "bg-blue-500/10"
    },
    {
      title: "Visualizações",
      value: stats?.total_views || 0,
      icon: Eye,
      color: "text-purple-500",
      bg: "bg-purple-500/10"
    },
    {
      title: "Cliques",
      value: stats?.total_clicks || 0,
      icon: MousePointer,
      color: "text-green-500",
      bg: "bg-green-500/10"
    },
    {
      title: "Vendas",
      value: stats?.total_sales || 0,
      icon: ShoppingCart,
      color: "text-orange-500",
      bg: "bg-orange-500/10"
    },
    {
      title: "Pedidos",
      value: stats?.total_orders || 0,
      icon: TrendingUp,
      color: "text-cyan-500",
      bg: "bg-cyan-500/10"
    },
    {
      title: "Receita Total",
      value: `R$ ${(stats?.total_revenue || 0).toFixed(2)}`,
      icon: DollarSign,
      color: "text-primary",
      bg: "bg-primary/10"
    }
  ];

  return (
    <Layout title="Dashboard">
      <div className="space-y-6">
        {/* Welcome */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-heading font-bold">Olá, {user?.nome}!</h2>
            <p className="text-muted-foreground">
              Banca {user?.numero_banca} • {user?.nivel && (
                <Badge variant="outline" className="ml-2">{user.nivel}</Badge>
              )}
            </p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {statCards.map((stat, index) => (
            <Card key={index} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg ${stat.bg} flex items-center justify-center`}>
                    <stat.icon className={`w-5 h-5 ${stat.color}`} />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.title}</p>
                    <p className="text-xl font-bold">{loading ? "..." : stat.value}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Ações Rápidas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card
                className="cursor-pointer hover:bg-muted/50 transition-colors"
                onClick={() => navigate("/vendedor/produtos")}
                data-testid="quick-produtos"
              >
                <CardContent className="p-4 text-center">
                  <Package className="w-8 h-8 mx-auto mb-2 text-primary" />
                  <p className="font-medium">Meus Produtos</p>
                </CardContent>
              </Card>
              <Card
                className="cursor-pointer hover:bg-muted/50 transition-colors"
                onClick={() => navigate("/vendedor/vendas")}
                data-testid="quick-vendas"
              >
                <CardContent className="p-4 text-center">
                  <ShoppingCart className="w-8 h-8 mx-auto mb-2 text-primary" />
                  <p className="font-medium">Minhas Vendas</p>
                </CardContent>
              </Card>
              <Card
                className="cursor-pointer hover:bg-muted/50 transition-colors"
                onClick={() => navigate("/vendedor/conversas")}
                data-testid="quick-conversas"
              >
                <CardContent className="p-4 text-center">
                  <TrendingUp className="w-8 h-8 mx-auto mb-2 text-primary" />
                  <p className="font-medium">Conversas</p>
                </CardContent>
              </Card>
              <Card
                className="cursor-pointer hover:bg-muted/50 transition-colors"
                onClick={() => navigate("/vendedor/perguntas")}
                data-testid="quick-perguntas"
              >
                <CardContent className="p-4 text-center">
                  <Eye className="w-8 h-8 mx-auto mb-2 text-primary" />
                  <p className="font-medium">Perguntas</p>
                </CardContent>
              </Card>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
