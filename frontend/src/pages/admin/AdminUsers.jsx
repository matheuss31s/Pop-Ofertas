import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import Layout from "../../components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Badge } from "../../components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../../components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../components/ui/select";
import axios from "axios";
import { toast } from "sonner";
import { Users, Store, Shield, Plus, Trash2, Ban, Check, Award, Search } from "lucide-react";

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function AdminUsers() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(searchParams.get("tipo") || "cliente");
  const [search, setSearch] = useState("");
  
  // Dialogs
  const [showCreateAdminDialog, setShowCreateAdminDialog] = useState(false);
  const [showSuspendDialog, setShowSuspendDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  
  // Form
  const [adminForm, setAdminForm] = useState({ nome: "", cpf: "", senha: "" });

  useEffect(() => {
    if (!authLoading && (!user || user.tipo !== "admin")) {
      navigate("/");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user && user.tipo === "admin") {
      fetchUsers();
    }
  }, [user, activeTab]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_URL}/api/admin/users?tipo=${activeTab}`);
      setUsers(response.data || []);
    } catch (error) {
      console.error("Error fetching users:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAdmin = async () => {
    if (!adminForm.nome || !adminForm.cpf || !adminForm.senha) {
      toast.error("Preencha todos os campos");
      return;
    }
    
    try {
      await axios.post(`${API_URL}/api/auth/register/admin`, {
        nome: adminForm.nome,
        cpf: adminForm.cpf.replace(/\D/g, ""),
        senha: adminForm.senha
      });
      
      toast.success("Administrador criado com sucesso!");
      setShowCreateAdminDialog(false);
      setAdminForm({ nome: "", cpf: "", senha: "" });
      if (activeTab === "admin") fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao criar administrador");
    }
  };

  const handleSuspend = async () => {
    if (!selectedUser) return;
    
    try {
      const response = await axios.put(`${API_URL}/api/admin/users/${selectedUser.id}/suspend`);
      toast.success(response.data.message);
      setShowSuspendDialog(false);
      setSelectedUser(null);
      fetchUsers();
    } catch (error) {
      toast.error("Erro ao suspender/ativar usuário");
    }
  };

  const handleDelete = async () => {
    if (!selectedUser) return;
    
    try {
      await axios.delete(`${API_URL}/api/admin/users/${selectedUser.id}`);
      toast.success("Usuário excluído com sucesso!");
      setShowDeleteDialog(false);
      setSelectedUser(null);
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao excluir usuário");
    }
  };

  const handleUpdateLevel = async (userId, nivel) => {
    try {
      await axios.put(`${API_URL}/api/admin/users/${userId}/level?nivel=${nivel}`);
      toast.success("Nível atualizado!");
      fetchUsers();
    } catch (error) {
      toast.error("Erro ao atualizar nível");
    }
  };

  const formatCPF = (value) => {
    const numbers = value.replace(/\D/g, "");
    return numbers
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d{1,2})/, "$1-$2")
      .replace(/(-\d{2})\d+?$/, "$1");
  };

  const filteredUsers = users.filter(u => 
    u.nome?.toLowerCase().includes(search.toLowerCase()) ||
    u.cpf?.includes(search.replace(/\D/g, ""))
  );

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center">Carregando...</div>;
  }

  const UserCard = ({ userData }) => (
    <Card className={!userData.ativo ? "opacity-60" : ""}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
              userData.online ? "bg-green-500/20" : "bg-muted"
            }`}>
              {userData.online && (
                <div className="w-3 h-3 bg-green-500 rounded-full" />
              )}
              {!userData.online && (
                userData.tipo === "cliente" ? <Users className="w-5 h-5 text-muted-foreground" /> :
                userData.tipo === "vendedor" ? <Store className="w-5 h-5 text-muted-foreground" /> :
                <Shield className="w-5 h-5 text-muted-foreground" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="font-medium">{userData.nome}</p>
                {!userData.ativo && <Badge variant="destructive">Suspenso</Badge>}
                {userData.nivel && <Badge variant="outline">{userData.nivel}</Badge>}
              </div>
              <p className="text-sm text-muted-foreground">CPF: {formatCPF(userData.cpf)}</p>
              {userData.numero_banca && (
                <p className="text-sm text-muted-foreground">Banca: {userData.numero_banca}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {userData.tipo === "vendedor" && (
              <Select
                value={userData.nivel || "iniciante"}
                onValueChange={(value) => handleUpdateLevel(userData.id, value)}
              >
                <SelectTrigger className="w-32" data-testid={`select-level-${userData.id}`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="iniciante">Iniciante</SelectItem>
                  <SelectItem value="verificado">Verificado</SelectItem>
                  <SelectItem value="premium">Premium</SelectItem>
                </SelectContent>
              </Select>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedUser(userData);
                setShowSuspendDialog(true);
              }}
              data-testid={`btn-suspend-${userData.id}`}
            >
              {userData.ativo ? <Ban className="w-4 h-4" /> : <Check className="w-4 h-4" />}
            </Button>
            {userData.tipo !== "admin" && (
              <Button
                variant="outline"
                size="sm"
                className="text-destructive"
                onClick={() => {
                  setSelectedUser(userData);
                  setShowDeleteDialog(true);
                }}
                data-testid={`btn-delete-${userData.id}`}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <Layout title="Gestão de Usuários">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row gap-4 justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome ou CPF..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
              data-testid="search-users"
            />
          </div>
          <Button onClick={() => setShowCreateAdminDialog(true)} data-testid="btn-new-admin">
            <Plus className="w-4 h-4 mr-2" />
            Novo Admin
          </Button>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="cliente" data-testid="tab-clientes">
              <Users className="w-4 h-4 mr-2" />
              Clientes
            </TabsTrigger>
            <TabsTrigger value="vendedor" data-testid="tab-vendedores">
              <Store className="w-4 h-4 mr-2" />
              Vendedores
            </TabsTrigger>
            <TabsTrigger value="admin" data-testid="tab-admins">
              <Shield className="w-4 h-4 mr-2" />
              Admins
            </TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="mt-6">
            {loading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <Card key={i} className="animate-pulse">
                    <CardContent className="p-4">
                      <div className="flex gap-3">
                        <div className="w-10 h-10 bg-muted rounded-full" />
                        <div className="flex-1 space-y-2">
                          <div className="h-4 bg-muted rounded w-1/3" />
                          <div className="h-3 bg-muted rounded w-1/4" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="text-center py-12">
                <Users className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">Nenhum usuário encontrado</p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredUsers.map((userData) => (
                  <UserCard key={userData.id} userData={userData} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Create Admin Dialog */}
      <Dialog open={showCreateAdminDialog} onOpenChange={setShowCreateAdminDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Novo Administrador</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Nome</Label>
              <Input
                placeholder="Nome completo"
                value={adminForm.nome}
                onChange={(e) => setAdminForm({ ...adminForm, nome: e.target.value })}
                data-testid="input-admin-nome"
              />
            </div>
            <div className="space-y-2">
              <Label>CPF</Label>
              <Input
                placeholder="000.000.000-00"
                value={formatCPF(adminForm.cpf)}
                onChange={(e) => setAdminForm({ ...adminForm, cpf: e.target.value })}
                maxLength={14}
                data-testid="input-admin-cpf"
              />
            </div>
            <div className="space-y-2">
              <Label>Senha</Label>
              <Input
                type="password"
                placeholder="••••••"
                value={adminForm.senha}
                onChange={(e) => setAdminForm({ ...adminForm, senha: e.target.value })}
                data-testid="input-admin-senha"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateAdminDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleCreateAdmin} data-testid="btn-submit-admin">
              Criar Admin
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Suspend Dialog */}
      <AlertDialog open={showSuspendDialog} onOpenChange={setShowSuspendDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {selectedUser?.ativo ? "Suspender" : "Ativar"} Usuário
            </AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja {selectedUser?.ativo ? "suspender" : "ativar"} o usuário "{selectedUser?.nome}"?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Não</AlertDialogCancel>
            <AlertDialogAction onClick={handleSuspend}>
              Sim, {selectedUser?.ativo ? "Suspender" : "Ativar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Usuário</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir permanentemente o usuário "{selectedUser?.nome}"?
              Esta ação não pode ser desfeita.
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
