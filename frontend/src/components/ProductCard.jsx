import React from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Heart, Star, MessageCircle, Share2 } from "lucide-react";
import axios from "axios";
import { toast } from "sonner";

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function ProductCard({ product, onFavoriteToggle, isFavorited = false, showActions = true, isVisitor = false }) {
  const navigate = useNavigate();

  const handleClick = async () => {
    try {
      await axios.post(`${API_URL}/api/products/${product.id}/click`);
    } catch (error) {
      console.error("Error registering click:", error);
    }
    
    if (isVisitor) {
      navigate(`/visitante?produto=${product.id}`);
    } else {
      navigate(`/cliente/produto/${product.id}`);
    }
  };

  const handleFavorite = async (e) => {
    e.stopPropagation();
    if (isVisitor) {
      toast.error("Para favoritar, cadastre-se como cliente");
      return;
    }
    
    try {
      const response = await axios.post(`${API_URL}/api/favorites/${product.id}`);
      if (onFavoriteToggle) {
        onFavoriteToggle(product.id, response.data.favorited);
      }
      toast.success(response.data.favorited ? "Adicionado aos favoritos!" : "Removido dos favoritos");
    } catch (error) {
      toast.error("Erro ao favoritar");
    }
  };

  const handleShare = (e) => {
    e.stopPropagation();
    const url = `${window.location.origin}/cliente/produto/${product.id}`;
    
    if (navigator.share) {
      navigator.share({
        title: product.nome,
        text: `Confira ${product.nome} na banca ${product.numero_banca} por R$ ${(product.promocao && product.preco_promocional ? product.preco_promocional : product.preco).toFixed(2)}`,
        url: url
      });
    } else {
      navigator.clipboard.writeText(url);
      toast.success("Link copiado!");
    }
  };

  const handleWhatsApp = (e) => {
    e.stopPropagation();
    if (isVisitor) {
      toast.error("Para contatar o vendedor, cadastre-se como cliente");
      return;
    }
    
    if (product.whatsapp_vendedor) {
      const message = encodeURIComponent(`Olá! Vi o produto "${product.nome}" na PopOferta e tenho interesse!`);
      window.open(`https://wa.me/55${product.whatsapp_vendedor}?text=${message}`, "_blank");
    } else {
      toast.error("Vendedor não configurou WhatsApp");
    }
  };

  const priceDisplay = product.promocao && product.preco_promocional 
    ? product.preco_promocional 
    : product.preco;

  return (
    <Card 
      className="product-card group cursor-pointer overflow-hidden"
      onClick={handleClick}
      data-testid={`product-card-${product.id}`}
    >
      {/* Image */}
      <div className="relative aspect-square overflow-hidden bg-muted">
        {product.fotos && product.fotos.length > 0 ? (
          <img
            src={product.fotos[0]}
            alt={product.nome}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            Sem foto
          </div>
        )}
        
        {/* Badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {product.promocao && (
            <Badge className="bg-red-600 text-white font-bold">
              PROMOÇÃO
            </Badge>
          )}
        </div>
        
        {/* Actions Overlay */}
        {showActions && (
          <div className="absolute top-2 right-2 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              size="icon"
              variant={isFavorited ? "default" : "secondary"}
              className={`w-8 h-8 rounded-full ${isFavorited ? "bg-primary" : "bg-white/90"}`}
              onClick={handleFavorite}
              data-testid={`btn-favorite-${product.id}`}
            >
              <Heart className={`w-4 h-4 ${isFavorited ? "fill-current" : ""}`} />
            </Button>
            <Button
              size="icon"
              variant="secondary"
              className="w-8 h-8 rounded-full bg-white/90"
              onClick={handleShare}
              data-testid={`btn-share-${product.id}`}
            >
              <Share2 className="w-4 h-4" />
            </Button>
          </div>
        )}
      </div>
      
      <CardContent className="p-3">
        {/* Seller Info */}
        <p className="text-xs text-muted-foreground mb-1">
          Banca {product.numero_banca} • {product.vendedor_nome}
        </p>
        
        {/* Title */}
        <h3 className="font-medium text-sm line-clamp-2 mb-2">{product.nome}</h3>
        
        {/* Rating */}
        {product.total_avaliacoes > 0 && (
          <div className="flex items-center gap-1 mb-2">
            <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
            <span className="text-xs font-medium">{product.avaliacao_media.toFixed(1)}</span>
            <span className="text-xs text-muted-foreground">({product.total_avaliacoes})</span>
          </div>
        )}
        
        {/* Price */}
        <div className="flex items-baseline gap-2">
          {product.promocao && product.preco_promocional && (
            <span className="text-xs text-muted-foreground line-through">
              R$ {product.preco.toFixed(2)}
            </span>
          )}
          <span className="text-lg font-black text-primary">
            R$ {priceDisplay.toFixed(2)}
          </span>
        </div>
        
        {/* Quick Actions */}
        {showActions && (
          <div className="flex gap-2 mt-3">
            <Button
              size="sm"
              variant="outline"
              className="flex-1 h-8 text-xs"
              onClick={handleWhatsApp}
              data-testid={`btn-whatsapp-${product.id}`}
            >
              WhatsApp
            </Button>
            <Button
              size="sm"
              className="flex-1 h-8 text-xs bg-primary hover:bg-primary/90"
              onClick={(e) => {
                e.stopPropagation();
                handleClick();
              }}
              data-testid={`btn-ver-${product.id}`}
            >
              Ver mais
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
