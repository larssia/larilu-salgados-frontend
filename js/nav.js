/* =========================================================
   NAVEGAÇÃO — injeta o header em todas as páginas e ajusta
   a interface conforme o estado de login (visitante / cliente
   / admin), conforme a divisão pública x privada do sistema.
   ========================================================= */
(function () {
  // Lê a página na hora de montar o header (o script pode ser carregado no
  // <head>, quando o <body> ainda não existe — como no inicio.html)
  const linkAtivo = (chave) => (chave === (document.body.dataset.pagina || '') ? 'ativo' : '');

  const marcaSvg = `
    <svg class="marca__selo" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="20" cy="20" r="20" fill="#7C2E96"/>
      <path d="M12 24c0-6 4-11 8-11s8 5 8 11-3.5 8-8 8-8-2-8-8Z" fill="#F0A93B"/>
      <path d="M14 21c1.2-3 3.4-5 6-5s4.8 2 6 5" stroke="#5C1E73" stroke-width="1.6" stroke-linecap="round"/>
      <circle cx="16.5" cy="19" r="1.1" fill="#5C1E73"/>
      <circle cx="23.5" cy="19" r="1.1" fill="#5C1E73"/>
    </svg>`;

  const montarHeaderHtml = () => `
    <div class="faixa-promo">
      Retirada e entrega em Florianópolis · <strong>Frete grátis</strong> em compras acima de R$ 100
    </div>
    <header class="header">
      <div class="container header__bar">
        <div style="display:flex; align-items:center; gap:14px;">
          <button class="btn-menu-mobile" id="botaoMenuMobile" aria-label="Abrir menu" aria-expanded="false">
            <svg viewBox="0 0 24 24" fill="none" width="24" height="24"><path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          </button>
          <a href="${Caminho.pagina('inicio.html')}" class="marca">
            ${marcaSvg}
            <span class="marca__texto">Larilu <span>Salgados</span></span>
          </a>
        </div>

        <nav class="nav-principal" id="navPrincipal">
          <a href="${Caminho.pagina('inicio.html')}" class="${linkAtivo('inicio')}">Início</a>
          <a href="${Caminho.pagina('produtos.html')}" class="${linkAtivo('produtos')}">Cardápio</a>
          <a href="${Caminho.pagina('pedidos.html')}" class="somente-logado ${linkAtivo('pedidos')}">Meus pedidos</a>
          <a href="${Caminho.pagina('admin.html')}" class="somente-painel ${linkAtivo('admin')}">Painel admin</a>
        </nav>

        <div class="header__acoes">
          <a href="${Caminho.pagina('carrinho.html')}" class="icone-carrinho" aria-label="Carrinho de compras">
            <svg viewBox="0 0 24 24" fill="none"><path d="M3 4h2l2.4 12.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.6L21 8H6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.5" cy="20.5" r="1.4" fill="currentColor"/><circle cx="17.5" cy="20.5" r="1.4" fill="currentColor"/></svg>
            <span class="badge-carrinho oculto">0</span>
          </a>

          <div class="somente-visitante" style="gap:10px;">
            <a href="${Caminho.raiz('index.html')}" class="btn btn-fantasma">Entrar</a>
            <a href="${Caminho.pagina('cadastro.html')}" class="btn btn-primario btn-sm">Criar conta</a>
          </div>

          <div class="menu-usuario somente-logado">
            <button class="chip-usuario" id="botaoMenuUsuario">
              <span class="chip-usuario__avatar" id="inicialUsuario">?</span>
              <span id="nomeUsuarioChip" class="texto-entrar-label">Você</span>
            </button>
            <div class="dropdown-usuario" id="dropdownUsuario">
              <a href="${Caminho.pagina('perfil.html')}">Meu perfil</a>
              <a href="${Caminho.pagina('pedidos.html')}">Meus pedidos</a>
              <a href="${Caminho.pagina('admin.html')}" class="somente-painel">Painel admin</a>
              <button id="botaoSair">Sair da conta</button>
            </div>
          </div>
        </div>
      </div>
    </header>
  `;

  const montarFooterHtml = () => `
    <footer class="rodape">
      <div class="container">
        <div class="rodape__grade">
          <div>
            <div class="rodape__marca">${marcaSvg}<span>Larilu Salgados</span></div>
            <p style="color:rgba(255,255,255,.7); max-width:34ch;">Salgadinhos fritos artesanais, feitos na hora e entregues quentinhos. Coxinha, pastel, risole e muito mais.</p>
          </div>
          <div>
            <h4>Navegue</h4>
            <a href="${Caminho.pagina('inicio.html')}">Início</a>
            <a href="${Caminho.pagina('produtos.html')}">Cardápio</a>
            <a href="${Caminho.pagina('carrinho.html')}">Carrinho</a>
            <a href="${Caminho.raiz('index.html')}">Entrar</a>
          </div>
          <div>
            <h4>Atendimento</h4>
            <a href="tel:+5548999990000">(48) 99999-0000</a>
            <a href="mailto:contato@larilusalgados.com.br">contato@larilusalgados.com.br</a>
            <a href="#">Seg. a Sáb. · 10h às 21h</a>
          </div>
        </div>
        <div class="rodape__base">© ${new Date().getFullYear()} Larilu Salgados. Todos os direitos reservados.</div>
      </div>
    </footer>
  `;

  document.addEventListener('DOMContentLoaded', () => {
    const montagemHeader = document.getElementById('montagem-header');
    const montagemFooter = document.getElementById('montagem-footer');
    if (montagemHeader) montagemHeader.innerHTML = montarHeaderHtml();
    if (montagemFooter) montagemFooter.innerHTML = montarFooterHtml();

    aplicarEstadoSessao();
    ligarEventosNav();
    Carrinho._atualizarBadge();
  });

  function aplicarEstadoSessao(){
    const logado = Auth.estaLogado();
    const temPainel = Auth.temAcessoAoPainel();
    const usuario = Auth.getUsuario();

    // A classe .liberado mostra o elemento (o CSS esconde por padrão)
    document.querySelectorAll('.somente-logado').forEach(el => {
      el.classList.toggle('liberado', logado);
    });
    document.querySelectorAll('.somente-visitante').forEach(el => {
      el.style.display = logado ? 'none' : 'flex';
    });
    // O Painel só aparece para quem tem alguma permissão de gestão
    document.querySelectorAll('.somente-painel').forEach(el => {
      el.classList.toggle('liberado', logado && temPainel);
    });
    // Algumas áreas (como Equipe) são só do dono da loja
    document.querySelectorAll('.somente-dono').forEach(el => {
      el.classList.toggle('liberado', logado && Auth.ehDono());
    });

    if (logado && usuario){
      const nomeCurto = usuario.nome ? usuario.nome.split(' ')[0] : 'Você';
      const inicial = usuario.nome ? usuario.nome.charAt(0).toUpperCase() : '?';
      const chipNome = document.getElementById('nomeUsuarioChip');
      const chipInicial = document.getElementById('inicialUsuario');
      if (chipNome) chipNome.textContent = nomeCurto;
      if (chipInicial) chipInicial.textContent = inicial;
    }
  }

  function ligarEventosNav(){
    const botaoMenuMobile = document.getElementById('botaoMenuMobile');
    const navPrincipal = document.getElementById('navPrincipal');
    if (botaoMenuMobile && navPrincipal){
      botaoMenuMobile.addEventListener('click', () => {
        const aberto = navPrincipal.classList.toggle('aberto');
        botaoMenuMobile.setAttribute('aria-expanded', String(aberto));
      });
    }

    const botaoMenuUsuario = document.getElementById('botaoMenuUsuario');
    const dropdownUsuario = document.getElementById('dropdownUsuario');
    if (botaoMenuUsuario && dropdownUsuario){
      botaoMenuUsuario.addEventListener('click', (e) => {
        e.stopPropagation();
        dropdownUsuario.classList.toggle('aberto');
      });
      document.addEventListener('click', () => dropdownUsuario.classList.remove('aberto'));
    }

    const botaoSair = document.getElementById('botaoSair');
    if (botaoSair){
      botaoSair.addEventListener('click', () => Auth.logout());
    }
  }
})();
