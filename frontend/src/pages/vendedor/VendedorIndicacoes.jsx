import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import Layout from "../../components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../../components/ui/dialog";
import axios from "axios";
import { toast } from "sonner";
import { Award, Share2, Copy, Store } from "lucide-react";

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function VendedorIndicacoes() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  
  const [indicacoes, setIndicacoes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showIndicarDialog, setShowIndicarDialog] = useState(false);
  const [bancaIndicada, setBancaIndicada] = useState("");

  useEffect(() => {
    if (!authLoading && (!user || user.tipo !== "vendedor")) {
      navigate("/");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user && user.tipo === "vendedor") {
      fetchIndicacoes();
    }
  }, [user]);

  const fetchIndicacoes = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/indicacoes`);
      setIndicacoes(response.data || []);
    } catch (error) {
      console.error("Error fetching indicacoes:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleIndicar = async () => {
    if (!bancaIndicada.trim()) {
      toast.error("Digite o número da banca");
      return;
    }
    
    try {
      await axios.post(`${API_URL}/api/indicacoes?indicado_banca=${encodeURIComponent(bancaIndicada)}`);
      toast.success("Indicação enviada!");
      setBancaIndicada("");
      setShowIndicarDialog(false);
    } catch (error) {
      toast.error("Erro ao indicar");
    }
  };

  const handleShareLink = () => {
    const url = `${window.location.origin}/visitante`;
    
    if (navigator.share) {
      navigator.share({
        title: "PopOferta",
        text: `Confira as ofertas da banca ${user?.numero_banca} no PopOferta!`,
        url: url
      });
    } else {
      navigator.clipboard.writeText(url);
      toast.success("Link copiado!");
    }
  };

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center">Carregando...</div>;
  }

  return (
    <Layout title="Indicações">
      <div className="space-y-6">
        {/* Share Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Share2 className="w-5 h-5" />
              Compartilhar
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">
              Compartilhe o link da plataforma e traga mais clientes!
            </p>
            <Button onClick={handleShareLink} className="w-full" data-testid="btn-share-link">
              <Copy className="w-4 h-4 mr-2" />
              Copiar Link para Compartilhar
            </Button>
          </CardContent>
        </Card>

        {/* Indicate Vendor */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Store className="w-5 h-5" />
              Indicar Vendedor
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">
              Indique outros vendedores para a plataforma!
            </p>
            <Button
              variant="outline"
              onClick={() => setShowIndicarDialog(true)}
              className="w-full"
              data-testid="btn-indicar"
            >
              Indicar um Vendedor
            </Button>
          </CardContent>
        </Card>

        {/* Received Indications */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="w-5 h-5 text-yellow-500" />
              Indicações Recebidas
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                {[...Array(2)].map((_, i) => (
                  <div key={i} className="animate-pulse h-12 bg-muted rounded" />
                ))}
              </div>
            ) : indicacoes.length === 0 ? (
              <p className="text-center text-muted-foreground py-4">
                Você ainda não recebeu indicações
              </p>
            ) : (
              <div className="space-y-3">
                {indicacoes.map((indicacao) => (
                  <div
                    key={indicacao.id}
                    className="flex items-center justify-between p-3 bg-muted rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <Award className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">{indicacao.indicador_nome}</p>
                        <p className="text-sm text-muted-foreground">
                          Banca {indicacao.indicador_banca}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {new Date(indicacao.created_at).toLocaleDateString("pt-BR")}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Indicate Dialog */}
      <Dialog open={showIndicarDialog} onOpenChange={setShowIndicarDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Indicar Vendedor</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Digite o número da banca do vendedor que você quer indicar.
            </p>
            <div className="space-y-2">
              <Label>Número da Banca</Label>
              <Input
                placeholder="Ex: A-123"
                value={bancaIndicada}
                onChange={(e) => setBancaIndicada(e.target.value)}
                data-testid="input-banca-indicada"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowIndicarDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleIndicar} data-testid="btn-submit-indicacao">
              Indicar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
