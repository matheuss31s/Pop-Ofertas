import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Checkbox } from "../components/ui/checkbox";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../components/ui/dialog";
import { User, Store, Shield, Eye, Moon, Sun } from "lucide-react";
import { toast } from "sonner";

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, registerCliente, registerVendedor, getRememberedCredentials, user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  
  const [activeTab, setActiveTab] = useState("cliente");
  const [isRegister, setIsRegister] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Login fields
  const [cpf, setCpf] = useState("");
  const [senha, setSenha] = useState("");
  const [lembrar, setLembrar] = useState(false);
  
  // Register fields
  const [nome, setNome] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [numeroBanca, setNumeroBanca] = useState("");
  
  useEffect(() => {
    if (user) {
      navigateByUserType(user.tipo);
    }
  }, [user]);
  
  useEffect(() => {
    const remembered = getRememberedCredentials();
    if (remembered.cpf) {
      setCpf(remembered.cpf);
      setSenha(remembered.senha);
      setLembrar(true);
    }
  }, []);
  
  const navigateByUserType = (tipo) => {
    switch (tipo) {
      case "cliente":
        navigate("/cliente");
        break;
      case "vendedor":
        navigate("/vendedor");
        break;
      case "admin":
        navigate("/admin");
        break;
      default:
        break;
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
  
  const formatPhone = (value) => {
    const numbers = value.replace(/\D/g, "");
    return numbers
      .replace(/(\d{2})(\d)/, "($1) $2")
      .replace(/(\d{5})(\d)/, "$1-$2")
      .replace(/(-\d{4})\d+?$/, "$1");
  };
  
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const cleanCpf = cpf.replace(/\D/g, "");
      const userData = await login(cleanCpf, senha, lembrar);
      
      if (userData.tipo !== activeTab && activeTab !== "admin") {
        toast.error(`Este CPF está cadastrado como ${userData.tipo}`);
        return;
      }
      
      toast.success("Login realizado com sucesso!");
      navigateByUserType(userData.tipo);
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao fazer login");
    } finally {
      setLoading(false);
    }
  };
  
  const handleRegisterCliente = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const cleanCpf = cpf.replace(/\D/g, "");
      const cleanWhatsapp = whatsapp.replace(/\D/g, "");
      
      await registerCliente({
        nome,
        cpf: cleanCpf,
        senha,
        whatsapp: cleanWhatsapp
      });
      
      toast.success("Cadastro realizado com sucesso!");
      navigate("/cliente");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao cadastrar");
    } finally {
      setLoading(false);
    }
  };
  
  const handleRegisterVendedor = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const cleanCpf = cpf.replace(/\D/g, "");
      const cleanWhatsapp = whatsapp.replace(/\D/g, "");
      
      await registerVendedor({
        nome,
        numero_banca: numeroBanca,
        cpf: cleanCpf,
        senha,
        whatsapp: cleanWhatsapp
      });
      
      toast.success("Cadastro realizado com sucesso!");
      navigate("/vendedor");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erro ao cadastrar");
    } finally {
      setLoading(false);
    }
  };
  
  const resetForm = () => {
    setNome("");
    setWhatsapp("");
    setNumeroBanca("");
    if (!lembrar) {
      setCpf("");
      setSenha("");
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="p-4 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
            <Store className="w-6 h-6 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-heading font-black text-primary">PopOferta</h1>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          data-testid="theme-toggle"
        >
          {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </Button>
      </header>
      
      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-3xl font-heading font-black">Bem-vindo!</CardTitle>
            <CardDescription>Escolha como deseja entrar</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v); setIsRegister(false); resetForm(); }}>
              <TabsList className="grid w-full grid-cols-3 mb-6">
                <TabsTrigger value="cliente" data-testid="tab-cliente" className="flex items-center gap-2">
                  <User className="w-4 h-4" />
                  <span className="hidden sm:inline">Cliente</span>
                </TabsTrigger>
                <TabsTrigger value="vendedor" data-testid="tab-vendedor" className="flex items-center gap-2">
                  <Store className="w-4 h-4" />
                  <span className="hidden sm:inline">Vendedor</span>
                </TabsTrigger>
                <TabsTrigger value="admin" data-testid="tab-admin" className="flex items-center gap-2">
                  <Shield className="w-4 h-4" />
                  <span className="hidden sm:inline">Admin</span>
                </TabsTrigger>
              </TabsList>
              
              {/* Cliente Tab */}
              <TabsContent value="cliente">
                {!isRegister ? (
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="cpf-cliente">CPF</Label>
                      <Input
                        id="cpf-cliente"
                        data-testid="input-cpf-cliente"
                        placeholder="000.000.000-00"
                        value={cpf}
                        onChange={(e) => setCpf(formatCPF(e.target.value))}
                        maxLength={14}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="senha-cliente">Senha</Label>
                      <Input
                        id="senha-cliente"
                        data-testid="input-senha-cliente"
                        type="password"
                        placeholder="••••••"
                        value={senha}
                        onChange={(e) => setSenha(e.target.value)}
                        required
                      />
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="lembrar-cliente"
                        data-testid="checkbox-lembrar-cliente"
                        checked={lembrar}
                        onCheckedChange={setLembrar}
                      />
                      <Label htmlFor="lembrar-cliente" className="text-sm cursor-pointer">
                        Lembrar de mim
                      </Label>
                    </div>
                    <Button
                      type="submit"
                      data-testid="btn-login-cliente"
                      className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold"
                      disabled={loading}
                    >
                      {loading ? "Entrando..." : "Entrar"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      data-testid="btn-cadastrar-cliente"
                      className="w-full"
                      onClick={() => { setIsRegister(true); resetForm(); }}
                    >
                      Cadastrar
                    </Button>
                  </form>
                ) : (
                  <form onSubmit={handleRegisterCliente} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="nome-cliente">Nome Completo</Label>
                      <Input
                        id="nome-cliente"
                        data-testid="input-nome-cliente"
                        placeholder="Seu nome completo"
                        value={nome}
                        onChange={(e) => setNome(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="cpf-reg-cliente">CPF</Label>
                      <Input
                        id="cpf-reg-cliente"
                        data-testid="input-cpf-reg-cliente"
                        placeholder="000.000.000-00"
                        value={cpf}
                        onChange={(e) => setCpf(formatCPF(e.target.value))}
                        maxLength={14}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="senha-reg-cliente">Senha</Label>
                      <Input
                        id="senha-reg-cliente"
                        data-testid="input-senha-reg-cliente"
                        type="password"
                        placeholder="••••••"
                        value={senha}
                        onChange={(e) => setSenha(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="whatsapp-cliente">WhatsApp</Label>
                      <Input
                        id="whatsapp-cliente"
                        data-testid="input-whatsapp-cliente"
                        placeholder="(00) 00000-0000"
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(formatPhone(e.target.value))}
                        maxLength={15}
                        required
                      />
                    </div>
                    <Button
                      type="submit"
                      data-testid="btn-submit-cadastro-cliente"
                      className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold"
                      disabled={loading}
                    >
                      {loading ? "Cadastrando..." : "Cadastrar"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      onClick={() => setIsRegister(false)}
                    >
                      Voltar ao Login
                    </Button>
                  </form>
                )}
              </TabsContent>
              
              {/* Vendedor Tab */}
              <TabsContent value="vendedor">
                {!isRegister ? (
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="cpf-vendedor">CPF</Label>
                      <Input
                        id="cpf-vendedor"
                        data-testid="input-cpf-vendedor"
                        placeholder="000.000.000-00"
                        value={cpf}
                        onChange={(e) => setCpf(formatCPF(e.target.value))}
                        maxLength={14}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="senha-vendedor">Senha</Label>
                      <Input
                        id="senha-vendedor"
                        data-testid="input-senha-vendedor"
                        type="password"
                        placeholder="••••••"
                        value={senha}
                        onChange={(e) => setSenha(e.target.value)}
                        required
                      />
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="lembrar-vendedor"
                        data-testid="checkbox-lembrar-vendedor"
                        checked={lembrar}
                        onCheckedChange={setLembrar}
                      />
                      <Label htmlFor="lembrar-vendedor" className="text-sm cursor-pointer">
                        Lembrar de mim
                      </Label>
                    </div>
                    <Button
                      type="submit"
                      data-testid="btn-login-vendedor"
                      className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold"
                      disabled={loading}
                    >
                      {loading ? "Entrando..." : "Entrar"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      data-testid="btn-cadastrar-vendedor"
                      className="w-full"
                      onClick={() => { setIsRegister(true); resetForm(); }}
                    >
                      Cadastrar
                    </Button>
                  </form>
                ) : (
                  <form onSubmit={handleRegisterVendedor} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="nome-vendedor">Nome Completo</Label>
                      <Input
                        id="nome-vendedor"
                        data-testid="input-nome-vendedor"
                        placeholder="Seu nome completo"
                        value={nome}
                        onChange={(e) => setNome(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="banca-vendedor">Número da Banca</Label>
                      <Input
                        id="banca-vendedor"
                        data-testid="input-banca-vendedor"
                        placeholder="Ex: A-123"
                        value={numeroBanca}
                        onChange={(e) => setNumeroBanca(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="cpf-reg-vendedor">CPF</Label>
                      <Input
                        id="cpf-reg-vendedor"
                        data-testid="input-cpf-reg-vendedor"
                        placeholder="000.000.000-00"
                        value={cpf}
                        onChange={(e) => setCpf(formatCPF(e.target.value))}
                        maxLength={14}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="senha-reg-vendedor">Senha</Label>
                      <Input
                        id="senha-reg-vendedor"
                        data-testid="input-senha-reg-vendedor"
                        type="password"
                        placeholder="••••••"
                        value={senha}
                        onChange={(e) => setSenha(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="whatsapp-vendedor">WhatsApp</Label>
                      <Input
                        id="whatsapp-vendedor"
                        data-testid="input-whatsapp-vendedor"
                        placeholder="(00) 00000-0000"
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(formatPhone(e.target.value))}
                        maxLength={15}
                        required
                      />
                    </div>
                    <Button
                      type="submit"
                      data-testid="btn-submit-cadastro-vendedor"
                      className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold"
                      disabled={loading}
                    >
                      {loading ? "Cadastrando..." : "Cadastrar"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      onClick={() => setIsRegister(false)}
                    >
                      Voltar ao Login
                    </Button>
                  </form>
                )}
              </TabsContent>
              
              {/* Admin Tab */}
              <TabsContent value="admin">
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="cpf-admin">CPF</Label>
                    <Input
                      id="cpf-admin"
                      data-testid="input-cpf-admin"
                      placeholder="000.000.000-00"
                      value={cpf}
                      onChange={(e) => setCpf(formatCPF(e.target.value))}
                      maxLength={14}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="senha-admin">Senha</Label>
                    <Input
                      id="senha-admin"
                      data-testid="input-senha-admin"
                      type="password"
                      placeholder="••••••"
                      value={senha}
                      onChange={(e) => setSenha(e.target.value)}
                      required
                    />
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="lembrar-admin"
                      data-testid="checkbox-lembrar-admin"
                      checked={lembrar}
                      onCheckedChange={setLembrar}
                    />
                    <Label htmlFor="lembrar-admin" className="text-sm cursor-pointer">
                      Lembrar de mim
                    </Label>
                  </div>
                  <Button
                    type="submit"
                    data-testid="btn-login-admin"
                    className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold"
                    disabled={loading}
                  >
                    {loading ? "Entrando..." : "Entrar"}
                  </Button>
                  <p className="text-xs text-muted-foreground text-center">
                    Apenas administradores autorizados podem acessar esta área.
                  </p>
                </form>
              </TabsContent>
            </Tabs>
            
            {/* Visitor Mode */}
            <div className="mt-6 pt-6 border-t">
              <Button
                variant="ghost"
                data-testid="btn-visitante"
                className="w-full flex items-center justify-center gap-2"
                onClick={() => navigate("/visitante")}
              >
                <Eye className="w-4 h-4" />
                Entrar como Visitante
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
      
      {/* Footer */}
      <footer className="p-4 text-center text-xs text-muted-foreground">
        <p>PopOferta é uma plataforma de divulgação. Cada vendedor é responsável pelo produto que está vendendo.</p>
        <p>Nós apenas conectamos o cliente ao vendedor.</p>
      </footer>
    </div>
  );
}
