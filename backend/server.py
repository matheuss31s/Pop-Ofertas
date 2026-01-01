from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, WebSocket, WebSocketDisconnect, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import base64
import json

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
JWT_SECRET = os.environ.get('JWT_SECRET', 'popoferta_secret_key_2024')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24 * 30  # 30 days for remember me

app = FastAPI(title="PopOferta API")
api_router = APIRouter(prefix="/api")
security = HTTPBearer(auto_error=False)

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ======================== MODELS ========================

class UserBase(BaseModel):
    cpf: str
    nome: str
    senha: str
    whatsapp: str
    tipo: str  # cliente, vendedor, admin

class ClienteCreate(BaseModel):
    nome: str
    cpf: str
    senha: str
    whatsapp: str

class VendedorCreate(BaseModel):
    nome: str
    numero_banca: str
    cpf: str
    senha: str
    whatsapp: str

class AdminCreate(BaseModel):
    nome: str
    cpf: str
    senha: str

class LoginRequest(BaseModel):
    cpf: str
    senha: str
    lembrar: bool = False

class UserResponse(BaseModel):
    id: str
    cpf: str
    nome: str
    tipo: str
    whatsapp: Optional[str] = None
    numero_banca: Optional[str] = None
    nivel: Optional[str] = None  # iniciante, verificado, premium
    ativo: bool = True
    online: bool = False
    created_at: str

class ProductCreate(BaseModel):
    nome: str
    descricao: str
    preco: float
    estoque: int
    categoria: Optional[str] = None
    fotos: List[str] = []
    promocao: bool = False
    preco_promocional: Optional[float] = None
    whatsapp_vendedor: Optional[str] = None

class ProductUpdate(BaseModel):
    nome: Optional[str] = None
    descricao: Optional[str] = None
    preco: Optional[float] = None
    estoque: Optional[int] = None
    categoria: Optional[str] = None
    fotos: Optional[List[str]] = None
    promocao: Optional[bool] = None
    preco_promocional: Optional[float] = None
    pausado: Optional[bool] = None
    whatsapp_vendedor: Optional[str] = None

class ProductResponse(BaseModel):
    id: str
    vendedor_id: str
    vendedor_nome: str
    numero_banca: str
    nome: str
    descricao: str
    preco: float
    estoque: int
    categoria: Optional[str] = None
    fotos: List[str] = []
    promocao: bool = False
    preco_promocional: Optional[float] = None
    pausado: bool = False
    visualizacoes: int = 0
    cliques: int = 0
    vendas: int = 0
    avaliacao_media: float = 0
    total_avaliacoes: int = 0
    whatsapp_vendedor: Optional[str] = None
    created_at: str

class ReviewCreate(BaseModel):
    produto_id: str
    nota_produto: int  # 1-5
    nota_vendedor: int  # 1-5
    comentario: str

class ReviewResponse(BaseModel):
    id: str
    produto_id: str
    cliente_id: str
    cliente_nome: str
    nota_produto: int
    nota_vendedor: int
    comentario: str
    created_at: str

class MessageCreate(BaseModel):
    produto_id: str
    destinatario_id: str
    conteudo: str
    tipo: str = "texto"  # texto, foto, audio, video

class MessageResponse(BaseModel):
    id: str
    chat_id: str
    remetente_id: str
    remetente_nome: str
    destinatario_id: str
    produto_id: str
    produto_nome: str
    produto_foto: Optional[str] = None
    produto_preco: float
    conteudo: str
    tipo: str
    lido: bool = False
    created_at: str

class QuestionCreate(BaseModel):
    produto_id: str
    pergunta: str

class QuestionResponse(BaseModel):
    id: str
    produto_id: str
    produto_nome: str
    produto_foto: Optional[str] = None
    produto_preco: float
    cliente_id: str
    cliente_nome: str
    pergunta: str
    resposta: Optional[str] = None
    respondido: bool = False
    created_at: str
    respondido_at: Optional[str] = None

class OrderCreate(BaseModel):
    produto_id: str
    quantidade: int

class OrderResponse(BaseModel):
    id: str
    cliente_id: str
    cliente_nome: str
    vendedor_id: str
    vendedor_nome: str
    produto_id: str
    produto_nome: str
    produto_foto: Optional[str] = None
    quantidade: int
    preco_unitario: float
    preco_total: float
    status: str  # pendente, confirmado, enviado, entregue, cancelado
    created_at: str

class ReportCreate(BaseModel):
    vendedor_id: str
    motivo: str
    descricao: str
    anexos: List[str] = []  # URLs de fotos/videos

class ReportResponse(BaseModel):
    id: str
    cliente_id: str
    cliente_nome: str
    vendedor_id: str
    vendedor_nome: str
    numero_banca: str
    motivo: str
    descricao: str
    anexos: List[str] = []
    status: str  # pendente, analisando, resolvido
    created_at: str

class NotificationResponse(BaseModel):
    id: str
    tipo: str  # promocao, mensagem, pergunta, resposta
    titulo: str
    mensagem: str
    lida: bool = False
    dados: Dict[str, Any] = {}
    created_at: str

class BannerCreate(BaseModel):
    titulo: str
    imagem_url: str
    link: Optional[str] = None
    ordem: int = 0
    ativo: bool = True

class BannerResponse(BaseModel):
    id: str
    titulo: str
    imagem_url: str
    link: Optional[str] = None
    ordem: int
    ativo: bool
    created_at: str

