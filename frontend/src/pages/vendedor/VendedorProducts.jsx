import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import Layout from "../../components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Textarea } from "../../components/ui/textarea";
import { Label } from "../../components/ui/label";
import { Badge } from "../../components/ui/badge";
import { Switch } from "../../components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../../components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../components/ui/alert-dialog";
import axios from "axios";
import { toast } from "sonner";
import { Plus, Edit, Trash2, Pause, Play, Tag, Eye, MousePointer, ShoppingCart, Package, Mic, X, Image, Settings } from "lucide-react";

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function VendedorProducts() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showWhatsAppDialog, setShowWhatsAppDialog] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isListening, setIsListening] = useState(false);
  const [activeField, setActiveField] = useState(null);
  
  // Form state
  const [formData, setFormData] = useState({
    nome: "",
    descricao: "",
    preco: "",
    estoque: "",
    categoria: "",
    fotos: [],
    promocao: false,
    preco_promocional: "",
    whatsapp_vendedor: ""
  });
  
  const [newPhotoUrl, setNewPhotoUrl] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");

  useEffect(() => {
    if (!authLoading && (!user || user.tipo !== "vendedor")) {
      navigate("/");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user && user.tipo === "vendedor") {
      fetchProducts();
    }
  }, [user]);

  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/products?vendedor_id=${user.id}`);
      setProducts(response.data.products || []);
    } catch (error) {
      console.error("Error fetching products:", error);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      nome: "",
      descricao: "",
      preco: "",
      estoque: "",
      categoria: "",
      fotos: [],
      promocao: false,
      preco_promocional: "",
      whatsapp_vendedor: user?.whatsapp || ""
    });
    setNewPhotoUrl("");
  };

  const handleCreateProduct = async () => {
    if (!formData.nome || !formData.descricao || !formData.preco || !formData.estoque) {
      toast.error("Preencha os campos obrigatórios");
      return;
    }
    
    try {
      await axios.post(`${API_URL}/api/products`, {
        ...formData,
        preco: parseFloat(formData.preco),
        estoque: parseInt(formData.estoque),
        preco_promocional: formData.preco_promocional ? parseFloat(formData.preco_promocional) : null
      });
      
      toast.success("Produto criado com sucesso!");
      setShowCreateDialog(false);
      resetForm();
      fetchProducts();
    } catch (error) {
      toast.error("Erro ao criar produto");
    }
  };

  const handleEditProduct = async () => {
    if (!selectedProduct) return;
    
    try {
      await axios.put(`${API_URL}/api/products/${selectedProduct.id}`, {
        ...formData,
        preco: parseFloat(formData.preco),
        estoque: parseInt(formData.estoque),
        preco_promocional: formData.preco_promocional ? parseFloat(formData.preco_promocional) : null
      });
      
      toast.success("Produto atualizado com sucesso!");
      setShowEditDialog(false);
      setSelectedProduct(null);
      fetchProducts();
    } catch (error) {
      toast.error("Erro ao atualizar produto");
    }
  };

  const handleDeleteProduct = async () => {
    if (!selectedProduct) return;
    
    try {
      await axios.delete(`${API_URL}/api/products/${selectedProduct.id}`);
      toast.success("Produto excluído com sucesso!");
      setShowDeleteDialog(false);
      setSelectedProduct(null);
      fetchProducts();
    } catch (error) {
      toast.error("Erro ao excluir produto");
    }
  };

  const handleTogglePause = async (product) => {
    try {
      await axios.put(`${API_URL}/api/products/${product.id}`, {
        pausado: !product.pausado
      });
      toast.success(product.pausado ? "Produto reativado!" : "Produto pausado!");
      fetchProducts();
    } catch (error) {
      toast.error("Erro ao alterar status");
    }
  };

  const handleAddPhoto = () => {
    if (newPhotoUrl.trim()) {
      setFormData({
        ...formData,
        fotos: [...formData.fotos, newPhotoUrl.trim()]
      });
      setNewPhotoUrl("");
    }
  };

  const handleRemovePhoto = (index) => {
    setFormData({
      ...formData,
      fotos: formData.fotos.filter((_, i) => i !== index)
    });
  };

  const openEditDialog = (product) => {
    setSelectedProduct(product);
    setFormData({
      nome: product.nome,
      descricao: product.descricao,
      preco: product.preco.toString(),
      estoque: product.estoque.toString(),
      categoria: product.categoria || "",
      fotos: product.fotos || [],
      promocao: product.promocao || false,
      preco_promocional: product.preco_promocional?.toString() || "",
      whatsapp_vendedor: product.whatsapp_vendedor || ""
    });
    setShowEditDialog(true);
  };

  const openWhatsAppDialog = (product) => {
    setSelectedProduct(product);
    setWhatsappNumber(product.whatsapp_vendedor || "");
    setShowWhatsAppDialog(true);
  };

  const handleSaveWhatsApp = async () => {
    if (!selectedProduct) return;
    
    try {
      await axios.put(`${API_URL}/api/products/${selectedProduct.id}`, {
        whatsapp_vendedor: whatsappNumber.replace(/\D/g, "")
      });
      toast.success("WhatsApp configurado!");
      setShowWhatsAppDialog(false);
      fetchProducts();
    } catch (error) {
      toast.error("Erro ao configurar WhatsApp");
    }
  };

  // Voice input (Web Speech API)
  const startVoiceInput = (field) => {
    if (!("webkitSpeechRecognition" in window)) {
      toast.error("Seu navegador não suporta entrada por voz");
      return;
    }
    
    const recognition = new window.webkitSpeechRecognition();
    recognition.lang = "pt-BR";
    recognition.continuous = false;
    
    recognition.onstart = () => {
      setIsListening(true);
      setActiveField(field);
    };
    
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setFormData({
        ...formData,
        [field]: formData[field] + " " + transcript
      });
    };
    
    recognition.onend = () => {
      setIsListening(false);
      setActiveField(null);
    };
    
    recognition.start();
  };

  const formatPhone = (value) => {
    const numbers = value.replace(/\D/g, "");
    return numbers
      .replace(/(\d{2})(\d)/, "($1) $2")
      .replace(/(\d{5})(\d)/, "$1-$2")
      .replace(/(-\d{4})\d+?$/, "$1");
  };

  const ProductForm = ({ isEdit = false }) => (
    <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
      <div className="space-y-2">
        <Label>Nome do Produto *</Label>
        <div className="flex gap-2">
          <Input
            placeholder="Ex: Tênis Nike Air Max"
            value={formData.nome}
            onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
            data-testid="input-product-name"
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => startVoiceInput("nome")}
            className={isListening && activeField === "nome" ? "bg-red-100" : ""}
          >
            <Mic className="w-4 h-4" />
          </Button>
        </div>
      </div>
      
      <div className="space-y-2">
        <Label>Descrição *</Label>
        <div className="flex gap-2">
          <Textarea
            placeholder="Descreva seu produto em detalhes..."
            value={formData.descricao}
            onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
            rows={4}
            data-testid="input-product-description"
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => startVoiceInput("descricao")}
            className={isListening && activeField === "descricao" ? "bg-red-100" : ""}
          >
            <Mic className="w-4 h-4" />
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Dica: Você pode escrever do jeito que quiser, com linhas em branco, emojis, etc.
        </p>
      </div>
      
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Preço (R$) *</Label>
          <Input
            type="number"
            step="0.01"
            placeholder="99.90"
            value={formData.preco}
            onChange={(e) => setFormData({ ...formData, preco: e.target.value })}
            data-testid="input-product-price"
          />
        </div>
        <div className="space-y-2">
          <Label>Estoque *</Label>
          <Input
            type="number"
            placeholder="10"
            value={formData.estoque}
            onChange={(e) => setFormData({ ...formData, estoque: e.target.value })}
            data-testid="input-product-stock"
          />
        </div>
      </div>
      
      <div className="space-y-2">
        <Label>Categoria (opcional)</Label>
        <Input
          placeholder="Ex: Calçados, Eletrônicos..."
          value={formData.categoria}
          onChange={(e) => setFormData({ ...formData, categoria: e.target.value })}
          data-testid="input-product-category"
        />
      </div>
      
      {/* Photos */}
      <div className="space-y-2">
        <Label>Fotos</Label>
        <div className="flex gap-2">
          <Input
            placeholder="URL da foto"
            value={newPhotoUrl}
            onChange={(e) => setNewPhotoUrl(e.target.value)}
            data-testid="input-photo-url"
          />
          <Button type="button" onClick={handleAddPhoto} variant="outline">
            <Plus className="w-4 h-4" />
          </Button>
        </div>
        {formData.fotos.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {formData.fotos.map((foto, index) => (
              <div key={index} className="relative group">
                <img
                  src={foto}
                  alt={`Foto ${index + 1}`}
                  className="w-16 h-16 object-cover rounded"
                />
                <button
                  type="button"
                  className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => handleRemovePhoto(index)}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
      
      {/* WhatsApp */}
      <div className="space-y-2">
        <Label>WhatsApp para contato</Label>
        <Input
          placeholder="(00) 00000-0000"
          value={formatPhone(formData.whatsapp_vendedor)}
          onChange={(e) => setFormData({ ...formData, whatsapp_vendedor: e.target.value.replace(/\D/g, "") })}
          maxLength={15}
          data-testid="input-product-whatsapp"
        />
      </div>
      
      {/* Promotion */}
      <div className="space-y-4 p-4 border rounded-lg">
        <div className="flex items-center justify-between">
          <div>
            <Label>Ativar Promoção</Label>
            <p className="text-xs text-muted-foreground">Todos os clientes serão notificados</p>
          </div>
          <Switch
            checked={formData.promocao}
            onCheckedChange={(checked) => setFormData({ ...formData, promocao: checked })}
            data-testid="switch-promotion"
          />
        </div>
        
        {formData.promocao && (
          <div className="space-y-2">
            <Label>Preço Promocional (R$)</Label>
            <Input
              type="number"
              step="0.01"
              placeholder="79.90"
              value={formData.preco_promocional}
              onChange={(e) => setFormData({ ...formData, preco_promocional: e.target.value })}
              data-testid="input-promo-price"
            />
          </div>
        )}
      </div>
    </div>
  );

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center">Carregando...</div>;
  }

  return (
    <Layout title="Meus Produtos">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <p className="text-muted-foreground">{products.length} produtos</p>
          <Button
            onClick={() => {
              resetForm();
              setShowCreateDialog(true);
            }}
            data-testid="btn-new-product"
          >
            <Plus className="w-4 h-4 mr-2" />
            Novo Produto
          </Button>
        </div>

        {/* Products List */}
        {loading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    <div className="w-24 h-24 bg-muted rounded" />
                    <div className="flex-1 space-y-2">
                      <div className="h-5 bg-muted rounded w-1/2" />
                      <div className="h-4 bg-muted rounded w-1/4" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-12">
            <Package className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Você ainda não tem produtos</p>
            <Button
              className="mt-4"
              onClick={() => {
                resetForm();
                setShowCreateDialog(true);
              }}
            >
              Criar primeiro produto
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {products.map((product) => (
              <Card key={product.id} className={product.pausado ? "opacity-60" : ""}>
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    {product.fotos && product.fotos[0] ? (
                      <img
                        src={product.fotos[0]}
                        alt={product.nome}
                        className="w-24 h-24 object-cover rounded-lg"
                      />
                    ) : (
                      <div className="w-24 h-24 bg-muted rounded-lg flex items-center justify-center">
                        <Package className="w-8 h-8 text-muted-foreground" />
                      </div>
                    )}
                    
                    <div className="flex-1">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-medium">{product.nome}</h3>
                            {product.pausado && (
                              <Badge variant="secondary">Pausado</Badge>
                            )}
                            {product.promocao && (
                              <Badge className="bg-red-600">Promoção</Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {product.descricao}
                          </p>
                        </div>
                        <div className="text-right">
                          {product.promocao && product.preco_promocional ? (
                            <>
                              <p className="text-sm text-muted-foreground line-through">
                                R$ {product.preco.toFixed(2)}
                              </p>
                              <p className="text-lg font-bold text-primary">
                                R$ {product.preco_promocional.toFixed(2)}
                              </p>
                            </>
                          ) : (
                            <p className="text-lg font-bold text-primary">
                              R$ {product.preco.toFixed(2)}
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground">
                            Estoque: {product.estoque}
                          </p>
                        </div>
                      </div>
                      
                      {/* Stats */}
                      <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Eye className="w-4 h-4" />
                          {product.visualizacoes}
                        </span>
                        <span className="flex items-center gap-1">
                          <MousePointer className="w-4 h-4" />
                          {product.cliques}
                        </span>
                        <span className="flex items-center gap-1">
                          <ShoppingCart className="w-4 h-4" />
                          {product.vendas}
                        </span>
                      </div>
                      
                      {/* Actions */}
                      <div className="flex items-center gap-2 mt-3">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openEditDialog(product)}
                          data-testid={`btn-edit-${product.id}`}
                        >
                          <Edit className="w-4 h-4 mr-1" />
                          Editar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleTogglePause(product)}
                          data-testid={`btn-pause-${product.id}`}
                        >
                          {product.pausado ? (
                            <>
                              <Play className="w-4 h-4 mr-1" />
                              Ativar
                            </>
                          ) : (
                            <>
                              <Pause className="w-4 h-4 mr-1" />
                              Pausar
                            </>
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openWhatsAppDialog(product)}
                          data-testid={`btn-whatsapp-config-${product.id}`}
                        >
                          <Settings className="w-4 h-4 mr-1" />
                          WhatsApp
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-destructive hover:text-destructive"
                          onClick={() => {
                            setSelectedProduct(product);
                            setShowDeleteDialog(true);
                          }}
                          data-testid={`btn-delete-${product.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Create Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Novo Produto</DialogTitle>
          </DialogHeader>
          <ProductForm />
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleCreateProduct} data-testid="btn-submit-product">
              Criar Produto
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Editar Produto</DialogTitle>
          </DialogHeader>
          <ProductForm isEdit />
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleEditProduct} data-testid="btn-update-product">
              Salvar Alterações
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Produto</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir "{selectedProduct?.nome}"? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteProduct} className="bg-destructive text-destructive-foreground">
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* WhatsApp Config Dialog */}
      <Dialog open={showWhatsAppDialog} onOpenChange={setShowWhatsAppDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Configurar WhatsApp</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Configure o número de WhatsApp para os clientes entrarem em contato sobre este produto.
            </p>
            <div className="space-y-2">
              <Label>Número do WhatsApp</Label>
              <Input
                placeholder="(00) 00000-0000"
                value={formatPhone(whatsappNumber)}
                onChange={(e) => setWhatsappNumber(e.target.value.replace(/\D/g, ""))}
                maxLength={15}
                data-testid="input-whatsapp-config"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowWhatsAppDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSaveWhatsApp} data-testid="btn-save-whatsapp">
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
