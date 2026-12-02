/* =========================================================
   API — camada única de comunicação com o backend (REST)
   Espelha exatamente as rotas descritas na especificação:

   PÚBLICAS
     POST /login
     POST /usuarios
     GET  /produtos
     GET  /produtos/:id | /produtos/buscar?nome=&categoria=
     GET  /categorias

   PRIVADAS (Authorization: Bearer <token>)
     GET   /usuarios/perfil
     PUT   /usuarios/:id
     PATCH /usuarios/:id
     POST  /pedidos
     GET   /pedidos/meus-pedidos
     GET   /produtos/painel                    (admin — inclui os inativos)
     POST/PUT/PATCH/DELETE /produtos(/:id)     (admin)
     POST/PUT /estoque(/:id)                   (admin)
     GET  /relatorios/vendas
     GET  /relatorios/estoque
   ========================================================= */

class ErroApi extends Error {
  constructor(mensagem, status){
    super(mensagem);
    this.status = status;
  }
}

const Api = {
  async _requisicao(caminho, { metodo = 'GET', corpo = null, autenticado = false } = {}){
    const cabecalhos = { 'Content-Type': 'application/json' };
    if (autenticado){
      const token = Auth.getToken();
      if (token) cabecalhos['Authorization'] = `Bearer ${token}`;
    }

    let resposta;
    try {
      resposta = await fetch(`${APP_CONFIG.API_BASE_URL}${caminho}`, {
        method: metodo,
        headers: cabecalhos,
        body: corpo ? JSON.stringify(corpo) : undefined
      });
    } catch (erroRede) {
      throw new ErroApi('Não foi possível conectar ao servidor. Verifique sua internet ou tente novamente em instantes.', 0);
    }

    if (resposta.status === 401 && autenticado){
      Auth.encerrarSessao();
      const destino = encodeURIComponent(window.location.pathname);
      window.location.href = `${Caminho.raiz('index.html')}?expirado=1&redirect=${destino}`;
      throw new ErroApi('Sessão expirada.', 401);
    }

    const tipoConteudo = resposta.headers.get('content-type') || '';
    const dados = tipoConteudo.includes('application/json') ? await resposta.json().catch(() => null) : null;

    if (!resposta.ok){
      const mensagem = (dados && (dados.mensagem || dados.message || dados.erro)) || `Erro ao processar a solicitação (${resposta.status}).`;
      throw new ErroApi(mensagem, resposta.status);
    }
    return dados;
  },

  // ---------- AUTENTICAÇÃO ----------
  login(email, senha){
    return this._requisicao('/login', { metodo: 'POST', corpo: { email, senha } });
  },

  // ---------- USUÁRIOS ----------
  cadastrarUsuario(payload){
    return this._requisicao('/usuarios', { metodo: 'POST', corpo: payload });
  },
  consultarPerfil(){
    return this._requisicao('/usuarios/perfil', { autenticado: true });
  },
  atualizarUsuario(id, payload){
    return this._requisicao(`/usuarios/${id}`, { metodo: 'PUT', corpo: payload, autenticado: true });
  },
  atualizarUsuarioParcial(id, payload){
    return this._requisicao(`/usuarios/${id}`, { metodo: 'PATCH', corpo: payload, autenticado: true });
  },

  // ---------- EQUIPE (somente DONO) ----------
  cadastrarMembroEquipe(payload){
    return this._requisicao('/usuarios/equipe', { metodo: 'POST', corpo: payload, autenticado: true });
  },
  listarUsuarios(){
    return this._requisicao('/usuarios', { autenticado: true });
  },
  alterarPermissoes(id, payload){
    return this._requisicao(`/usuarios/${id}/permissoes`, { metodo: 'PATCH', corpo: payload, autenticado: true });
  },
  apagarUsuario(id){
    return this._requisicao(`/usuarios/${id}`, { metodo: 'DELETE', autenticado: true });
  },

  // ---------- CATEGORIAS ----------
  listarCategorias(){
    return this._requisicao('/categorias');
  },

  // ---------- PRODUTOS ----------
  listarProdutos(){
    return this._requisicao('/produtos');
  },
  // Painel admin: traz também os produtos inativos, para poder reativá-los
  listarProdutosPainel(){
    return this._requisicao('/produtos/painel', { autenticado: true });
  },
  buscarProdutos({ nome = '', categoria = '' } = {}){
    const parametros = new URLSearchParams();
    if (nome) parametros.set('nome', nome);
    if (categoria) parametros.set('categoria', categoria);
    const query = parametros.toString();
    return this._requisicao(`/produtos/buscar${query ? `?${query}` : ''}`);
  },
  consultarProduto(id){
    return this._requisicao(`/produtos/${id}`);
  },
  criarProduto(payload){
    return this._requisicao('/produtos', { metodo: 'POST', corpo: payload, autenticado: true });
  },
  atualizarProduto(id, payload){
    return this._requisicao(`/produtos/${id}`, { metodo: 'PUT', corpo: payload, autenticado: true });
  },
  atualizarProdutoParcial(id, payload){
    return this._requisicao(`/produtos/${id}`, { metodo: 'PATCH', corpo: payload, autenticado: true });
  },
  apagarProduto(id){
    return this._requisicao(`/produtos/${id}`, { metodo: 'DELETE', autenticado: true });
  },

  // ---------- ESTOQUE ----------
  registrarMovimentoEstoque(payload){
    return this._requisicao('/estoque', { metodo: 'POST', corpo: payload, autenticado: true });
  },
  atualizarEstoque(id, payload){
    return this._requisicao(`/estoque/${id}`, { metodo: 'PUT', corpo: payload, autenticado: true });
  },

  // ---------- PEDIDOS ----------
  finalizarPedido(payload){
    return this._requisicao('/pedidos', { metodo: 'POST', corpo: payload, autenticado: true });
  },
  meusPedidos(){
    return this._requisicao('/pedidos/meus-pedidos', { autenticado: true });
  },

  // ---------- RELATÓRIOS ----------
  relatorioVendas(){
    return this._requisicao('/relatorios/vendas', { autenticado: true });
  },
  relatorioEstoque(){
    return this._requisicao('/relatorios/estoque', { autenticado: true });
  },

  // ---------- VIACEP ----------
  async consultarCep(cep){
    const cepLimpo = cep.replace(/\D/g, '');
    const resposta = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);
    const dados = await resposta.json();
    if (dados.erro) throw new ErroApi('CEP não encontrado.', 404);
    return dados;
  }
};
