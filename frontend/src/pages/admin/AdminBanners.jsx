import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import Layout from "../../components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Switch } from "../../components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../../components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../components/ui/alert-dialog";
import axios from "axios";
import { toast } from "sonner";
import { Plus, Edit, Trash2, Image, GripVertical, Eye, EyeOff } from "lucide-react";

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function AdminBanners() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedBanner, setSelectedBanner] = useState(null);
  
  // Form
  const [formData, setFormData] = useState({
    titulo: "",
    imagem_url: "",
    link: "",
    ordem: 0,
    ativo: true
  });

  useEffect(() => {
    if (!authLoading && (!user || user.tipo !== "admin")) {
      navigate("/");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user && user.tipo === "admin") {
      fetchBanners();
    }
  }, [user]);

  const fetchBanners = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/banners?ativo_only=false`);
      setBanners(response.data || []);
    } catch (error) {
      console.error("Error fetching banners:", error);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      titulo: "",
      imagem_url: "",
      link: "",
      ordem: banners.length,
      ativo: true
    });
  };

  const handleCreate = async () => {
    if (!formData.titulo || !formData.imagem_url) {
      toast.error("Preencha os campos obrigatórios");
      return;
    }
    
    try {
      await axios.post(`${API_URL}/api/banners`, formData);
      toast.success("Banner criado com sucesso!");
      setShowCreateDialog(false);
      resetForm();
      fetchBanners();
    } catch (error) {
      toast.error("Erro ao criar banner");
    }
  };

  const handleUpdate = async () => {
    if (!selectedBanner) return;
    
    try {
      await axios.put(`${API_URL}/api/banners/${selectedBanner.id}`, formData);
      toast.success("Banner atualizado com sucesso!");
      setShowEditDialog(false);
      setSelectedBanner(null);
      fetchBanners();
    } catch (error) {
      toast.error("Erro ao atualizar banner");
    }
  };

  const handleDelete = async () => {
    if (!selectedBanner) return;
    
    try {
      await axios.delete(`${API_URL}/api/banners/${selectedBanner.id}`);
      toast.success("Banner excluído com sucesso!");
      setShowDeleteDialog(false);
      setSelectedBanner(null);
      fetchBanners();
    } catch (error) {
      toast.error("Erro ao excluir banner");
    }
  };

  const openEditDialog = (banner) => {
    setSelectedBanner(banner);
    setFormData({
      titulo: banner.titulo,
      imagem_url: banner.imagem_url,
      link: banner.link || "",
      ordem: banner.ordem,
      ativo: banner.ativo
    });
    setShowEditDialog(true);
  };

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center">Carregando...</div>;
  }

  const BannerForm = () => (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Título *</Label>
        <Input
          placeholder="Ex: Promoção de Verão"
          value={formData.titulo}
          onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
          data-testid="input-banner-titulo"
        />
      </div>
      <div className="space-y-2">
        <Label>URL da Imagem *</Label>
        <Input
          placeholder="https://..."
          value={formData.imagem_url}
          onChange={(e) => setFormData({ ...formData, imagem_url: e.target.value })}
          data-testid="input-banner-url"
        />
        {formData.imagem_url && (
          <div className="mt-2 rounded-lg overflow-hidden border">
            <img
              src={formData.imagem_url}
              alt="Preview"
              className="w-full h-32 object-cover"
              onError={(e) => e.target.style.display = 'none'}
            />
          </div>
        )}
      </div>
      <div className="space-y-2">
        <Label>Link (opcional)</Label>
        <Input
          placeholder="https://..."
          value={formData.link}
          onChange={(e) => setFormData({ ...formData, link: e.target.value })}
          data-testid="input-banner-link"
        />
      </div>
      <div className="space-y-2">
        <Label>Ordem</Label>
        <Input
          type="number"
          min="0"
          value={formData.ordem}
          onChange={(e) => setFormData({ ...formData, ordem: parseInt(e.target.value) || 0 })}
          data-testid="input-banner-ordem"
        />
      </div>
      <div className="flex items-center justify-between">
        <Label>Ativo</Label>
        <Switch
          checked={formData.ativo}
          onCheckedChange={(checked) => setFormData({ ...formData, ativo: checked })}
          data-testid="switch-banner-ativo"
        />
      </div>
    </div>
  );

  return (
    <Layout title="Editar Vitrine">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <p className="text-muted-foreground">
            Configure os banners que aparecem na vitrine para os clientes
          </p>
          <Button
            onClick={() => {
              resetForm();
              setShowCreateDialog(true);
            }}
            data-testid="btn-new-banner"
          >
            <Plus className="w-4 h-4 mr-2" />
            Novo Banner
          </Button>
        </div>

        {/* Banners List */}
        {loading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    <div className="w-40 h-20 bg-muted rounded" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-muted rounded w-1/2" />
                      <div className="h-3 bg-muted rounded w-1/4" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : banners.length === 0 ? (
          <div className="text-center py-12">
            <Image className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Nenhum banner configurado</p>
            <Button
              className="mt-4"
              onClick={() => {
                resetForm();
                setShowCreateDialog(true);
              }}
            >
              Criar primeiro banner
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {banners
              .sort((a, b) => a.ordem - b.ordem)
              .map((banner) => (
                <Card key={banner.id} className={!banner.ativo ? "opacity-60" : ""}>
                  <CardContent className="p-4">
                    <div className="flex gap-4">
                      <div className="flex items-center">
                        <GripVertical className="w-5 h-5 text-muted-foreground" />
                      </div>
                      <div className="w-40 h-20 rounded overflow-hidden bg-muted flex-shrink-0">
                        <img
                          src={banner.imagem_url}
                          alt={banner.titulo}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.parentElement.innerHTML = '<div class="w-full h-full flex items-center justify-center"><span class="text-xs text-muted-foreground">Erro</span></div>';
                          }}
                        />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-medium">{banner.titulo}</h3>
                          {!banner.ativo && (
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                              <EyeOff className="w-3 h-3" />
                              Inativo
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">Ordem: {banner.ordem}</p>
                        {banner.link && (
                          <p className="text-xs text-muted-foreground truncate">
                            Link: {banner.link}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEditDialog(banner)}
                          data-testid={`btn-edit-banner-${banner.id}`}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-destructive"
                          onClick={() => {
                            setSelectedBanner(banner);
                            setShowDeleteDialog(true);
                          }}
                          data-testid={`btn-delete-banner-${banner.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
          </div>
        )}

        {/* Preview */}
        {banners.filter(b => b.ativo).length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="w-5 h-5" />
                Preview da Vitrine
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {banners
                  .filter(b => b.ativo)
                  .sort((a, b) => a.ordem - b.ordem)
                  .map((banner) => (
                    <div key={banner.id} className="aspect-[3/1] rounded-lg overflow-hidden">
                      <img
                        src={banner.imagem_url}
                        alt={banner.titulo}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Create Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Novo Banner</DialogTitle>
          </DialogHeader>
          <BannerForm />
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleCreate} data-testid="btn-submit-banner">
              Criar Banner
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Banner</DialogTitle>
          </DialogHeader>
          <BannerForm />
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleUpdate} data-testid="btn-update-banner">
              Salvar Alterações
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Banner</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir o banner "{selectedBanner?.titulo}"?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Layout>
  );
}
