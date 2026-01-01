import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import Layout from "../../components/Layout";
import ProductCard from "../../components/ProductCard";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Badge } from "../../components/ui/badge";
import { Card, CardContent } from "../../components/ui/card";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "../../components/ui/carousel";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../components/ui/select";
import axios from "axios";
import { toast } from "sonner";
import { Search, Filter, Sparkles, Tag } from "lucide-react";

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function ClienteHome() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  
  const [products, setProducts] = useState([]);
  const [banners, setBanners] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoria, setCategoria] = useState("");
  const [showPromo, setShowPromo] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    try {
      const [productsRes, bannersRes, favoritesRes] = await Promise.all([
        axios.get(`${API_URL}/api/products`),
        axios.get(`${API_URL}/api/banners`),
        axios.get(`${API_URL}/api/favorites`)
      ]);
      setProducts(productsRes.data.products || []);
      setBanners(bannersRes.data || []);
      setFavorites(favoritesRes.data.map(f => f.id) || []);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      let url = `${API_URL}/api/products?`;
      const params = [];
      
      if (search.trim()) params.push(`search=${encodeURIComponent(search)}`);
      if (categoria && categoria !== "all") params.push(`categoria=${encodeURIComponent(categoria)}`);
      if (showPromo) params.push(`promocao=true`);
      
      const response = await axios.get(url + params.join("&"));
      setProducts(response.data.products || []);
    } catch (error) {
      console.error("Error searching:", error);
      toast.error("Erro na busca");
    } finally {
      setLoading(false);
    }
  };

  const handleFavoriteToggle = (productId, favorited) => {
    if (favorited) {
      setFavorites([...favorites, productId]);
    } else {
      setFavorites(favorites.filter(id => id !== productId));
    }
  };

  const categories = [...new Set(products.map(p => p.categoria).filter(Boolean))];

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center">Carregando...</div>;
  }

  return (
    <Layout title="Vitrine">
      {/* Banner Carousel */}
      {banners.length > 0 && (
        <div className="mb-8">
          <Carousel className="w-full">
            <CarouselContent>
              {banners.map((banner) => (
                <CarouselItem key={banner.id}>
                  <div className="aspect-[3/1] md:aspect-[4/1] rounded-xl overflow-hidden">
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

      {/* Search and Filters */}
      <div className="mb-6 space-y-4">
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar produtos, categorias..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
              data-testid="search-input"
            />
          </div>
          <Button type="submit" data-testid="btn-search">
            Buscar
          </Button>
        </form>
        
        <div className="flex flex-wrap gap-2">
          <Select value={categoria} onValueChange={setCategoria}>
            <SelectTrigger className="w-40" data-testid="select-categoria">
              <SelectValue placeholder="Categoria" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat} value={cat}>{cat}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Button
            variant={showPromo ? "default" : "outline"}
            size="sm"
            onClick={() => setShowPromo(!showPromo)}
            className="flex items-center gap-2"
            data-testid="btn-promo-filter"
          >
            <Tag className="w-4 h-4" />
            Promoções
          </Button>
        </div>
      </div>

      {/* Products Grid */}
      <div className="space-y-6">
        {/* Promotions Section */}
        {products.some(p => p.promocao) && !showPromo && (
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-yellow-500" />
              <h2 className="text-xl font-heading font-bold">Promoções</h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {products.filter(p => p.promocao).slice(0, 4).map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isFavorited={favorites.includes(product.id)}
                  onFavoriteToggle={handleFavoriteToggle}
                />
              ))}
            </div>
          </div>
        )}

        {/* All Products */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-heading font-bold">
              {showPromo ? "Produtos em Promoção" : "Todos os Produtos"}
            </h2>
            <Badge variant="outline">{products.length} produtos</Badge>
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
          ) : products.length === 0 ? (
            <div className="text-center py-12">
              <Filter className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Nenhum produto encontrado</p>
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => {
                  setSearch("");
                  setCategoria("");
                  setShowPromo(false);
                  fetchData();
                }}
              >
                Limpar filtros
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {(showPromo ? products.filter(p => p.promocao) : products).map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isFavorited={favorites.includes(product.id)}
                  onFavoriteToggle={handleFavoriteToggle}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
