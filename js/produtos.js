/* =========================================================
   CATÁLOGO DE PRODUTOS — carregamento automático, busca por
   nome e filtro por categoria (rotas públicas GET /produtos,
   GET /produtos/buscar, GET /categorias).
   ========================================================= */
(function () {
  let todosProdutos = [];
  let categoriaAtivaId = null;

  document.addEventListener('DOMContentLoaded', iniciar);

  async function iniciar(){
    const parametros = new URLSearchParams(window.location.search);
    categoriaAtivaId = parametros.get('categoria');

    await Promise.all([carregarCategorias(), carregarProdutos()]);

    document.getElementById('campoBuscaNome').addEventListener('input', debounce(aplicarFiltros, 250));
  }

  async function carregarCategorias(){
    const trilha = document.getElementById('trilhaCategorias');
    try {
      const categorias = await Api.listarCategorias();
      const lista = Array.isArray(categorias) ? categorias : (categorias.dados || []);

      const pilulas = [`<button class="pilula-categoria ${!categoriaAtivaId ? 'ativa' : ''}" data-cat="">Todas</button>`]
        .concat(lista.map(cat => `
          <button class="pilula-categoria ${String(cat.codCategoria) === categoriaAtivaId ? 'ativa' : ''}" data-cat="${cat.codCategoria}">${window._larilu.escaparHtml(cat.nome)}</button>
        `));
      trilha.innerHTML = pilulas.join('');

      trilha.querySelectorAll('.pilula-categoria').forEach(botao => {
        botao.addEventListener('click', () => {
          categoriaAtivaId = botao.dataset.cat || null;
          trilha.querySelectorAll('.pilula-categoria').forEach(b => b.classList.remove('ativa'));
          botao.classList.add('ativa');
          aplicarFiltros();
        });
      });
    } catch (erro) {
      trilha.innerHTML = '<span style="font-size:.85rem;color:var(--cor-texto-suave);">Não foi possível carregar as categorias.</span>';
    }
  }

  async function carregarProdutos(){
    const grade = document.getElementById('gradeProdutos');
    try {
      const produtos = await Api.listarProdutos();
      todosProdutos = Array.isArray(produtos) ? produtos : (produtos.dados || []);
      aplicarFiltros();
    } catch (erro) {
      grade.innerHTML = `<div class="estado-vazio" style="grid-column:1/-1;">
        <p>Não foi possível carregar o cardápio. Confira se o backend está no ar em <code>${APP_CONFIG.API_BASE_URL}</code>.</p>
      </div>`;
    }
  }

  function aplicarFiltros(){
    const termo = document.getElementById('campoBuscaNome').value.trim().toLowerCase();
    const grade = document.getElementById('gradeProdutos');

    let filtrados = todosProdutos.filter(p => p.ativo !== false);
    if (categoriaAtivaId){
      filtrados = filtrados.filter(p => String(p.idCategoria ?? p.categoriaProduto?.codCategoria) === String(categoriaAtivaId));
    }
    if (termo){
      filtrados = filtrados.filter(p => p.nome.toLowerCase().includes(termo));
    }

    if (!filtrados.length){
      grade.innerHTML = window._larilu.estadoVazio();
      return;
    }
    grade.innerHTML = filtrados.map(window._larilu.cartaoProdutoHtml).join('');
    window._larilu.ligarBotoesAdicionar(grade, filtrados);
  }

  function debounce(fn, atraso){
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), atraso);
    };
  }
})();
