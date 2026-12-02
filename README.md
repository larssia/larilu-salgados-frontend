# 🌸 Larilu Salgados — E-commerce & Controle de Estoque

Sistema de e-commerce e controle de estoque para a **Larilu Salgados**, loja de
salgadinhos fritos. Projeto desenvolvido como 1ª versão do sistema, com 7
entidades relacionais: `Usuario`, `Produto`, `Categoria`, `Estoque`, `Pedido`,
`ItemPedido` e `Entrega`.

## 📁 Estrutura do projeto

```
larilu-salgados/
├── backend/                  # API REST (Node.js + Express + Sequelize/MySQL)
│   ├── db/
│   │   └── conn.js           # Conexão com o banco (Sequelize)
│   ├── models/                # As 7 entidades, com campos em português
│   │   ├── Usuario.js          # Inclui as colunas de permissão (pode_comprar, pode_cadastrar...)
│   │   ├── Categoria.js
│   │   ├── Produto.js
│   │   ├── Estoque.js
│   │   ├── Pedido.js
│   │   ├── ItemPedido.js
│   │   ├── Entrega.js
│   │   └── rel.js             # Relacionamentos entre as models
│   ├── controllers/            # Regras de negócio de cada entidade
│   ├── routes/                 # Rotas Express (públicas e privadas)
│   ├── middlewares/
│   │   └── auth.js             # autenticar (login) e permitir('permissao') (autorização)
│   ├── utils/
│   │   ├── validarCpf.js       # Validação matemática do CPF
│   │   └── permissoes.js       # Permissões padrão de cada cargo (CLIENTE/FUNCIONARIO/DONO)
│   ├── server.js                # Ponto de entrada da API
│   ├── sync.js                  # Sincroniza/recria as tabelas no MySQL
│   ├── criarDono.js             # Cria o primeiro DONO da loja (npm run dono)
│   ├── seed.js                  # Cardápio inicial: categorias + salgados com estoque (npm run seed)
│   ├── rest_client.http         # Testes de integração (extensão REST Client)
│   └── var_ambiente_env_exemplo.txt  # Exemplo de variáveis de ambiente (.env)
│
├── frontend/                  # HTML + CSS + JS puro (Padrão REST)
│   ├── index.html              # TELA DE LOGIN (arquivo principal / porta de entrada)
│   ├── html/                    # Demais telas do sistema
│   │   ├── inicio.html         # Página inicial / vitrine
│   │   ├── cadastro.html
│   │   ├── produtos.html
│   │   ├── carrinho.html
│   │   ├── pedidos.html
│   │   ├── perfil.html
│   │   └── admin.html          # Painel administrativo (produtos, estoque, relatórios)
│   ├── css/
│   │   └── style.css           # Tema rosa/roxo da Larilu Salgados
│   └── js/                      # Toda a lógica do front (auth, carrinho, API, etc.)
│
└── diagramas_UML/              # Modelagem do banco (ponto de partida)
```

## ⚙️ Como rodar o backend

1. Entre na pasta do backend e instale as dependências:
   ```bash
   cd backend
   npm install
   ```
2. Copie o arquivo de exemplo para `.env` e ajuste os dados do seu MySQL local:
   ```bash
   cp var_ambiente_env_exemplo.txt .env
   ```
3. Crie as 7 tabelas no banco (isso **apaga e recria** as tabelas):
   ```bash
   npm run sync
   ```
4. Crie o primeiro **dono** da loja (o cadastro público só cria clientes):
   ```bash
   npm run dono
   ```
   Isso cria o login `dono@larilusalgados.com.br` / senha `dono123`
   (pode editar os dados em `backend/criarDono.js` antes de rodar).
5. (Opcional) Cadastre o cardápio inicial — 4 categorias e 14 salgados já
   com estoque. Só roda se o banco ainda não tiver categorias:
   ```bash
   npm run seed
   ```
6. Suba a API:
   ```bash
   npm run dev    # com nodemon (recarrega sozinho)
   # ou
   npm start
   ```
   A API sobe por padrão em `http://localhost:3000`.

7. Use o arquivo `rest_client.http` (extensão **REST Client** do VSCode) para
   testar todas as rotas — cadastro, login, equipe/permissões, produtos,
   estoque, pedidos e relatórios.

## 🎨 Como rodar o frontend

