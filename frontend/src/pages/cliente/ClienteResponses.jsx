import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import Layout from "../../components/Layout";
import { Card, CardContent } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import axios from "axios";
import { HelpCircle, Check, Package } from "lucide-react";

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function ClienteResponses() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  
  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user) {
      fetchResponses();
    }
  }, [user]);

  const fetchResponses = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/questions/responses`);
      setResponses(response.data || []);
    } catch (error) {
      console.error("Error fetching responses:", error);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center">Carregando...</div>;
  }

  return (
    <Layout title="Respostas">
      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-4">
                <div className="space-y-3">
                  <div className="h-4 bg-muted rounded w-3/4" />
                  <div className="h-4 bg-muted rounded w-1/2" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : responses.length === 0 ? (
        <div className="text-center py-12">
          <HelpCircle className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">Nenhuma resposta ainda</p>
          <p className="text-sm text-muted-foreground mt-2">
            Quando vendedores responderem suas perguntas, elas aparecerão aqui
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {responses.map((item) => (
            <Card
              key={item.id}
              className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => navigate(`/cliente/produto/${item.produto_id}`)}
              data-testid={`response-${item.id}`}
            >
              <CardContent className="p-4">
                {/* Product Info */}
                <div className="flex items-center gap-3 mb-4 pb-4 border-b">
                  {item.produto_foto ? (
                    <img
                      src={item.produto_foto}
                      alt={item.produto_nome}
                      className="w-12 h-12 rounded object-cover"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded bg-muted flex items-center justify-center">
                      <Package className="w-6 h-6 text-muted-foreground" />
                    </div>
                  )}
                  <div>
                    <p className="font-medium">{item.produto_nome}</p>
                    <p className="text-sm text-primary font-bold">R$ {item.produto_preco?.toFixed(2)}</p>
                  </div>
                </div>

                {/* Question */}
                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Sua pergunta:</p>
                    <p className="text-sm bg-muted p-3 rounded-lg">{item.pergunta}</p>
                  </div>
                  
                  {/* Response */}
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Check className="w-4 h-4 text-green-500" />
                      <p className="text-xs text-muted-foreground">Resposta do vendedor:</p>
                    </div>
                    <p className="text-sm bg-green-50 dark:bg-green-900/20 p-3 rounded-lg border border-green-200 dark:border-green-800">
                      {item.resposta}
                    </p>
                    <p className="text-xs text-muted-foreground mt-2">
                      Respondido em {new Date(item.respondido_at).toLocaleString("pt-BR")}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </Layout>
  );
}
