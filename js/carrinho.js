/* =========================================================
   CARRINHO — renderização, ajuste de quantidades e checkout.
   A conversão do carrinho (localStorage) em pedido real no
   banco (POST /pedidos) só pode ocorrer com o usuário logado.
   ========================================================= */
(function () {
  document.addEventListener('DOMContentLoaded', renderizar);
  document.addEventListener('carrinho:alterado', renderizar);

  function renderizar(){
    const resumo = Carrinho.calcularResumo();
    const container = document.getElementById('conteudoCarrinho');

    if (!resumo.itens.length){
      container.innerHTML = `
        <div class="estado-vazio">
          <svg viewBox="0 0 24 24" fill="none"><path d="M3 4h2l2.4 12.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.6L21 8H6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.5" cy="20.5" r="1.4" fill="currentColor"/><circle cx="17.5" cy="20.5" r="1.4" fill="currentColor"/></svg>
          <p>Seu carrinho está vazio. Que tal experimentar uma coxinha quentinha?</p>
          <a href="${Caminho.pagina('produtos.html')}" class="btn btn-primario">Ver cardápio</a>
        </div>`;
      return;
    }

    container.innerHTML = `
      <div class="layout-carrinho">
        <div class="lista-carrinho" id="listaCarrinho">
          ${resumo.itens.map(itemHtml).join('')}
        </div>
        <aside class="resumo-pedido">
          <h3 style="margin-bottom:16px;">Resumo do pedido</h3>
          ${resumo.elegivelDesconto
            ? `<div class="faixa-desconto">🎉 Você ganhou ${(APP_CONFIG.DESCONTO.PERCENTUAL * 100).toFixed(0)}% de desconto por comprar acima de R$ ${APP_CONFIG.DESCONTO.VALOR_MINIMO.toFixed(2).replace('.', ',')}!</div>`
            : `<div class="faixa-desconto">Faltam R$ ${(APP_CONFIG.DESCONTO.VALOR_MINIMO - resumo.subtotal).toFixed(2).replace('.', ',')} para ganhar ${(APP_CONFIG.DESCONTO.PERCENTUAL * 100).toFixed(0)}% de desconto.</div>`}
          <div class="resumo-pedido__linha"><span>Subtotal</span><strong>R$ ${resumo.subtotal.toFixed(2).replace('.', ',')}</strong></div>
          ${resumo.desconto > 0 ? `<div class="resumo-pedido__linha desconto"><span>Desconto</span><strong>- R$ ${resumo.desconto.toFixed(2).replace('.', ',')}</strong></div>` : ''}
          <div class="resumo-pedido__linha"><span>Frete</span><strong>${resumo.frete === 0 ? 'Grátis' : `R$ ${resumo.frete.toFixed(2).replace('.', ',')}`}</strong></div>
          <div class="resumo-pedido__total"><span>Total</span><span>R$ ${resumo.total.toFixed(2).replace('.', ',')}</span></div>
          <button class="btn btn-primario btn-bloco" id="botaoFinalizar">Finalizar pedido</button>
          <p style="text-align:center; font-size:.8rem; margin-top:10px;">${Auth.estaLogado() ? 'Pedido será registrado na sua conta.' : 'Você precisará entrar ou criar uma conta para concluir.'}</p>
        </aside>
      </div>`;

    ligarEventosLista();
    document.getElementById('botaoFinalizar').addEventListener('click', finalizarPedido);
  }

  function itemHtml(item){
    return `
      <div class="item-carrinho" data-cod="${item.codProduto}">
        <div class="item-carrinho__img"><img src="${item.imagem_url || 'https://images.unsplash.com/photo-1601050690597-df0568f70950?q=80&w=200&auto=format&fit=crop'}" alt="${item.nome}"></div>
        <div class="item-carrinho__info">
          <div class="item-carrinho__nome">${item.nome}</div>
          <div class="item-carrinho__preco">R$ ${item.preco.toFixed(2).replace('.', ',')} / unid.</div>
        </div>
        <div class="seletor-qtd">
          <button data-acao="menos" aria-label="Diminuir quantidade">−</button>
          <span>${item.quantidade}</span>
          <button data-acao="mais" aria-label="Aumentar quantidade">+</button>
        </div>
        <div class="item-carrinho__subtotal">R$ ${(item.preco * item.quantidade).toFixed(2).replace('.', ',')}</div>
        <button class="item-carrinho__remover" aria-label="Remover item">
          <svg viewBox="0 0 24 24" fill="none"><path d="M4 7h16M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2m1 0-1 13a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2L7 7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
      </div>`;
  }

  function ligarEventosLista(){
    document.querySelectorAll('.item-carrinho').forEach(linha => {
      const cod = Number(linha.dataset.cod);
      linha.querySelector('[data-acao="mais"]').addEventListener('click', () => {
        const item = Carrinho.listar().find(i => i.codProduto === cod);
        const r = Carrinho.atualizarQuantidade(cod, item.quantidade + 1);
        if (!r.ok) Toast.erro(r.motivo);
      });
      linha.querySelector('[data-acao="menos"]').addEventListener('click', () => {
        const item = Carrinho.listar().find(i => i.codProduto === cod);
        Carrinho.atualizarQuantidade(cod, item.quantidade - 1);
      });
      linha.querySelector('.item-carrinho__remover').addEventListener('click', () => Carrinho.remover(cod));
    });
  }

  async function finalizarPedido(){
    if (!Auth.estaLogado()){
      Toast.info('Entre na sua conta para finalizar o pedido.');
      window.location.href = Caminho.raiz('index.html') + '?redirect=' + encodeURIComponent(window.location.pathname);
      return;
    }

    // Mesmo logado, a pessoa precisa ter a permissão de comprar
    if (!Auth.pode('pode_comprar')){
      Toast.erro('A sua conta não tem permissão para finalizar compras.');
      return;
    }

    const resumo = Carrinho.calcularResumo();
    const botao = document.getElementById('botaoFinalizar');
    botao.disabled = true;
    botao.innerHTML = '<span class="spinner"></span> Enviando pedido...';

    // Só os produtos e as quantidades vão para o backend.
    // Preço, desconto e frete são recalculados no servidor (ninguém muda o preço pelo navegador).
    const payload = {
      itens: resumo.itens.map(i => ({ idProduto: i.codProduto, quantidade: i.quantidade }))
    };

    try {
      await Api.finalizarPedido(payload);
      Carrinho.limpar();
      Toast.sucesso('Pedido realizado com sucesso! 🎉');
      setTimeout(() => window.location.href = Caminho.pagina('pedidos.html'), 900);
    } catch (erro) {
      Toast.erro(erro.message || 'Não foi possível finalizar o pedido.');
      botao.disabled = false;
      botao.textContent = 'Finalizar pedido';

      // Sem endereço cadastrado (ex: funcionário criado pelo painel): manda completar no perfil
      if (erro.message && erro.message.includes('endereço')){
        setTimeout(() => window.location.href = Caminho.pagina('perfil.html') + '?endereco=1', 1600);
      }
    }
  }
})();