# ======================== AUTH HELPERS ========================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, tipo: str, remember: bool = False) -> str:
    expiration = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS if remember else 24)
    payload = {
        "sub": user_id,
        "tipo": tipo,
        "exp": expiration
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        raise HTTPException(status_code=401, detail="Não autenticado")
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="Usuário não encontrado")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expirado")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token inválido")

async def get_optional_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        return None
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0})
        return user
    except:
        return None

# ======================== STARTUP ========================

@app.on_event("startup")
async def startup():
    # Create default admin if not exists
    admin_cpf = "05823014082"
    existing_admin = await db.users.find_one({"cpf": admin_cpf})
    if not existing_admin:
        admin_doc = {
            "id": str(uuid.uuid4()),
            "cpf": admin_cpf,
            "nome": "Administrador Master",
            "senha": hash_password("231592"),
            "tipo": "admin",
            "whatsapp": None,
            "numero_banca": None,
            "nivel": "premium",
            "ativo": True,
            "online": False,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(admin_doc)
        logger.info("Admin padrão criado com sucesso")
    
    # Create indexes
    await db.users.create_index("cpf", unique=True)
    await db.users.create_index("tipo")
    await db.products.create_index("vendedor_id")
    await db.products.create_index("nome")
    await db.products.create_index("categoria")
    await db.messages.create_index("chat_id")
    await db.notifications.create_index("user_id")
    await db.favorites.create_index([("user_id", 1), ("produto_id", 1)], unique=True)

# ======================== AUTH ROUTES ========================

@api_router.post("/auth/register/cliente")
async def register_cliente(data: ClienteCreate):
    existing = await db.users.find_one({"cpf": data.cpf})
    if existing:
        raise HTTPException(status_code=400, detail="CPF já cadastrado")
    
    user_doc = {
        "id": str(uuid.uuid4()),
        "cpf": data.cpf,
        "nome": data.nome,
        "senha": hash_password(data.senha),
        "tipo": "cliente",
        "whatsapp": data.whatsapp,
        "numero_banca": None,
        "nivel": None,
        "ativo": True,
        "online": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    token = create_token(user_doc["id"], "cliente")
    return {"token": token, "user": {k: v for k, v in user_doc.items() if k not in ["senha", "_id"]}}

@api_router.post("/auth/register/vendedor")
async def register_vendedor(data: VendedorCreate):
    existing = await db.users.find_one({"cpf": data.cpf})
    if existing:
        raise HTTPException(status_code=400, detail="CPF já cadastrado")
    
    existing_banca = await db.users.find_one({"numero_banca": data.numero_banca, "tipo": "vendedor"})
    if existing_banca:
        raise HTTPException(status_code=400, detail="Número da banca já cadastrado")
    
    user_doc = {
        "id": str(uuid.uuid4()),
        "cpf": data.cpf,
        "nome": data.nome,
        "senha": hash_password(data.senha),
        "tipo": "vendedor",
        "whatsapp": data.whatsapp,
        "numero_banca": data.numero_banca,
        "nivel": "iniciante",
        "ativo": True,
        "online": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    token = create_token(user_doc["id"], "vendedor")
    return {"token": token, "user": {k: v for k, v in user_doc.items() if k not in ["senha", "_id"]}}

@api_router.post("/auth/register/admin")
async def register_admin(data: AdminCreate, current_user: dict = Depends(get_current_user)):
    if current_user["tipo"] != "admin":
        raise HTTPException(status_code=403, detail="Apenas administradores podem criar novos admins")
    
    existing = await db.users.find_one({"cpf": data.cpf})
    if existing:
        raise HTTPException(status_code=400, detail="CPF já cadastrado")
    
    user_doc = {
        "id": str(uuid.uuid4()),
        "cpf": data.cpf,
        "nome": data.nome,
        "senha": hash_password(data.senha),
        "tipo": "admin",
        "whatsapp": None,
        "numero_banca": None,
        "nivel": "premium",
        "ativo": True,
        "online": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    return {"message": "Admin criado com sucesso", "user": {k: v for k, v in user_doc.items() if k not in ["senha", "_id"]}}

@api_router.post("/auth/login")
async def login(data: LoginRequest):
    user = await db.users.find_one({"cpf": data.cpf}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="CPF ou senha incorretos")
    
    if not verify_password(data.senha, user["senha"]):
        raise HTTPException(status_code=401, detail="CPF ou senha incorretos")
    
    if not user.get("ativo", True):
        raise HTTPException(status_code=403, detail="Conta suspensa")
    
    # Update online status
    await db.users.update_one({"id": user["id"]}, {"$set": {"online": True}})
    
    token = create_token(user["id"], user["tipo"], data.lembrar)
    return {"token": token, "user": {k: v for k, v in user.items() if k != "senha"}}

@api_router.post("/auth/logout")
async def logout(current_user: dict = Depends(get_current_user)):
    await db.users.update_one({"id": current_user["id"]}, {"$set": {"online": False}})
    return {"message": "Logout realizado com sucesso"}

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(**current_user)

# ======================== PRODUCTS ROUTES ========================

@api_router.post("/products")
async def create_product(data: ProductCreate, current_user: dict = Depends(get_current_user)):
    if current_user["tipo"] != "vendedor":
        raise HTTPException(status_code=403, detail="Apenas vendedores podem criar produtos")
    
    product_doc = {
        "id": str(uuid.uuid4()),
        "vendedor_id": current_user["id"],
        "vendedor_nome": current_user["nome"],
        "numero_banca": current_user["numero_banca"],
        "nome": data.nome,
        "descricao": data.descricao,
        "preco": data.preco,
        "estoque": data.estoque,
        "categoria": data.categoria,
        "fotos": data.fotos,
        "promocao": data.promocao,
        "preco_promocional": data.preco_promocional,
        "pausado": False,
        "visualizacoes": 0,
        "cliques": 0,
        "vendas": 0,
        "avaliacao_media": 0,
        "total_avaliacoes": 0,
        "whatsapp_vendedor": data.whatsapp_vendedor or current_user.get("whatsapp"),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.products.insert_one(product_doc)
    
    # If promotion, create notification for all clients
    if data.promocao:
        clients = await db.users.find({"tipo": "cliente"}, {"_id": 0, "id": 1}).to_list(10000)
        for client in clients:
            notif = {
                "id": str(uuid.uuid4()),
                "user_id": client["id"],
                "tipo": "promocao",
                "titulo": "Nova Promoção!",
                "mensagem": f"{data.nome} em promoção na banca {current_user['numero_banca']}!",
                "lida": False,
                "dados": {"produto_id": product_doc["id"]},
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db.notifications.insert_one(notif)
    
    return {k: v for k, v in product_doc.items() if k != "_id"}

@api_router.get("/products")
async def get_products(
    search: Optional[str] = None,
    categoria: Optional[str] = None,
    promocao: Optional[bool] = None,
    vendedor_id: Optional[str] = None,
    page: int = 1,
    limit: int = 20,
    current_user: dict = Depends(get_optional_user)
):
    query = {"pausado": False}
    
    if search:
        query["$or"] = [
            {"nome": {"$regex": search, "$options": "i"}},
            {"descricao": {"$regex": search, "$options": "i"}},
            {"categoria": {"$regex": search, "$options": "i"}}
        ]
    
    if categoria:
        query["categoria"] = {"$regex": categoria, "$options": "i"}
    
    if promocao is not None:
        query["promocao"] = promocao
    
    if vendedor_id:
        query["vendedor_id"] = vendedor_id
    
    skip = (page - 1) * limit
    
    # Sort by rating (best rated first)
    products = await db.products.find(query, {"_id": 0}).sort([
        ("avaliacao_media", -1),
        ("total_avaliacoes", -1),
        ("created_at", -1)
    ]).skip(skip).limit(limit).to_list(limit)
    
    total = await db.products.count_documents(query)
    
    return {
        "products": products,
        "total": total,
        "page": page,
        "pages": (total + limit - 1) // limit
    }

@api_router.get("/products/{product_id}")
async def get_product(product_id: str, current_user: dict = Depends(get_optional_user)):
    product = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Produto não encontrado")
    
    # Increment views
    await db.products.update_one({"id": product_id}, {"$inc": {"visualizacoes": 1}})
    
    # Get reviews
    reviews = await db.reviews.find({"produto_id": product_id}, {"_id": 0}).to_list(100)
    
    # Check if favorited
    is_favorited = False
    if current_user:
        fav = await db.favorites.find_one({"user_id": current_user["id"], "produto_id": product_id})
        is_favorited = fav is not None
    
    return {**product, "reviews": reviews, "is_favorited": is_favorited}

@api_router.put("/products/{product_id}")
async def update_product(product_id: str, data: ProductUpdate, current_user: dict = Depends(get_current_user)):
    product = await db.products.find_one({"id": product_id})
    if not product:
        raise HTTPException(status_code=404, detail="Produto não encontrado")
    
    if current_user["tipo"] != "admin" and product["vendedor_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    
    # If enabling promotion, notify clients
    if data.promocao and not product.get("promocao"):
        clients = await db.users.find({"tipo": "cliente"}, {"_id": 0, "id": 1}).to_list(10000)
        for client in clients:
            notif = {
                "id": str(uuid.uuid4()),
                "user_id": client["id"],
                "tipo": "promocao",
                "titulo": "Nova Promoção!",
                "mensagem": f"{product['nome']} em promoção na banca {product['numero_banca']}!",
                "lida": False,
                "dados": {"produto_id": product_id},
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db.notifications.insert_one(notif)
    
    if update_data:
        await db.products.update_one({"id": product_id}, {"$set": update_data})
    
    updated = await db.products.find_one({"id": product_id}, {"_id": 0})
    return updated

@api_router.delete("/products/{product_id}")
async def delete_product(product_id: str, current_user: dict = Depends(get_current_user)):
    product = await db.products.find_one({"id": product_id})
    if not product:
        raise HTTPException(status_code=404, detail="Produto não encontrado")
    
    if current_user["tipo"] != "admin" and product["vendedor_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    await db.products.delete_one({"id": product_id})
    return {"message": "Produto excluído com sucesso"}

@api_router.post("/products/{product_id}/click")
async def register_click(product_id: str):
    await db.products.update_one({"id": product_id}, {"$inc": {"cliques": 1}})
    return {"message": "Click registrado"}

# ======================== FAVORITES ROUTES ========================

@api_router.post("/favorites/{product_id}")
async def toggle_favorite(product_id: str, current_user: dict = Depends(get_current_user)):
    existing = await db.favorites.find_one({"user_id": current_user["id"], "produto_id": product_id})
    
    if existing:
        await db.favorites.delete_one({"user_id": current_user["id"], "produto_id": product_id})
        return {"favorited": False}
    else:
        await db.favorites.insert_one({
            "id": str(uuid.uuid4()),
            "user_id": current_user["id"],
            "produto_id": product_id,
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        return {"favorited": True}

@api_router.get("/favorites")
async def get_favorites(current_user: dict = Depends(get_current_user)):
    favorites = await db.favorites.find({"user_id": current_user["id"]}, {"_id": 0}).to_list(1000)
    product_ids = [f["produto_id"] for f in favorites]
    products = await db.products.find({"id": {"$in": product_ids}}, {"_id": 0}).to_list(1000)
    return products

# ======================== REVIEWS ROUTES ========================

@api_router.post("/reviews")
async def create_review(data: ReviewCreate, current_user: dict = Depends(get_current_user)):
    if current_user["tipo"] != "cliente":
        raise HTTPException(status_code=403, detail="Apenas clientes podem avaliar")
    
    product = await db.products.find_one({"id": data.produto_id})
    if not product:
        raise HTTPException(status_code=404, detail="Produto não encontrado")
    
    # Check if already reviewed
    existing = await db.reviews.find_one({"produto_id": data.produto_id, "cliente_id": current_user["id"]})
    if existing:
        raise HTTPException(status_code=400, detail="Você já avaliou este produto")
    
    review_doc = {
        "id": str(uuid.uuid4()),
        "produto_id": data.produto_id,
        "cliente_id": current_user["id"],
        "cliente_nome": current_user["nome"],
        "nota_produto": data.nota_produto,
        "nota_vendedor": data.nota_vendedor,
        "comentario": data.comentario,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.reviews.insert_one(review_doc)
    
    # Update product rating
    all_reviews = await db.reviews.find({"produto_id": data.produto_id}, {"_id": 0}).to_list(10000)
    avg_rating = sum(r["nota_produto"] for r in all_reviews) / len(all_reviews)
    await db.products.update_one({"id": data.produto_id}, {
        "$set": {"avaliacao_media": round(avg_rating, 1), "total_avaliacoes": len(all_reviews)}
    })
    
    return {k: v for k, v in review_doc.items() if k != "_id"}

@api_router.get("/reviews/{product_id}")
async def get_reviews(product_id: str):
    reviews = await db.reviews.find({"produto_id": product_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return reviews

# ======================== MESSAGES/CHAT ROUTES ========================

@api_router.post("/messages")
async def send_message(data: MessageCreate, current_user: dict = Depends(get_current_user)):
    product = await db.products.find_one({"id": data.produto_id}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Produto não encontrado")
    
    # Generate chat_id (combination of users and product)
    users = sorted([current_user["id"], data.destinatario_id])
    chat_id = f"{users[0]}_{users[1]}_{data.produto_id}"
    
    message_doc = {
        "id": str(uuid.uuid4()),
        "chat_id": chat_id,
        "remetente_id": current_user["id"],
        "remetente_nome": current_user["nome"],
        "destinatario_id": data.destinatario_id,
        "produto_id": data.produto_id,
        "produto_nome": product["nome"],
        "produto_foto": product["fotos"][0] if product["fotos"] else None,
        "produto_preco": product["preco"],
        "conteudo": data.conteudo,
        "tipo": data.tipo,
        "lido": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.messages.insert_one(message_doc)
    
    # Create notification for recipient
    notif = {
        "id": str(uuid.uuid4()),
        "user_id": data.destinatario_id,
        "tipo": "mensagem",
        "titulo": "Nova mensagem",
        "mensagem": f"{current_user['nome']} enviou uma mensagem sobre {product['nome']}",
        "lida": False,
        "dados": {"chat_id": chat_id, "produto_id": data.produto_id},
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.notifications.insert_one(notif)
    
    return {k: v for k, v in message_doc.items() if k != "_id"}

@api_router.get("/messages")
async def get_conversations(current_user: dict = Depends(get_current_user)):
    # Get all unique chats for the user
    pipeline = [
        {"$match": {"$or": [
            {"remetente_id": current_user["id"]},
            {"destinatario_id": current_user["id"]}
        ]}},
        {"$sort": {"created_at": -1}},
        {"$group": {
            "_id": "$chat_id",
            "last_message": {"$first": "$$ROOT"},
            "unread_count": {
                "$sum": {
                    "$cond": [
                        {"$and": [
                            {"$eq": ["$destinatario_id", current_user["id"]]},
                            {"$eq": ["$lido", False]}
                        ]},
                        1,
                        0
                    ]
                }
            }
        }},
        {"$sort": {"last_message.created_at": -1}}
    ]
    
    chats = await db.messages.aggregate(pipeline).to_list(100)
    
    result = []
    for chat in chats:
        msg = chat["last_message"]
        other_id = msg["destinatario_id"] if msg["remetente_id"] == current_user["id"] else msg["remetente_id"]
        other_user = await db.users.find_one({"id": other_id}, {"_id": 0, "nome": 1, "tipo": 1, "numero_banca": 1})
        
        result.append({
            "chat_id": chat["_id"],
            "produto_id": msg["produto_id"],
            "produto_nome": msg["produto_nome"],
            "produto_foto": msg["produto_foto"],
            "produto_preco": msg["produto_preco"],
            "other_user_id": other_id,
            "other_user_nome": other_user["nome"] if other_user else "Usuário",
            "other_user_tipo": other_user["tipo"] if other_user else None,
            "numero_banca": other_user.get("numero_banca") if other_user else None,
            "last_message": msg["conteudo"],
            "last_message_tipo": msg["tipo"],
            "last_message_time": msg["created_at"],
            "unread_count": chat["unread_count"]
        })
    
    return result

@api_router.get("/messages/{chat_id}")
async def get_chat_messages(chat_id: str, current_user: dict = Depends(get_current_user)):
    messages = await db.messages.find({"chat_id": chat_id}, {"_id": 0}).sort("created_at", 1).to_list(1000)
    
    # Mark as read
    await db.messages.update_many(
        {"chat_id": chat_id, "destinatario_id": current_user["id"]},
        {"$set": {"lido": True}}
    )
    
    # Get product info from first message
    product_info = None
    if messages:
        product = await db.products.find_one({"id": messages[0]["produto_id"]}, {"_id": 0})
        if product:
            product_info = {
                "id": product["id"],
                "nome": product["nome"],
                "foto": product["fotos"][0] if product["fotos"] else None,
                "preco": product["preco"],
                "vendedor_nome": product["vendedor_nome"],
                "numero_banca": product["numero_banca"]
            }
    
    return {"messages": messages, "product": product_info}

# ======================== QUESTIONS ROUTES ========================

@api_router.post("/questions")
async def create_question(data: QuestionCreate, current_user: dict = Depends(get_current_user)):
    if current_user["tipo"] != "cliente":
        raise HTTPException(status_code=403, detail="Apenas clientes podem fazer perguntas")
    
    product = await db.products.find_one({"id": data.produto_id}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Produto não encontrado")
    
    question_doc = {
        "id": str(uuid.uuid4()),
        "produto_id": data.produto_id,
        "produto_nome": product["nome"],
        "produto_foto": product["fotos"][0] if product["fotos"] else None,
        "produto_preco": product["preco"],
        "vendedor_id": product["vendedor_id"],
        "cliente_id": current_user["id"],
        "cliente_nome": current_user["nome"],
        "pergunta": data.pergunta,
        "resposta": None,
        "respondido": False,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "respondido_at": None
    }
    await db.questions.insert_one(question_doc)
    
    # Notify seller
    notif = {
        "id": str(uuid.uuid4()),
        "user_id": product["vendedor_id"],
        "tipo": "pergunta",
        "titulo": "Nova pergunta",
        "mensagem": f"{current_user['nome']} fez uma pergunta sobre {product['nome']}",
        "lida": False,
        "dados": {"question_id": question_doc["id"], "produto_id": data.produto_id},
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.notifications.insert_one(notif)
    
    return {k: v for k, v in question_doc.items() if k != "_id"}

@api_router.get("/questions")
async def get_questions(current_user: dict = Depends(get_current_user)):
    if current_user["tipo"] == "vendedor":
        questions = await db.questions.find({"vendedor_id": current_user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    else:
        questions = await db.questions.find({"cliente_id": current_user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return questions

@api_router.post("/questions/{question_id}/answer")
async def answer_question(question_id: str, resposta: str = Query(...), current_user: dict = Depends(get_current_user)):
    question = await db.questions.find_one({"id": question_id})
    if not question:
        raise HTTPException(status_code=404, detail="Pergunta não encontrada")
    
    if current_user["tipo"] != "vendedor" or question["vendedor_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    await db.questions.update_one({"id": question_id}, {
        "$set": {
            "resposta": resposta,
            "respondido": True,
            "respondido_at": datetime.now(timezone.utc).isoformat()
        }
    })
    
    # Notify client
    notif = {
        "id": str(uuid.uuid4()),
        "user_id": question["cliente_id"],
        "tipo": "resposta",
        "titulo": "Sua pergunta foi respondida",
        "mensagem": f"O vendedor respondeu sua pergunta sobre {question['produto_nome']}",
        "lida": False,
        "dados": {"question_id": question_id, "produto_id": question["produto_id"]},
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.notifications.insert_one(notif)
    
    return {"message": "Resposta enviada com sucesso"}

@api_router.get("/questions/responses")
async def get_responses(current_user: dict = Depends(get_current_user)):
    if current_user["tipo"] != "cliente":
        raise HTTPException(status_code=403, detail="Apenas clientes podem ver respostas")
    
    questions = await db.questions.find({
        "cliente_id": current_user["id"],
        "respondido": True
    }, {"_id": 0}).sort("respondido_at", -1).to_list(1000)
    return questions

# ======================== ORDERS ROUTES ========================

@api_router.post("/orders")
async def create_order(data: OrderCreate, current_user: dict = Depends(get_current_user)):
    if current_user["tipo"] != "cliente":
        raise HTTPException(status_code=403, detail="Apenas clientes podem fazer pedidos")
    
    product = await db.products.find_one({"id": data.produto_id}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Produto não encontrado")
    
    if product["estoque"] < data.quantidade:
        raise HTTPException(status_code=400, detail="Estoque insuficiente")
    
    preco_unitario = product["preco_promocional"] if product["promocao"] and product["preco_promocional"] else product["preco"]
    
    order_doc = {
        "id": str(uuid.uuid4()),
        "cliente_id": current_user["id"],
        "cliente_nome": current_user["nome"],
        "vendedor_id": product["vendedor_id"],
        "vendedor_nome": product["vendedor_nome"],
        "produto_id": data.produto_id,
        "produto_nome": product["nome"],
        "produto_foto": product["fotos"][0] if product["fotos"] else None,
        "quantidade": data.quantidade,
        "preco_unitario": preco_unitario,
        "preco_total": preco_unitario * data.quantidade,
        "status": "pendente",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.orders.insert_one(order_doc)
    
    # Update stock and sales
    await db.products.update_one({"id": data.produto_id}, {
        "$inc": {"estoque": -data.quantidade, "vendas": data.quantidade}
    })
    
    return {k: v for k, v in order_doc.items() if k != "_id"}

@api_router.get("/orders")
async def get_orders(current_user: dict = Depends(get_current_user)):
    if current_user["tipo"] == "cliente":
        orders = await db.orders.find({"cliente_id": current_user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    elif current_user["tipo"] == "vendedor":
        orders = await db.orders.find({"vendedor_id": current_user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    else:
        orders = await db.orders.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return orders

@api_router.put("/orders/{order_id}/status")
async def update_order_status(order_id: str, status: str = Query(...), current_user: dict = Depends(get_current_user)):
    order = await db.orders.find_one({"id": order_id})
    if not order:
        raise HTTPException(status_code=404, detail="Pedido não encontrado")
    
    if current_user["tipo"] not in ["admin", "vendedor"] or (current_user["tipo"] == "vendedor" and order["vendedor_id"] != current_user["id"]):
        raise HTTPException(status_code=403, detail="Sem permissão")
    
    valid_statuses = ["pendente", "confirmado", "enviado", "entregue", "cancelado"]
    if status not in valid_statuses:
        raise HTTPException(status_code=400, detail="Status inválido")
    
    await db.orders.update_one({"id": order_id}, {"$set": {"status": status}})
    return {"message": "Status atualizado com sucesso"}

# ======================== NOTIFICATIONS ROUTES ========================

@api_router.get("/notifications")
async def get_notifications(current_user: dict = Depends(get_current_user)):
    notifications = await db.notifications.find({"user_id": current_user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    unread_count = await db.notifications.count_documents({"user_id": current_user["id"], "lida": False})
    return {"notifications": notifications, "unread_count": unread_count}

@api_router.post("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, current_user: dict = Depends(get_current_user)):
    await db.notifications.update_one({"id": notification_id, "user_id": current_user["id"]}, {"$set": {"lida": True}})
    return {"message": "Notificação marcada como lida"}

@api_router.post("/notifications/read-all")
async def mark_all_notifications_read(current_user: dict = Depends(get_current_user)):
    await db.notifications.update_many({"user_id": current_user["id"]}, {"$set": {"lida": True}})
    return {"message": "Todas notificações marcadas como lidas"}

# ======================== REPORTS (DENÚNCIAS) ROUTES ========================

@api_router.post("/reports")
async def create_report(data: ReportCreate, current_user: dict = Depends(get_current_user)):
    vendedor = await db.users.find_one({"id": data.vendedor_id}, {"_id": 0})
    if not vendedor:
        raise HTTPException(status_code=404, detail="Vendedor não encontrado")
    
    report_doc = {
        "id": str(uuid.uuid4()),
        "cliente_id": current_user["id"],
        "cliente_nome": current_user["nome"],
        "vendedor_id": data.vendedor_id,
        "vendedor_nome": vendedor["nome"],
        "numero_banca": vendedor.get("numero_banca", "N/A"),
        "motivo": data.motivo,
        "descricao": data.descricao,
        "anexos": data.anexos,
        "status": "pendente",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.reports.insert_one(report_doc)
    
    # Notify all admins
    admins = await db.users.find({"tipo": "admin"}, {"_id": 0, "id": 1}).to_list(100)
    for admin in admins:
        notif = {
            "id": str(uuid.uuid4()),
            "user_id": admin["id"],
            "tipo": "denuncia",
            "titulo": "Nova denúncia",
            "mensagem": f"Nova denúncia contra a banca {vendedor.get('numero_banca', 'N/A')}",
            "lida": False,
            "dados": {"report_id": report_doc["id"]},
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.notifications.insert_one(notif)
    
    return {k: v for k, v in report_doc.items() if k != "_id"}

@api_router.get("/reports")
async def get_reports(current_user: dict = Depends(get_current_user)):
    if current_user["tipo"] != "admin":
        raise HTTPException(status_code=403, detail="Apenas administradores podem ver denúncias")
    
    reports = await db.reports.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return reports

@api_router.put("/reports/{report_id}/status")
async def update_report_status(report_id: str, status: str = Query(...), current_user: dict = Depends(get_current_user)):
    if current_user["tipo"] != "admin":
        raise HTTPException(status_code=403, detail="Apenas administradores podem atualizar denúncias")
    
    valid_statuses = ["pendente", "analisando", "resolvido"]
    if status not in valid_statuses:
        raise HTTPException(status_code=400, detail="Status inválido")
    
    await db.reports.update_one({"id": report_id}, {"$set": {"status": status}})
    return {"message": "Status atualizado com sucesso"}

# ======================== ADMIN ROUTES ========================

@api_router.get("/admin/dashboard")
async def get_admin_dashboard(current_user: dict = Depends(get_current_user)):
    if current_user["tipo"] != "admin":
        raise HTTPException(status_code=403, detail="Apenas administradores")
    
    total_users = await db.users.count_documents({})
    total_clientes = await db.users.count_documents({"tipo": "cliente"})
    total_vendedores = await db.users.count_documents({"tipo": "vendedor"})
    total_admins = await db.users.count_documents({"tipo": "admin"})
    total_products = await db.products.count_documents({"pausado": False})
    total_orders = await db.orders.count_documents({})
    total_reports = await db.reports.count_documents({"status": "pendente"})
    
    # Sales stats
    pipeline = [
        {"$group": {"_id": None, "total": {"$sum": "$preco_total"}}}
    ]
    sales_result = await db.orders.aggregate(pipeline).to_list(1)
    total_sales = sales_result[0]["total"] if sales_result else 0
    
    # Online users
    online_users = await db.users.find({"online": True}, {"_id": 0, "id": 1, "nome": 1, "tipo": 1}).to_list(1000)
    
    return {
        "total_users": total_users,
        "total_clientes": total_clientes,
        "total_vendedores": total_vendedores,
        "total_admins": total_admins,
        "total_products": total_products,
        "total_orders": total_orders,
        "total_sales": total_sales,
        "pending_reports": total_reports,
        "online_users": online_users
    }

@api_router.get("/admin/users")
async def get_all_users(tipo: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    if current_user["tipo"] != "admin":
        raise HTTPException(status_code=403, detail="Apenas administradores")
    
    query = {}
    if tipo:
        query["tipo"] = tipo
    
    users = await db.users.find(query, {"_id": 0, "senha": 0}).sort("created_at", -1).to_list(10000)
    return users

@api_router.put("/admin/users/{user_id}/suspend")
async def suspend_user(user_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["tipo"] != "admin":
        raise HTTPException(status_code=403, detail="Apenas administradores")
    
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    
    new_status = not user.get("ativo", True)
    await db.users.update_one({"id": user_id}, {"$set": {"ativo": new_status}})
    
    return {"message": f"Usuário {'ativado' if new_status else 'suspenso'} com sucesso", "ativo": new_status}

@api_router.put("/admin/users/{user_id}/level")
async def update_user_level(user_id: str, nivel: str = Query(...), current_user: dict = Depends(get_current_user)):
    if current_user["tipo"] != "admin":
        raise HTTPException(status_code=403, detail="Apenas administradores")
    
    valid_levels = ["iniciante", "verificado", "premium"]
    if nivel not in valid_levels:
        raise HTTPException(status_code=400, detail="Nível inválido")
    
    await db.users.update_one({"id": user_id}, {"$set": {"nivel": nivel}})
    return {"message": "Nível atualizado com sucesso"}

@api_router.delete("/admin/users/{user_id}")
async def delete_user(user_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["tipo"] != "admin":
        raise HTTPException(status_code=403, detail="Apenas administradores")
    
    if user_id == current_user["id"]:
        raise HTTPException(status_code=400, detail="Não pode excluir a si mesmo")
    
    await db.users.delete_one({"id": user_id})
    return {"message": "Usuário excluído com sucesso"}

# ======================== BANNERS ROUTES ========================

@api_router.post("/banners")
async def create_banner(data: BannerCreate, current_user: dict = Depends(get_current_user)):
    if current_user["tipo"] != "admin":
        raise HTTPException(status_code=403, detail="Apenas administradores")
    
    banner_doc = {
        "id": str(uuid.uuid4()),
        "titulo": data.titulo,
        "imagem_url": data.imagem_url,
        "link": data.link,
        "ordem": data.ordem,
        "ativo": data.ativo,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.banners.insert_one(banner_doc)
    return {k: v for k, v in banner_doc.items() if k != "_id"}

@api_router.get("/banners")
async def get_banners(ativo_only: bool = True):
    query = {"ativo": True} if ativo_only else {}
    banners = await db.banners.find(query, {"_id": 0}).sort("ordem", 1).to_list(100)
    return banners

@api_router.put("/banners/{banner_id}")
async def update_banner(banner_id: str, data: BannerCreate, current_user: dict = Depends(get_current_user)):
    if current_user["tipo"] != "admin":
        raise HTTPException(status_code=403, detail="Apenas administradores")
    
    await db.banners.update_one({"id": banner_id}, {"$set": data.model_dump()})
    return {"message": "Banner atualizado com sucesso"}

@api_router.delete("/banners/{banner_id}")
async def delete_banner(banner_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["tipo"] != "admin":
        raise HTTPException(status_code=403, detail="Apenas administradores")
    
    await db.banners.delete_one({"id": banner_id})
    return {"message": "Banner excluído com sucesso"}

# ======================== VENDEDOR STATS ========================

@api_router.get("/vendedor/stats")
async def get_vendedor_stats(current_user: dict = Depends(get_current_user)):
    if current_user["tipo"] != "vendedor":
        raise HTTPException(status_code=403, detail="Apenas vendedores")
    
    products = await db.products.find({"vendedor_id": current_user["id"]}, {"_id": 0}).to_list(1000)
    
    total_views = sum(p.get("visualizacoes", 0) for p in products)
    total_clicks = sum(p.get("cliques", 0) for p in products)
    total_sales = sum(p.get("vendas", 0) for p in products)
    
    orders = await db.orders.find({"vendedor_id": current_user["id"]}, {"_id": 0}).to_list(1000)
    total_revenue = sum(o.get("preco_total", 0) for o in orders)
    
    return {
        "total_products": len(products),
        "total_views": total_views,
        "total_clicks": total_clicks,
        "total_sales": total_sales,
        "total_revenue": total_revenue,
        "total_orders": len(orders)
    }

# ======================== INDICAÇÕES (REFERRALS) ========================

@api_router.post("/indicacoes")
async def create_indicacao(indicado_banca: str = Query(...), current_user: dict = Depends(get_current_user)):
    if current_user["tipo"] != "vendedor":
        raise HTTPException(status_code=403, detail="Apenas vendedores podem indicar outros vendedores")
    
    indicacao_doc = {
        "id": str(uuid.uuid4()),
        "indicador_id": current_user["id"],
        "indicador_nome": current_user["nome"],
        "indicador_banca": current_user["numero_banca"],
        "indicado_banca": indicado_banca,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.indicacoes.insert_one(indicacao_doc)
    
    # Find the indicated vendor and notify
    vendedor = await db.users.find_one({"numero_banca": indicado_banca, "tipo": "vendedor"})
    if vendedor:
        notif = {
            "id": str(uuid.uuid4()),
            "user_id": vendedor["id"],
            "tipo": "indicacao",
            "titulo": "Você foi indicado!",
            "mensagem": f"A banca {current_user['numero_banca']} indicou você!",
            "lida": False,
            "dados": {"indicacao_id": indicacao_doc["id"]},
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.notifications.insert_one(notif)
    
    return {k: v for k, v in indicacao_doc.items() if k != "_id"}

@api_router.get("/indicacoes")
async def get_indicacoes(current_user: dict = Depends(get_current_user)):
    if current_user["tipo"] != "vendedor":
        raise HTTPException(status_code=403, detail="Apenas vendedores")
    
    # Get indications received
    indicacoes = await db.indicacoes.find({"indicado_banca": current_user["numero_banca"]}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return indicacoes

# ======================== FILE UPLOAD ========================

@api_router.post("/upload")
async def upload_file(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    content = await file.read()
    encoded = base64.b64encode(content).decode('utf-8')
    
    file_doc = {
        "id": str(uuid.uuid4()),
        "filename": file.filename,
        "content_type": file.content_type,
        "data": encoded,
        "user_id": current_user["id"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.files.insert_one(file_doc)
    
    return {"file_id": file_doc["id"], "url": f"/api/files/{file_doc['id']}"}

@api_router.get("/files/{file_id}")
async def get_file(file_id: str):
    file = await db.files.find_one({"id": file_id}, {"_id": 0})
    if not file:
        raise HTTPException(status_code=404, detail="Arquivo não encontrado")
    
    from fastapi.responses import Response
    content = base64.b64decode(file["data"])
    return Response(content=content, media_type=file["content_type"])

# ======================== WEBSOCKET FOR CHAT ========================

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}
    
    async def connect(self, websocket: WebSocket, user_id: str):
        await websocket.accept()
        self.active_connections[user_id] = websocket
    
    def disconnect(self, user_id: str):
        if user_id in self.active_connections:
            del self.active_connections[user_id]
    
    async def send_personal_message(self, message: dict, user_id: str):
        if user_id in self.active_connections:
            await self.active_connections[user_id].send_json(message)

manager = ConnectionManager()

@app.websocket("/ws/{token}")
async def websocket_endpoint(websocket: WebSocket, token: str):
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload["sub"]
    except:
        await websocket.close(code=1008)
        return
    
    await manager.connect(websocket, user_id)
    await db.users.update_one({"id": user_id}, {"$set": {"online": True}})
    
    try:
        while True:
            data = await websocket.receive_json()
            
            if data.get("type") == "message":
                # Save message to DB
                product = await db.products.find_one({"id": data["produto_id"]}, {"_id": 0})
                user = await db.users.find_one({"id": user_id}, {"_id": 0})
                
                users_sorted = sorted([user_id, data["destinatario_id"]])
                chat_id = f"{users_sorted[0]}_{users_sorted[1]}_{data['produto_id']}"
                
                message_doc = {
                    "id": str(uuid.uuid4()),
                    "chat_id": chat_id,
                    "remetente_id": user_id,
                    "remetente_nome": user["nome"],
                    "destinatario_id": data["destinatario_id"],
                    "produto_id": data["produto_id"],
                    "produto_nome": product["nome"] if product else "Produto",
                    "produto_foto": product["fotos"][0] if product and product["fotos"] else None,
                    "produto_preco": product["preco"] if product else 0,
                    "conteudo": data["conteudo"],
                    "tipo": data.get("tipo", "texto"),
                    "lido": False,
                    "created_at": datetime.now(timezone.utc).isoformat()
                }
                await db.messages.insert_one(message_doc)
                
                # Send to recipient if online
                response = {k: v for k, v in message_doc.items() if k != "_id"}
                await manager.send_personal_message(response, data["destinatario_id"])
                await websocket.send_json(response)
                
    except WebSocketDisconnect:
        manager.disconnect(user_id)
        await db.users.update_one({"id": user_id}, {"$set": {"online": False}})

# ======================== HEALTH CHECK ========================

@api_router.get("/")
async def root():
    return {"message": "PopOferta API v1.0", "status": "online"}

@api_router.get("/health")
async def health():
    return {"status": "healthy"}

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
