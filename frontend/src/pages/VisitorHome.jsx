import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTheme } from "../contexts/ThemeContext";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
import { Card, CardContent } from "../components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "../components/ui/carousel";
import ProductCard from "../components/ProductCard";
import axios from "axios";
import { toast } from "sonner";
import {
  Search,
  Moon,
  Sun,
  Store,
  ArrowLeft,
  Star,
  ChevronLeft,
  ChevronRight,
  X
} from "lucide-react";

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function VisitorHome() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { theme, toggleTheme } = useTheme();
  
  const [products, setProducts] = useState([]);
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showProductDialog, setShowProductDialog] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    const productId = searchParams.get("produto");
    if (productId) {
      fetchProductDetails(productId);
    }
  }, [searchParams]);

  const fetchData = async () => {
    try {
      const [productsRes, bannersRes] = await Promise.all([
        axios.get(`${API_URL}/api/products`),
        axios.get(`${API_URL}/api/banners`)
      ]);
      setProducts(productsRes.data.products || []);
      setBanners(bannersRes.data || []);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchProductDetails = async (productId) => {
    try {
      const response = await axios.get(`${API_URL}/api/products/${productId}`);
      setSelectedProduct(response.data);
      setShowProductDialog(true);
    } catch (error) {
      console.error("Error fetching product:", error);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!search.trim()) {
      fetchData();
      return;
    }
    
    try {
      const response = await axios.get(`${API_URL}/api/products?search=${encodeURIComponent(search)}`);
      setProducts(response.data.products || []);
    } catch (error) {
      console.error("Error searching:", error);
    }
  };

  const handleAction = () => {
    toast.error("Para usar esta função, cadastre-se como cliente");
  };

  const filteredProducts = products;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background border-b">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/")}
              data-testid="btn-back"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                <Store className="w-4 h-4 text-primary-foreground" />
              </div>
              <h1 className="font-heading font-black text-lg text-primary">PopOferta</h1>
              <Badge variant="outline" className="text-xs">Visitante</Badge>
            </div>
            
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              data-testid="theme-toggle-visitor"
            >
              {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </Button>
          </div>
          
          {/* Search */}
          <form onSubmit={handleSearch} className="mt-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar produtos..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
                data-testid="search-input-visitor"
              />
            </div>
          </form>
        </div>
      </header>

      {/* Banner Carousel */}
      {banners.length > 0 && (
        <div className="container mx-auto px-4 py-4">
          <Carousel className="w-full">
            <CarouselContent>
              {banners.map((banner) => (
                <CarouselItem key={banner.id}>
                  <div className="aspect-[3/1] rounded-xl overflow-hidden">
                    <img
                      src={banner.imagem_url}
                      alt={banner.titulo}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious />
            <CarouselNext />
          </Carousel>
        </div>
      )}

      {/* Products Grid */}
      <main className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-heading font-bold">Produtos</h2>
          <p className="text-sm text-muted-foreground">{filteredProducts.length} produtos</p>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <div className="aspect-square bg-muted" />
                <CardContent className="p-3">
                  <div className="h-4 bg-muted rounded mb-2" />
                  <div className="h-6 bg-muted rounded w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-12">
            <Store className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Nenhum produto encontrado</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isVisitor={true}
                showActions={true}
              />
            ))}
          </div>
        )}
      </main>

      {/* Product Detail Dialog */}
      <Dialog open={showProductDialog} onOpenChange={setShowProductDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedProduct?.nome}</DialogTitle>
          </DialogHeader>
          
          {selectedProduct && (
            <div className="space-y-4">
              {/* Images Carousel */}
              {selectedProduct.fotos && selectedProduct.fotos.length > 0 && (
                <Carousel className="w-full">
                  <CarouselContent>
                    {selectedProduct.fotos.map((foto, index) => (
                      <CarouselItem key={index}>
                        <div className="aspect-square rounded-lg overflow-hidden">
                          <img
                            src={foto}
                            alt={`${selectedProduct.nome} ${index + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </CarouselItem>
                    ))}
                  </CarouselContent>
                  <CarouselPrevious />
                  <CarouselNext />
                </Carousel>
              )}

              {/* Info */}
              <div>
                <p className="text-sm text-muted-foreground">
                  Banca {selectedProduct.numero_banca} • {selectedProduct.vendedor_nome}
                </p>
                
                {selectedProduct.total_avaliacoes > 0 && (
                  <div className="flex items-center gap-1 mt-1">
                    <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                    <span className="font-medium">{selectedProduct.avaliacao_media?.toFixed(1)}</span>
                    <span className="text-muted-foreground">({selectedProduct.total_avaliacoes} avaliações)</span>
                  </div>
                )}
                
                <div className="flex items-baseline gap-2 mt-2">
                  {selectedProduct.promocao && selectedProduct.preco_promocional && (
                    <span className="text-muted-foreground line-through">
                      R$ {selectedProduct.preco.toFixed(2)}
                    </span>
                  )}
                  <span className="text-2xl font-black text-primary">
                    R$ {(selectedProduct.promocao && selectedProduct.preco_promocional 
                      ? selectedProduct.preco_promocional 
                      : selectedProduct.preco).toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Description */}
              <div>
                <h3 className="font-bold mb-2">Descrição</h3>
                <p className="text-muted-foreground whitespace-pre-wrap">{selectedProduct.descricao}</p>
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <Button
                  className="flex-1 bg-primary hover:bg-primary/90"
                  onClick={handleAction}
                  data-testid="btn-chat-visitor"
                >
                  Enviar mensagem
                </Button>
                <Button
                  variant="outline"
                  onClick={handleAction}
                  data-testid="btn-whatsapp-visitor"
                >
                  WhatsApp
                </Button>
              </div>
              
              <p className="text-xs text-center text-muted-foreground">
                Para enviar mensagem, cadastre-se como cliente
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Footer */}
      <footer className="p-4 text-center text-xs text-muted-foreground border-t">
        <p>PopOferta é uma plataforma de divulgação. Cada vendedor é responsável pelo produto que está vendendo.</p>
        <p>Nós apenas conectamos o cliente ao vendedor.</p>
      </footer>
    </div>
  );
}
