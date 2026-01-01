import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import Layout from "../../components/Layout";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Badge } from "../../components/ui/badge";
import { ScrollArea } from "../../components/ui/scroll-area";
import axios from "axios";
import { toast } from "sonner";
import { MessageCircle, Send, ArrowLeft, Store } from "lucide-react";

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function VendedorChat() {
  const { chatId } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const chatEndRef = useRef(null);
  
  const [conversations, setConversations] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [productInfo, setProductInfo] = useState(null);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!authLoading && (!user || user.tipo !== "vendedor")) {
      navigate("/");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user && user.tipo === "vendedor") {
      fetchConversations();
    }
  }, [user]);

  useEffect(() => {
    if (chatId && conversations.length > 0) {
      const chat = conversations.find(c => c.chat_id === chatId);
      if (chat) {
        setSelectedChat(chat);
        fetchMessages(chatId);
      }
    }
  }, [chatId, conversations]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fetchConversations = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/messages`);
      setConversations(response.data || []);
    } catch (error) {
      console.error("Error fetching conversations:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (id) => {
    try {
      const response = await axios.get(`${API_URL}/api/messages/${id}`);
      setMessages(response.data.messages || []);
      setProductInfo(response.data.product);
    } catch (error) {
      console.error("Error fetching messages:", error);
    }
  };

  const handleSelectChat = (chat) => {
    setSelectedChat(chat);
    navigate(`/vendedor/conversas/${chat.chat_id}`);
    fetchMessages(chat.chat_id);
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedChat) return;
    
    setSending(true);
    try {
      await axios.post(`${API_URL}/api/messages`, {
        produto_id: selectedChat.produto_id,
        destinatario_id: selectedChat.other_user_id,
        conteudo: newMessage,
        tipo: "texto"
      });
      
      setNewMessage("");
      fetchMessages(selectedChat.chat_id);
    } catch (error) {
      toast.error("Erro ao enviar mensagem");
    } finally {
      setSending(false);
    }
  };

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center">Carregando...</div>;
  }

  return (
    <Layout title="Conversas">
      <div className="grid md:grid-cols-3 gap-4 h-[calc(100vh-200px)]">
        {/* Conversations List */}
        <div className={`md:col-span-1 ${selectedChat ? "hidden md:block" : ""}`}>
          <Card className="h-full">
            <CardContent className="p-0">
              <ScrollArea className="h-full">
                {loading ? (
                  <div className="space-y-2 p-4">
                    {[...Array(5)].map((_, i) => (
                      <div key={i} className="animate-pulse flex gap-3 p-3">
                        <div className="w-12 h-12 bg-muted rounded-full" />
                        <div className="flex-1 space-y-2">
                          <div className="h-4 bg-muted rounded w-3/4" />
                          <div className="h-3 bg-muted rounded w-1/2" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : conversations.length === 0 ? (
                  <div className="p-8 text-center">
                    <MessageCircle className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">Nenhuma conversa ainda</p>
                  </div>
                ) : (
                  <div className="divide-y">
                    {conversations.map((chat) => (
                      <button
                        key={chat.chat_id}
                        className={`w-full p-4 text-left hover:bg-muted/50 transition-colors ${
                          selectedChat?.chat_id === chat.chat_id ? "bg-muted" : ""
                        }`}
                        onClick={() => handleSelectChat(chat)}
                        data-testid={`chat-${chat.chat_id}`}
                      >
                        <div className="flex gap-3">
                          {chat.produto_foto ? (
                            <img
                              src={chat.produto_foto}
                              alt={chat.produto_nome}
                              className="w-12 h-12 rounded-lg object-cover"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center">
                              <Store className="w-6 h-6 text-muted-foreground" />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <p className="font-medium truncate">{chat.other_user_nome}</p>
                              {chat.unread_count > 0 && (
                                <Badge variant="destructive" className="ml-2">
                                  {chat.unread_count}
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground truncate">
                              {chat.produto_nome}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">
                              {chat.last_message}
                            </p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Chat Area */}
        <div className={`md:col-span-2 ${!selectedChat ? "hidden md:flex md:items-center md:justify-center" : ""}`}>
          {selectedChat ? (
            <Card className="h-full flex flex-col">
              {/* Chat Header */}
              <div className="p-4 border-b">
                <div className="flex items-center gap-3">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="md:hidden"
                    onClick={() => {
                      setSelectedChat(null);
                      navigate("/vendedor/conversas");
                    }}
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </Button>
                  {productInfo?.foto && (
                    <img
                      src={productInfo.foto}
                      alt={productInfo.nome}
                      className="w-10 h-10 rounded object-cover"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{selectedChat.other_user_nome}</p>
                    <p className="text-xs text-muted-foreground">
                      {productInfo?.nome} • R$ {productInfo?.preco?.toFixed(2)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Messages */}
              <ScrollArea className="flex-1 p-4">
                <div className="space-y-3">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.remetente_id === user.id ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`chat-bubble px-4 py-2 ${
                          msg.remetente_id === user.id
                            ? "chat-bubble-sent"
                            : "chat-bubble-received"
                        }`}
                      >
                        <p className="text-sm whitespace-pre-wrap">{msg.conteudo}</p>
                        <p className="text-[10px] opacity-70 mt-1">
                          {new Date(msg.created_at).toLocaleTimeString("pt-BR", {
                            hour: "2-digit",
                            minute: "2-digit"
                          })}
                        </p>
                      </div>
                    </div>
                  ))}
                  <div ref={chatEndRef} />
                </div>
              </ScrollArea>

              {/* Message Input */}
              <div className="p-4 border-t">
                <div className="flex gap-2">
                  <Input
                    placeholder="Digite sua mensagem..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
                    data-testid="input-chat-message"
                  />
                  <Button
                    size="icon"
                    onClick={handleSendMessage}
                    disabled={sending || !newMessage.trim()}
                    data-testid="btn-send-chat"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ) : (
            <div className="text-center text-muted-foreground">
              <MessageCircle className="w-16 h-16 mx-auto mb-4" />
              <p>Selecione uma conversa</p>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
