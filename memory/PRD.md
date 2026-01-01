# PopOferta - Product Requirements Document

## Visão Geral
Marketplace para vendedores do Pop Center conectarem-se com clientes online.

## Arquitetura
- **Backend**: FastAPI (Python) + MongoDB
- **Frontend**: React + Tailwind CSS + Shadcn/UI
- **Autenticação**: JWT com CPF/senha
- **Real-time**: WebSocket para chat

## Personas de Usuário

### 1. Cliente
- Navega produtos na vitrine
- Favorita produtos
- Envia mensagens/perguntas para vendedores
- Faz pedidos
- Avalia produtos e vendedores
- Denuncia vendedores problemáticos

### 2. Vendedor
- Cadastra e gerencia produtos
- Responde mensagens e perguntas
- Gerencia vendas e pedidos
- Configura WhatsApp para contato
- Cria promoções (notifica todos os clientes)
- Indica outros vendedores

### 3. Administrador
- Dashboard com estatísticas gerais
- Gerencia todos os usuários (suspender/ativar/excluir)
- Define níveis de vendedores (iniciante/verificado/premium)
- Gerencia denúncias
- Configura banners da vitrine
- Cria novos administradores

## Funcionalidades Implementadas (v1.0) - Janeiro 2026

### Autenticação
- [x] Login por CPF/senha para 3 tipos de usuário
- [x] Cadastro de cliente (nome, CPF, senha, WhatsApp)
- [x] Cadastro de vendedor (nome, número banca, CPF, senha, WhatsApp)
- [x] Cadastro de admin (apenas por admins existentes)
- [x] "Lembrar de mim" com persistência local
- [x] Admin padrão: CPF 05823014082 / Senha 231592

### Vitrine (Cliente)
- [x] Listagem de produtos com paginação
- [x] Busca por nome/descrição/categoria
- [x] Filtro por categoria
- [x] Filtro por promoções
- [x] Cards de produto com foto, preço, vendedor
- [x] Ordenação por avaliação (melhores primeiro)

### Página de Produto
- [x] Carrossel de fotos com modal full-screen
- [x] Informações completas (descrição preservando formatação)
- [x] Chat integrado com vendedor
- [x] Sistema de perguntas
- [x] Avaliações (produto e vendedor separados)
- [x] Favoritar
- [x] Compartilhar (WhatsApp, link)
- [x] Denunciar vendedor

### Painel Vendedor
- [x] Dashboard com métricas (visualizações, cliques, vendas)
- [x] CRUD de produtos
- [x] Entrada de voz para criar produtos
- [x] Sistema de promoções (notifica clientes)
- [x] Configuração de WhatsApp por produto
- [x] Pausar/reativar produtos
- [x] Gerenciamento de vendas
- [x] Conversas com clientes
- [x] Perguntas pendentes/respondidas
- [x] Sistema de indicações

### Painel Admin
- [x] Dashboard geral com todas as estatísticas
- [x] Usuários online em tempo real
- [x] Gestão de clientes/vendedores/admins
- [x] Suspender/ativar contas (com confirmação)
- [x] Definir níveis de vendedor
- [x] Gerenciar denúncias
- [x] Editar vitrine (banners)

### Extras
- [x] Modo escuro/claro
- [x] Modo visitante (sem login)
- [x] Responsivo (desktop/mobile)
- [x] Menu lateral hamburger (mobile)
- [x] Notificações de promoções
- [x] Sistema de níveis de vendedor

## Backlog (Próximas Fases)

### P0 - Crítico
- [ ] Upload de fotos (atualmente por URL)
- [ ] Upload de áudio/vídeo no chat

### P1 - Alta Prioridade
- [ ] Confirmação de código WhatsApp
- [ ] Sistema de pagamento integrado
- [ ] Relatórios de vendas para vendedores

### P2 - Média Prioridade
- [ ] PWA (app instalável)
- [ ] Push notifications
- [ ] Sistema de cupons de desconto
- [ ] Histórico de busca

### P3 - Baixa Prioridade
- [ ] Integração com redes sociais
- [ ] Sistema de afiliados
- [ ] Chat em grupo por categoria
