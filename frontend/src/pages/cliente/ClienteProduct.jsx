import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import Layout from "../../components/Layout";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Textarea } from "../../components/ui/textarea";
import { Badge } from "../../components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "../../components/ui/dialog";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "../../components/ui/carousel";
import { Label } from "../../components/ui/label";
import { Separator } from "../../components/ui/separator";
import axios from "axios";
import { toast } from "sonner";
import {
  Heart,
  Star,
  MessageCircle,
  Share2,
  ShoppingCart,
  AlertTriangle,
  Send,
  ArrowLeft,
  Store,
  Package,
  ChevronLeft,
  ChevronRight,
  X,
  Image,
  Mic,
  Video as VideoIcon
} from "lucide-react";

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function ClienteProduct() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const chatEndRef = useRef(null);
  
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isFavorited, setIsFavorited] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [showImageModal, setShowImageModal] = useState(false);
  
  // Chat state
  const [chatMessages, setChatMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  
  // Question state
  const [showQuestionDialog, setShowQuestionDialog] = useState(false);
  const [question, setQuestion] = useState("");
  
  // Review state
  const [showReviewDialog, setShowReviewDialog] = useState(false);
  const [reviewProductRating, setReviewProductRating] = useState(5);
  const [reviewSellerRating, setReviewSellerRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  
  // Report state
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportDescription, setReportDescription] = useState("");
  
  // Order state
  const [showOrderDialog, setShowOrderDialog] = useState(false);
  const [orderQuantity, setOrderQuantity] = useState(1);

  useEffect(() => {
    fetchProduct();
  }, [id]);

  useEffect(() => {
    if (product) {
      fetchChat();
    }
  }, [product]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  const fetchProduct = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/products/${id}`);
      setProduct(response.data);
      setIsFavorited(response.data.is_favorited);
    } catch (error) {
      console.error("Error fetching product:", error);
      toast.error("Produto não encontrado");
      navigate("/cliente");
    } finally {
      setLoading(false);
    }
  };

  const fetchChat = async () => {
    if (!product) return;
    
    try {
      const usersSorted = [user.id, product.vendedor_id].sort();
      const chatId = `${usersSorted[0]}_${usersSorted[1]}_${product.id}`;
      const response = await axios.get(`${API_URL}/api/messages/${chatId}`);
      setChatMessages(response.data.messages || []);
    } catch (error) {
      console.error("Error fetching chat:", error);
    }
  };

  const handleFavorite = async () => {
    try {
      const response = await axios.post(`${API_URL}/api/favorites/${id}`);
      setIsFavorited(response.data.favorited);
      toast.success(response.data.favorited ? "Adicionado aos favoritos!" : "Removido dos favoritos");
    } catch (error) {
      toast.error("Erro ao favoritar");
    }
  };

  const handleShare = () => {
    const url = window.location.href;
    
    if (navigator.share) {
      navigator.share({
        title: product.nome,
        text: `Confira ${product.nome} na banca ${product.numero_banca} por R$ ${getPrice().toFixed(2)}`,
        url: url
      });
    } else {
      navigator.clipboard.writeText(url);
      toast.success("Link copiado!");
    }
  };

  const handleWhatsApp = () => {
    if (product.whatsapp_vendedor) {
      const message = encodeURIComponent(`Olá! Vi o produto "${product.nome}" na PopOferta e tenho interesse!`);
      window.open(`https://wa.me/55${product.whatsapp_vendedor}?text=${message}`, "_blank");
    } else {
      toast.error("Vendedor não configurou WhatsApp");
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;
    
    setSendingMessage(true);
    try {
      await axios.post(`${API_URL}/api/messages`, {
        produto_id: product.id,
        destinatario_id: product.vendedor_id,
        conteudo: newMessage,
        tipo: "texto"
      });
      
      setNewMessage("");
      fetchChat();
      toast.success("Mensagem enviada!");
    } catch (error) {
      toast.error("Erro ao enviar mensagem");
    } finally {
      setSendingMessage(false);
    }
  };

  const handleSendQuestion = async () => {
    if (!question.trim()) return;
    
    try {
      await axios.post(`${API_URL}/api/questions`, {
        produto_id: product.id,
        pergunta: question
      });
      
      setQuestion("");
      setShowQuestionDialog(false);
      toast.success("Pergunta enviada!");
    } catch (error) {
      toast.error("Erro ao enviar pergunta");
    }
  };

  const handleSubmitReview = async () => {
    try {
      await axios.post(`${API_URL}/api/reviews`, {
        produto_id: product.id,
        nota_produto: reviewProductRating,
        nota_vendedor: reviewSellerRating,
        comentario: reviewComment
      });
      
      setShowReviewDialog(false);
      fetchProduct();
      toast.success("Avaliação enviada!");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao enviar avaliação");
    }
  };

  const handleSubmitReport = async () => {
    if (!reportReason.trim() || !reportDescription.trim()) {
      toast.error("Preencha todos os campos");
      return;
    }
    
    try {
      await axios.post(`${API_URL}/api/reports`, {
        vendedor_id: product.vendedor_id,
        motivo: reportReason,
        descricao: reportDescription,
        anexos: []
      });
      
      setShowReportDialog(false);
      setReportReason("");
      setReportDescription("");
      toast.success("Denúncia enviada!");
    } catch (error) {
      toast.error("Erro ao enviar denúncia");
    }
  };

  const handleOrder = async () => {
    try {
      await axios.post(`${API_URL}/api/orders`, {
        produto_id: product.id,
        quantidade: orderQuantity
      });
      
      setShowOrderDialog(false);
      toast.success("Pedido realizado com sucesso!");
      navigate("/cliente/pedidos");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao fazer pedido");
    }
  };

  const getPrice = () => {
    if (product?.promocao && product?.preco_promocional) {
      return product.preco_promocional;
    }
    return product?.preco || 0;
  };

  const StarRating = ({ value, onChange, disabled = false }) => (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={disabled}
          onClick={() => onChange && onChange(star)}
          className={`${disabled ? "cursor-default" : "cursor-pointer"}`}
        >
          <Star
            className={`w-6 h-6 ${star <= value ? "fill-yellow-400 text-yellow-400" : "text-gray-300"}`}
          />
        </button>
      ))}
    </div>
  );

  if (loading) {
    return (
      <Layout title="Carregando...">
        <div className="animate-pulse space-y-4">
          <div className="aspect-square bg-muted rounded-xl" />
          <div className="h-8 bg-muted rounded w-3/4" />
          <div className="h-6 bg-muted rounded w-1/2" />
        </div>
      </Layout>
    );
  }

  if (!product) {
    return (
      <Layout title="Produto não encontrado">
        <div className="text-center py-12">
          <Package className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">Produto não encontrado</p>
          <Button className="mt-4" onClick={() => navigate("/cliente")}>
            Voltar à Vitrine
          </Button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title={product.nome}>
      <div className="grid lg:grid-cols-2 gap-8">
        {/* Left Column - Images */}
        <div className="space-y-4">
          {/* Main Carousel */}
          {product.fotos && product.fotos.length > 0 ? (
            <Carousel className="w-full">
              <CarouselContent>
                {product.fotos.map((foto, index) => (
                  <CarouselItem key={index}>
                    <div
                      className="aspect-square rounded-xl overflow-hidden cursor-pointer"
                      onClick={() => {
                        setSelectedImage(index);
                        setShowImageModal(true);
                      }}
                    >
                      <img
                        src={foto}
                        alt={`${product.nome} ${index + 1}`}
                        className="w-full h-full object-cover hover:scale-105 transition-transform"
                      />
                    </div>
                  </CarouselItem>
                ))}
              </CarouselContent>
              <CarouselPrevious />
              <CarouselNext />
            </Carousel>
          ) : (
            <div className="aspect-square bg-muted rounded-xl flex items-center justify-center">
              <Package className="w-16 h-16 text-muted-foreground" />
            </div>
          )}

          {/* Thumbnails */}
          {product.fotos && product.fotos.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-2">
              {product.fotos.map((foto, index) => (
                <button
                  key={index}
                  className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 border-2 border-transparent hover:border-primary transition-colors"
                  onClick={() => {
                    setSelectedImage(index);
                    setShowImageModal(true);
                  }}
                >
                  <img
                    src={foto}
                    alt={`Thumb ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Column - Info */}
        <div className="space-y-6">
          {/* Badges */}
          <div className="flex flex-wrap gap-2">
            {product.promocao && (
              <Badge className="bg-red-600 text-white">PROMOÇÃO</Badge>
            )}
            {product.categoria && (
              <Badge variant="outline">{product.categoria}</Badge>
            )}
          </div>

          {/* Title & Seller */}
          <div>
            <h1 className="text-2xl font-heading font-bold mb-2">{product.nome}</h1>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Store className="w-4 h-4" />
              <span>Banca {product.numero_banca}</span>
              <span>•</span>
              <span>{product.vendedor_nome}</span>
            </div>
          </div>

          {/* Rating */}
          {product.total_avaliacoes > 0 && (
            <div className="flex items-center gap-2">
              <StarRating value={Math.round(product.avaliacao_media)} disabled />
              <span className="font-medium">{product.avaliacao_media?.toFixed(1)}</span>
              <span className="text-muted-foreground">({product.total_avaliacoes} avaliações)</span>
            </div>
          )}

          {/* Price */}
          <div className="space-y-1">
            {product.promocao && product.preco_promocional && (
              <p className="text-lg text-muted-foreground line-through">
                R$ {product.preco.toFixed(2)}
              </p>
            )}
            <p className="text-3xl font-black text-primary">
              R$ {getPrice().toFixed(2)}
            </p>
            {product.estoque > 0 ? (
              <p className="text-sm text-green-600">Em estoque ({product.estoque} disponíveis)</p>
            ) : (
              <p className="text-sm text-red-600">Sem estoque</p>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-3">
            <Button
              className="flex-1 min-w-[140px] bg-primary hover:bg-primary/90"
              onClick={handleWhatsApp}
              data-testid="btn-whatsapp"
            >
              <MessageCircle className="w-4 h-4 mr-2" />
              WhatsApp
            </Button>
            <Button
              variant="outline"
              className="flex-1 min-w-[140px]"
              onClick={() => {
                document.getElementById('chat-section')?.scrollIntoView({ behavior: 'smooth' });
              }}
              data-testid="btn-chat"
            >
              <Send className="w-4 h-4 mr-2" />
              Enviar Mensagem
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={handleFavorite}
              data-testid="btn-favorite"
            >
              <Heart className={`w-5 h-5 ${isFavorited ? "fill-primary text-primary" : ""}`} />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={handleShare}}
              data-testid="btn-share"
            >
              <Share2 className="w-5 h-5" />
            </Button>
          </div>

          {/* Description */}
          <div>
            <h2 className="font-bold mb-2">Descrição</h2>
            <p className="text-muted-foreground whitespace-pre-wrap">{product.descricao}</p>
          </div>

          <Separator />

          {/* Chat Section */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <MessageCircle className="w-5 h-5" />
                  Chat com vendedor
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowQuestionDialog(true)}
                  data-testid="btn-pergunta"
                >
                  Fazer pergunta
                </Button>
              </div>
              {/* Product info header in chat */}
              <div className="flex items-center gap-3 p-2 bg-muted rounded-lg mt-2">
                {product.fotos && product.fotos[0] && (
                  <img
                    src={product.fotos[0]}
                    alt={product.nome}
                    className="w-10 h-10 rounded object-cover"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{product.nome}</p>
                  <p className="text-xs text-muted-foreground">R$ {getPrice().toFixed(2)}</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {/* Messages */}
              <div className="h-64 overflow-y-auto space-y-3 mb-4 p-2 border rounded-lg bg-background">
                {chatMessages.length === 0 ? (
                  <p className="text-center text-muted-foreground text-sm py-8">
                    Inicie uma conversa com o vendedor
                  </p>
                ) : (
                  chatMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.remetente_id === user.id ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`chat-bubble px-4 py-2 max-w-[75%] ${
                          msg.remetente_id === user.id
                            ? "chat-bubble-sent"
                            : "chat-bubble-received"
                        }`}
                      >
                        <p className="text-sm">{msg.conteudo}</p>
                        <p className="text-[10px] opacity-70 mt-1">
                          {new Date(msg.created_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                        </p>
                      </div>
                    </div>
                  ))
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Message Input */}
              <div className="flex gap-2">
                <Input
                  placeholder="Digite sua mensagem..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
                  data-testid="input-chat"
                />
                <Button
                  size="icon"
                  onClick={handleSendMessage}
                  disabled={sendingMessage || !newMessage.trim()}
                  data-testid="btn-send-message"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Reviews Section */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Avaliações</CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowReviewDialog(true)}
                  data-testid="btn-avaliar"
                >
                  Avaliar
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {product.reviews && product.reviews.length > 0 ? (
                <div className="space-y-4">
                  {product.reviews.map((review) => (
                    <div key={review.id} className="border-b last:border-0 pb-4 last:pb-0">
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-medium">{review.cliente_nome}</p>
                        <StarRating value={review.nota_produto} disabled />
                      </div>
                      <p className="text-sm text-muted-foreground">{review.comentario}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(review.created_at).toLocaleDateString("pt-BR")}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-4">
                  Nenhuma avaliação ainda
                </p>
              )}
            </CardContent>
          </Card>

          {/* Report Button */}
          <Button
            variant="ghost"
            className="w-full text-destructive hover:text-destructive"
            onClick={() => setShowReportDialog(true)}
            data-testid="btn-denunciar"
          >
            <AlertTriangle className="w-4 h-4 mr-2" />
            Denunciar
          </Button>
        </div>
      </div>

      {/* Image Modal */}
      <Dialog open={showImageModal} onOpenChange={setShowImageModal}>
        <DialogContent className="max-w-4xl p-0 bg-black/90">
          <DialogHeader className="sr-only">
            <DialogTitle>Visualizar Imagem</DialogTitle>
          </DialogHeader>
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-2 right-2 text-white z-10"
            onClick={() => setShowImageModal(false)}
          >
            <X className="w-6 h-6" />
          </Button>
          {product.fotos && selectedImage !== null && (
            <div className="relative">
              <img
                src={product.fotos[selectedImage]}
                alt={product.nome}
                className="w-full max-h-[80vh] object-contain"
              />
              {product.fotos.length > 1 && (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute left-2 top-1/2 -translate-y-1/2 text-white bg-black/50"
                    onClick={() => setSelectedImage((prev) => (prev === 0 ? product.fotos.length - 1 : prev - 1))}
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-white bg-black/50"
                    onClick={() => setSelectedImage((prev) => (prev === product.fotos.length - 1 ? 0 : prev + 1))}
                  >
                    <ChevronRight className="w-6 h-6" />
                  </Button>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Question Dialog */}
      <Dialog open={showQuestionDialog} onOpenChange={setShowQuestionDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Fazer uma pergunta</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
              {product.fotos && product.fotos[0] && (
                <img
                  src={product.fotos[0]}
                  alt={product.nome}
                  className="w-12 h-12 rounded object-cover"
                />
              )}
              <div>
                <p className="font-medium">{product.nome}</p>
                <p className="text-sm text-muted-foreground">R$ {getPrice().toFixed(2)}</p>
              </div>
            </div>
            <Textarea
              placeholder="Digite sua pergunta..."
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              rows={4}
              data-testid="input-question"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowQuestionDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSendQuestion} data-testid="btn-submit-question">
              Enviar Pergunta
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Review Dialog */}
      <Dialog open={showReviewDialog} onOpenChange={setShowReviewDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Avaliar</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Avaliação do Produto</Label>
              <StarRating value={reviewProductRating} onChange={setReviewProductRating} />
            </div>
            <div>
              <Label>Avaliação do Vendedor</Label>
              <StarRating value={reviewSellerRating} onChange={setReviewSellerRating} />
            </div>
            <div>
              <Label>Comentário</Label>
              <Textarea
                placeholder="Conte sua experiência..."
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                rows={4}
                data-testid="input-review"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowReviewDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSubmitReview} data-testid="btn-submit-review">
              Enviar Avaliação
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Report Dialog */}
      <Dialog open={showReportDialog} onOpenChange={setShowReportDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-5 h-5" />
              Denunciar Vendedor
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Motivo</Label>
              <Input
                placeholder="Ex: Produto falsificado, golpe..."
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                data-testid="input-report-reason"
              />
            </div>
            <div>
              <Label>Descrição</Label>
              <Textarea
                placeholder="Descreva o ocorrido em detalhes..."
                value={reportDescription}
                onChange={(e) => setReportDescription(e.target.value)}
                rows={4}
                data-testid="input-report-description"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowReportDialog(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleSubmitReport} data-testid="btn-submit-report">
              Enviar Denúncia
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Order Dialog */}
      <Dialog open={showOrderDialog} onOpenChange={setShowOrderDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar Pedido</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
              {product.fotos && product.fotos[0] && (
                <img
                  src={product.fotos[0]}
                  alt={product.nome}
                  className="w-16 h-16 rounded object-cover"
                />
              )}
              <div>
                <p className="font-medium">{product.nome}</p>
                <p className="text-lg font-bold text-primary">R$ {getPrice().toFixed(2)}</p>
              </div>
            </div>
            <div>
              <Label>Quantidade</Label>
              <Input
                type="number"
                min={1}
                max={product.estoque}
                value={orderQuantity}
                onChange={(e) => setOrderQuantity(parseInt(e.target.value) || 1)}
                data-testid="input-quantity"
              />
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-bold">R$ {(getPrice() * orderQuantity).toFixed(2)}</span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowOrderDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleOrder} data-testid="btn-confirm-order">
              Confirmar Pedido
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
