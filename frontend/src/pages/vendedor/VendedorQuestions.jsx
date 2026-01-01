import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import Layout from "../../components/Layout";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Badge } from "../../components/ui/badge";
import axios from "axios";
import { toast } from "sonner";
import { HelpCircle, Send, Package, Check } from "lucide-react";

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function VendedorQuestions() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [responses, setResponses] = useState({});

  useEffect(() => {
    if (!authLoading && (!user || user.tipo !== "vendedor")) {
      navigate("/");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user && user.tipo === "vendedor") {
      fetchQuestions();
    }
  }, [user]);

  const fetchQuestions = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/questions`);
      setQuestions(response.data || []);
    } catch (error) {
      console.error("Error fetching questions:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = async (questionId) => {
    const resposta = responses[questionId];
    if (!resposta?.trim()) {
      toast.error("Digite uma resposta");
      return;
    }
    
    try {
      await axios.post(`${API_URL}/api/questions/${questionId}/answer?resposta=${encodeURIComponent(resposta)}`);
      toast.success("Resposta enviada!");
      setResponses({ ...responses, [questionId]: "" });
      fetchQuestions();
    } catch (error) {
      toast.error("Erro ao responder");
    }
  };

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center">Carregando...</div>;
  }

  const pendingQuestions = questions.filter(q => !q.respondido);
  const answeredQuestions = questions.filter(q => q.respondido);

  return (
    <Layout title="Perguntas">
      <div className="space-y-6">
        {/* Pending Questions */}
        <div>
          <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
            <HelpCircle className="w-5 h-5" />
            Perguntas Pendentes
            {pendingQuestions.length > 0 && (
              <Badge variant="destructive">{pendingQuestions.length}</Badge>
            )}
          </h2>
          
          {loading ? (
            <div className="space-y-4">
              {[...Array(2)].map((_, i) => (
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
          ) : pendingQuestions.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <Check className="w-12 h-12 mx-auto text-green-500 mb-4" />
                <p className="text-muted-foreground">Nenhuma pergunta pendente</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {pendingQuestions.map((question) => (
                <Card key={question.id}>
                  <CardContent className="p-4">
                    {/* Product Info */}
                    <div className="flex items-center gap-3 mb-4 pb-4 border-b">
                      {question.produto_foto ? (
                        <img
                          src={question.produto_foto}
                          alt={question.produto_nome}
                          className="w-12 h-12 rounded object-cover"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded bg-muted flex items-center justify-center">
                          <Package className="w-6 h-6 text-muted-foreground" />
                        </div>
                      )}
                      <div>
                        <p className="font-medium">{question.produto_nome}</p>
                        <p className="text-sm text-primary font-bold">
                          R$ {question.produto_preco?.toFixed(2)}
                        </p>
                      </div>
                    </div>

                    {/* Question */}
                    <div className="mb-4">
                      <p className="text-xs text-muted-foreground mb-1">
                        {question.cliente_nome} perguntou em {new Date(question.created_at).toLocaleString("pt-BR")}:
                      </p>
                      <p className="bg-muted p-3 rounded-lg">{question.pergunta}</p>
                    </div>

                    {/* Answer Input */}
                    <div className="flex gap-2">
                      <Input
                        placeholder="Digite sua resposta..."
                        value={responses[question.id] || ""}
                        onChange={(e) => setResponses({ ...responses, [question.id]: e.target.value })}
                        data-testid={`input-answer-${question.id}`}
                      />
                      <Button
                        onClick={() => handleAnswer(question.id)}
                        data-testid={`btn-answer-${question.id}`}
                      >
                        <Send className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Answered Questions */}
        {answeredQuestions.length > 0 && (
          <div>
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Check className="w-5 h-5 text-green-500" />
              Perguntas Respondidas
            </h2>
            
            <div className="space-y-4">
              {answeredQuestions.map((question) => (
                <Card key={question.id} className="opacity-80">
                  <CardContent className="p-4">
                    {/* Product Info */}
                    <div className="flex items-center gap-3 mb-4 pb-4 border-b">
                      {question.produto_foto ? (
                        <img
                          src={question.produto_foto}
                          alt={question.produto_nome}
                          className="w-10 h-10 rounded object-cover"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded bg-muted flex items-center justify-center">
                          <Package className="w-5 h-5 text-muted-foreground" />
                        </div>
                      )}
                      <div>
                        <p className="font-medium text-sm">{question.produto_nome}</p>
                      </div>
                    </div>

                    {/* Question & Answer */}
                    <div className="space-y-3">
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Pergunta:</p>
                        <p className="text-sm bg-muted p-2 rounded">{question.pergunta}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Sua resposta:</p>
                        <p className="text-sm bg-green-50 dark:bg-green-900/20 p-2 rounded border border-green-200 dark:border-green-800">
                          {question.resposta}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
