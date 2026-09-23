/* =========================================================
   AUTENTICAÇÃO E PERMISSÕES

   Guarda o login (token JWT) e as permissões do usuário.
   As permissões vêm do backend na hora do login e servem para
   o site mostrar ou esconder os botões de cada ação.
   ========================================================= */
const Auth = {

  // ---------- SESSÃO ----------

  salvarSessao(token, usuario){
    localStorage.setItem(APP_CONFIG.CHAVES_STORAGE.TOKEN, token);
    localStorage.setItem(APP_CONFIG.CHAVES_STORAGE.USUARIO, JSON.stringify(usuario));
  },

  encerrarSessao(){
    localStorage.removeItem(APP_CONFIG.CHAVES_STORAGE.TOKEN);
    localStorage.removeItem(APP_CONFIG.CHAVES_STORAGE.USUARIO);
  },

  getToken(){
    return localStorage.getItem(APP_CONFIG.CHAVES_STORAGE.TOKEN);
  },

  getUsuario(){
    const bruto = localStorage.getItem(APP_CONFIG.CHAVES_STORAGE.USUARIO);
    return bruto ? JSON.parse(bruto) : null;
  },

  estaLogado(){
    return !!this.getToken();
  },

  // ---------- PERMISSÕES ----------

  // Devolve o cargo do usuário: CLIENTE, FUNCIONARIO ou DONO
  getCargo(){
    const usuario = this.getUsuario();
    return usuario ? usuario.tipo_usuario : null;
  },

  // Pergunta se o usuário tem uma permissão.
  // Ex: Auth.pode('pode_cadastrar')
  pode(permissao){
    const usuario = this.getUsuario();
    if (!usuario || !usuario.permissoes) return false;
    return usuario.permissoes[permissao] === true;
  },

  // O dono é quem gerencia a equipe e as permissões
  ehDono(){
    return this.getCargo() === 'DONO';
  },

  // Quem tem alguma permissão de gestão vê o Painel
  temAcessoAoPainel(){
    return this.pode('pode_cadastrar')
        || this.pode('pode_editar')
        || this.pode('pode_movimentar_estoque')
        || this.pode('pode_ver_relatorios');
  },

  // ---------- PROTEÇÃO DAS PÁGINAS ----------

  // Protege uma página privada.
  // Se não estiver logado, manda para o login e guarda a página de origem.
  // Se passar uma permissão, também confere se o usuário tem ela.
  protegerPagina({ permissaoNecessaria = null } = {}){
    if (!this.estaLogado()){
      const destino = encodeURIComponent(window.location.pathname);
      window.location.href = `${Caminho.raiz('index.html')}?redirect=${destino}`;
      return false;
    }

    if (permissaoNecessaria && !this.pode(permissaoNecessaria)){
      alert('Você não tem permissão para acessar esta área.');
      window.location.href = Caminho.pagina('inicio.html');
      return false;
    }

    return true;
  },

  logout(){
    this.encerrarSessao();
    window.location.href = Caminho.raiz('index.html');
  }
};
