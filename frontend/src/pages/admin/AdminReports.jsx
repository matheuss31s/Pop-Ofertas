import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import Layout from "../../components/Layout";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../components/ui/select";
import axios from "axios";
import { toast } from "sonner";
import { AlertTriangle, Store, User, Image, Video, FileText } from "lucide-react";

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function AdminReports() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && (!user || user.tipo !== "admin")) {
      navigate("/");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user && user.tipo === "admin") {
      fetchReports();
    }
  }, [user]);

  const fetchReports = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/reports`);
      setReports(response.data || []);
    } catch (error) {
      console.error("Error fetching reports:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (reportId, status) => {
    try {
      await axios.put(`${API_URL}/api/reports/${reportId}/status?status=${status}`);
      toast.success("Status atualizado!");
      fetchReports();
    } catch (error) {
      toast.error("Erro ao atualizar status");
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "pendente": return "bg-yellow-500";
      case "analisando": return "bg-blue-500";
      case "resolvido": return "bg-green-500";
      default: return "bg-gray-500";
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case "pendente": return "Pendente";
      case "analisando": return "Analisando";
      case "resolvido": return "Resolvido";
      default: return status;
    }
  };

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center">Carregando...</div>;
  }

  return (
    <Layout title="Denúncias">
      <div className="space-y-4">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-yellow-500">
                {reports.filter(r => r.status === "pendente").length}
              </p>
              <p className="text-sm text-muted-foreground">Pendentes</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-blue-500">
                {reports.filter(r => r.status === "analisando").length}
              </p>
              <p className="text-sm text-muted-foreground">Analisando</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-green-500">
                {reports.filter(r => r.status === "resolvido").length}
              </p>
              <p className="text-sm text-muted-foreground">Resolvidos</p>
            </CardContent>
          </Card>
        </div>

        {/* Reports List */}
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
        ) : reports.length === 0 ? (
          <div className="text-center py-12">
            <AlertTriangle className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Nenhuma denúncia registrada</p>
          </div>
        ) : (
          <div className="space-y-4">
            {reports.map((report) => (
              <Card key={report.id} className={report.status === "resolvido" ? "opacity-60" : ""}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-red-500" />
                      <Badge className={`${getStatusColor(report.status)} text-white`}>
                        {getStatusText(report.status)}
                      </Badge>
                    </div>
                    <Select
                      value={report.status}
                      onValueChange={(value) => handleUpdateStatus(report.id, value)}
                    >
                      <SelectTrigger className="w-36" data-testid={`select-status-${report.id}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pendente">Pendente</SelectItem>
                        <SelectItem value="analisando">Analisando</SelectItem>
                        <SelectItem value="resolvido">Resolvido</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Parties */}
                  <div className="grid sm:grid-cols-2 gap-4 mb-4">
                    <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                      <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                        <Store className="w-3 h-3" />
                        Denunciado
                      </p>
                      <p className="font-medium">{report.vendedor_nome}</p>
                      <p className="text-sm text-muted-foreground">Banca {report.numero_banca}</p>
                    </div>
                    <div className="p-3 bg-muted rounded-lg">
                      <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                        <User className="w-3 h-3" />
                        Denunciante
                      </p>
                      <p className="font-medium">{report.cliente_nome}</p>
                    </div>
                  </div>

                  {/* Reason & Description */}
                  <div className="space-y-3">
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Motivo:</p>
                      <p className="font-medium">{report.motivo}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Descrição:</p>
                      <p className="text-sm bg-muted p-3 rounded-lg whitespace-pre-wrap">
                        {report.descricao}
                      </p>
                    </div>
                  </div>

                  {/* Attachments */}
                  {report.anexos && report.anexos.length > 0 && (
                    <div className="mt-4">
                      <p className="text-xs text-muted-foreground mb-2">Anexos:</p>
                      <div className="flex flex-wrap gap-2">
                        {report.anexos.map((anexo, index) => (
                          <a
                            key={index}
                            href={anexo}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 px-3 py-1 bg-muted rounded text-sm hover:bg-muted/80"
                          >
                            {anexo.includes("video") ? (
                              <Video className="w-4 h-4" />
                            ) : anexo.includes("image") || anexo.match(/\.(jpg|jpeg|png|gif)$/i) ? (
                              <Image className="w-4 h-4" />
                            ) : (
                              <FileText className="w-4 h-4" />
                            )}
                            Anexo {index + 1}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Date */}
                  <p className="text-xs text-muted-foreground mt-4">
                    Registrado em {new Date(report.created_at).toLocaleString("pt-BR")}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
