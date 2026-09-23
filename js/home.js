/* =========================================================
   PÁGINA INICIAL — categorias + produtos em destaque
   ========================================================= */
(function () {
  document.addEventListener('DOMContentLoaded', iniciar);

  async function iniciar(){
    // Este arquivo também é carregado em produtos.html só para reaproveitar as
    // funções dos cards (window._larilu). Se não estivermos na página inicial,
    // não há nada para montar aqui.
    if (document.body.dataset.pagina !== 'inicio') return;

    await Promise.all([carregarCategorias(), carregarDestaques()]);
  }

  async function carregarCategorias(){
    const trilha = document.getElementById('trilhaCategoriasHome');
    try {
      const categorias = await Api.listarCategorias();
      const lista = Array.isArray(categorias) ? categorias : (categorias.dados || []);
      document.getElementById('statTotalCategorias').textContent = lista.length;

      if (!lista.length){
        trilha.innerHTML = '';
        return;
      }
      trilha.innerHTML = lista.map(cat => `
        <a href="${Caminho.pagina('produtos.html')}?categoria=${cat.codCategoria}" class="pilula-categoria">${escaparHtml(cat.nome)}</a>
      `).join('');
    } catch (erro) {
      trilha.innerHTML = '<span style="color:var(--cor-texto-suave); font-size:.85rem;">Não foi possível carregar as categorias agora.</span>';
      document.getElementById('statTotalCategorias').textContent = '—';
    }
  }

  async function carregarDestaques(){
    const grade = document.getElementById('grade-destaques');
    try {
      const produtos = await Api.listarProdutos();
      const lista = (Array.isArray(produtos) ? produtos : (produtos.dados || [])).filter(p => p.ativo !== false).slice(0, 4);
      document.getElementById('statTotalProdutos').textContent = (Array.isArray(produtos) ? produtos.length : (produtos.dados || []).length) || 0;

      if (!lista.length){
        grade.innerHTML = estadoVazio();
        return;
      }
      grade.innerHTML = lista.map(cartaoProdutoHtml).join('');
      ligarBotoesAdicionar(grade, lista);
    } catch (erro) {
      grade.innerHTML = `<div class="estado-vazio" style="grid-column:1/-1;">
        <p>Não foi possível carregar os produtos. Confira se o backend está no ar em <code>${APP_CONFIG.API_BASE_URL}</code>.</p>
      </div>`;
    }
  }

  function estadoVazio(){
    return `<div class="estado-vazio" style="grid-column:1/-1;">
      <svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.6"/><path d="M9 15c1 1 2 1.4 3 1.4s2-.4 3-1.4M9 10h.01M15 10h.01" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
      <p>Nenhum salgadinho disponível no momento. Volte em breve!</p>
    </div>`;
  }

  function cartaoProdutoHtml(produto){
    const estoque = produto.estoqueProduto?.quantidade_atual ?? produto.quantidade_atual ?? null;
    const semEstoque = estoque === 0;
    const estoqueBaixo = estoque !== null && estoque > 0 && estoque <= (produto.estoqueProduto?.quantidade_minima ?? 5);
    const imagem = produto.imagem_url || 'https://images.unsplash.com/photo-1601050690597-df0568f70950?q=80&w=600&auto=format&fit=crop';

    return `
      <div class="cartao-produto" data-cod="${produto.codProduto}">
        <div class="cartao-produto__midia">
          <img src="${imagem}" alt="${escaparHtml(produto.nome)}" loading="lazy">
          ${produto.categoriaProduto?.nome ? `<span class="cartao-produto__categoria">${escaparHtml(produto.categoriaProduto.nome)}</span>` : ''}
          ${semEstoque ? '<div class="cartao-produto__esgotado">Esgotado</div>' : ''}
        </div>
        <div class="cartao-produto__corpo">
          <div class="cartao-produto__nome">${escaparHtml(produto.nome)}</div>
          <div class="cartao-produto__desc">${escaparHtml(produto.descricao || '')}</div>
          ${estoque !== null ? `<div class="cartao-produto__estoque ${estoqueBaixo ? 'baixo' : ''}">${semEstoque ? 'Sem estoque' : `${estoque} unid. disponíveis`}</div>` : ''}
          <div class="cartao-produto__rodape">
            <div class="cartao-produto__preco"><small>a partir de</small>R$ ${Number(produto.preco).toFixed(2).replace('.', ',')}</div>
            <button class="btn-add" data-cod="${produto.codProduto}" ${semEstoque ? 'disabled' : ''} aria-label="Adicionar ${escaparHtml(produto.nome)} ao carrinho">
              <svg viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>
            </button>
          </div>
        </div>
      </div>`;
  }

  function ligarBotoesAdicionar(container, produtos){
    container.querySelectorAll('.btn-add').forEach(botao => {
      botao.addEventListener('click', () => {
        // Adicionar ao carrinho só é permitido para quem está logado
        if (!Auth.estaLogado()){
          Toast.erro('Faça login para adicionar itens ao carrinho.');
          const destino = encodeURIComponent(window.location.pathname + window.location.search);
          setTimeout(() => window.location.href = `${Caminho.raiz('index.html')}?redirect=${destino}`, 900);
          return;
        }

        // Mesmo logado, a pessoa precisa ter a permissão de comprar
        if (!Auth.pode('pode_comprar')){
          Toast.erro('A sua conta não tem permissão para comprar.');
          return;
        }

        const cod = Number(botao.dataset.cod);
        const produto = produtos.find(p => p.codProduto === cod);
        const resultado = Carrinho.adicionar(produto, 1);
        if (resultado.ok){
          Toast.sucesso(`"${produto.nome}" adicionado ao carrinho!`);
        } else {
          Toast.erro(resultado.motivo);
        }
      });
    });
  }

  function escaparHtml(texto){
    const div = document.createElement('div');
    div.textContent = texto ?? '';
    return div.innerHTML;
  }

  window._larilu = { escaparHtml, cartaoProdutoHtml, ligarBotoesAdicionar, estadoVazio };
})();
