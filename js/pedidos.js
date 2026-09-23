/* =========================================================
   HISTÓRICO DE PEDIDOS (rota privada)
   GET /pedidos/meus-pedidos
   ========================================================= */
(function () {
  document.addEventListener('DOMContentLoaded', () => {
    if (!Auth.protegerPagina()) return;
    carregarPedidos();
  });

  async function carregarPedidos(){
    const container = document.getElementById('conteudoPedidos');
    try {
      const resposta = await Api.meusPedidos();
      const pedidos = Array.isArray(resposta) ? resposta : (resposta.dados || []);

      if (!pedidos.length){
        container.innerHTML = `
          <div class="estado-vazio">
            <svg viewBox="0 0 24 24" fill="none"><path d="M20 7 12 3 4 7v10l8 4 8-4V7Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M4 7l8 4 8-4M12 11v10" stroke="currentColor" stroke-width="1.6"/></svg>
            <p>Você ainda não fez nenhum pedido.</p>
            <a href="${Caminho.pagina('produtos.html')}" class="btn btn-primario">Ver cardápio</a>
          </div>`;
        return;
      }

      container.innerHTML = `
        <div class="envoltorio-tabela">
          <table class="tabela-dados">
            <thead>
              <tr>
                <th>Pedido</th>
                <th>Data</th>
                <th>Itens</th>
                <th>Total</th>
                <th>Status</th>
                <th>Entrega</th>
              </tr>
            </thead>
            <tbody>
              ${pedidos.map(linhaPedido).join('')}
            </tbody>
          </table>
        </div>`;
    } catch (erro) {
      container.innerHTML = `<div class="estado-vazio"><p>${erro.message || 'Não foi possível carregar seus pedidos.'}</p></div>`;
    }
  }

  function linhaPedido(pedido){
    const data = pedido.dataPedido ? new Date(pedido.dataPedido).toLocaleDateString('pt-BR') : '—';
    const totalItens = (pedido.itensPedido || pedido.itens || []).reduce((soma, i) => soma + (i.quantidade || 0), 0);
    const status = (pedido.status || 'PENDENTE_PAGAMENTO').toLowerCase();
    const statusEntrega = pedido.entregaPedido?.statusEntrega || pedido.statusEntrega;

    return `
      <tr>
        <td>#${String(pedido.codPedido).padStart(4, '0')}</td>
        <td>${data}</td>
        <td>${totalItens} item(ns)</td>
        <td><strong>R$ ${Number(pedido.valorTotal || 0).toFixed(2).replace('.', ',')}</strong></td>
        <td><span class="selo-status ${status}">${formatarStatus(status)}</span></td>
        <td>${statusEntrega ? `<span class="selo-status ${statusEntrega.toLowerCase()}">${formatarStatus(statusEntrega.toLowerCase())}</span>` : '—'}</td>
      </tr>`;
  }

  function formatarStatus(status){
    const mapa = {
      pendente_pagamento: 'Pagamento pendente',
      pago: 'Pago',
      enviado: 'Enviado',
      entregue: 'Entregue',
      cancelado: 'Cancelado',
      em_transito: 'Em trânsito',
      saiu_para_entrega: 'Saiu p/ entrega',
      extraviado: 'Extraviado'
    };
    return mapa[status] || status;
  }
})();