O frontend é HTML/CSS/JS puro, sem build. Basta servir a pasta `frontend/`
com um servidor estático (ex: extensão **Live Server** do VSCode, ou
`npx serve frontend`) e abrir a raiz do site.

Os caminhos entre as páginas são relativos (`./` na raiz, `../` dentro de
`html/`), então também funciona abrindo o `index.html` direto com
`file://` no navegador — mas o recomendado é sempre usar um servidor local.

Antes de usar, confira em `frontend/js/config.js` se `API_BASE_URL` aponta
para o backend certo (local ou já publicado no Railway).

## 🔑 Fluxo de acesso e permissões

A **porta de entrada do sistema é a tela de login** (`index.html`). A partir
dela o usuário pode entrar na conta, criar um cadastro, ou clicar em
**"Entrar sem fazer login"** para navegar como visitante.

O sistema tem 3 cargos, cada um com um conjunto de permissões guardado no
próprio usuário (como no SG Master Web da empresa que inspirou este projeto):
comprar, cadastrar, editar, apagar, movimentar estoque e ver relatórios.

| Permissão | Cliente | Funcionário | Dono |
|---|:---:|:---:|:---:|
| Comprar | ✅ | ✅ | ✅ |
| Cadastrar produto | ❌ | ✅ | ✅ |
| Editar produto | ❌ | ✅ | ✅ |
| Apagar | ❌ | ❌ | ✅ |
| Movimentar estoque | ❌ | ✅ | ✅ |
| Ver relatórios | ❌ | ❌ | ✅ |

- **Visitante (sem login):** pode ver a vitrine, o catálogo de salgados, buscar
  por nome e filtrar por categoria. **Não** consegue adicionar itens ao
  carrinho nem finalizar pedido — ao tentar, recebe um aviso e é levado
  para a tela de login.
- **Cliente logado:** tudo do visitante, mais carrinho, checkout, perfil e
  histórico de pedidos.
- **Funcionário:** tudo do cliente, mais acesso ao Painel para cadastrar e
  editar produtos e mexer no estoque. Não vê relatórios nem pode apagar nada.
- **Dono:** acesso total, incluindo apagar produtos/pedidos, ver os
  relatórios com gráficos (Chart.js), e a aba **Equipe** do painel, onde
  cadastra funcionários e liga/desliga as permissões de cada um na hora
  (marcando ou desmarcando uma caixinha), sem precisar a pessoa logar de novo.

As permissões padrão de cada cargo ficam centralizadas em
`backend/utils/permissoes.js`, e são checadas nas rotas com o middleware
`permitir('nome_da_permissao')` (`backend/middlewares/auth.js`) — retorna
`401` sem login e `403` sem a permissão necessária.

## 🛒 Regras de negócio implementadas

- Venda só é permitida se houver estoque disponível; ao finalizar o pedido,
  o estoque é deduzido automaticamente.
- Desconto de 10% para subtotal a partir de R$ 60,00.
- Frete fixo de R$ 12,90, grátis para subtotal (já com desconto) a partir de
  R$ 100,00.
- Senhas criptografadas com `bcrypt`; rotas privadas protegidas por
  `jsonwebtoken` (retornam `401` se o token estiver ausente, inválido ou
  expirado).
- O checkout acontece numa **transação**: confere o estoque de cada item,
  calcula desconto e frete no servidor, grava o pedido, os itens e a entrega e
  dá baixa no estoque. Se qualquer passo falhar, nada é salvo pela metade.
- Preço, desconto e frete são sempre recalculados no backend — o front manda
  só os produtos e as quantidades.
- **Cancelar** (status `CANCELADO`) ou **apagar** um pedido devolve os itens ao
  estoque. Pedido cancelado não pode ser reaberto.
- Salgado que já foi vendido não pode ser apagado (os pedidos antigos perderiam
  a referência): o painel avisa para marcá-lo como **Inativo**. Inativos somem
  do cardápio, mas continuam no painel (`GET /produtos/painel`) para poder
  reativar.
- Categoria com produtos e usuário com pedidos também não podem ser apagados.
- O cliente só consulta os próprios pedidos e entregas; quem tem
  `pode_ver_relatorios` vê todos.
- O endereço de entrega fica no perfil (com ViaCEP) e é obrigatório para
  finalizar o pedido.
- Login com e-mail inexistente ou senha errada responde a mesma mensagem
  (`401 E-mail ou senha incorretos.`), para não revelar quais e-mails existem.
