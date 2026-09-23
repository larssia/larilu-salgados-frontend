/* =========================================================
   CARRINHO DE COMPRAS — persistido em localStorage
   Regra de negócio: só é possível adicionar item se houver
   quantidade disponível em estoque; se o estoque for 0, a
   ação é bloqueada com alerta.
   ========================================================= */
const Carrinho = {
  _ler(){
    const bruto = localStorage.getItem(APP_CONFIG.CHAVES_STORAGE.CARRINHO);
    return bruto ? JSON.parse(bruto) : [];
  },

  _salvar(itens){
    localStorage.setItem(APP_CONFIG.CHAVES_STORAGE.CARRINHO, JSON.stringify(itens));
    this._atualizarBadge();
    document.dispatchEvent(new CustomEvent('carrinho:alterado', { detail: itens }));
  },

  listar(){
    return this._ler();
  },

  totalItens(){
    return this._ler().reduce((soma, item) => soma + item.quantidade, 0);
  },

  /**
   * Adiciona um produto ao carrinho respeitando o estoque disponível.
   * @returns {{ok:boolean, motivo?:string}}
   */
  adicionar(produto, quantidadeDesejada = 1){
    const estoqueDisponivel = produto.estoqueProduto?.quantidade_atual ?? produto.quantidade_atual ?? 0;

    if (estoqueDisponivel <= 0){
      return { ok: false, motivo: 'Ops! Esse salgadinho está sem estoque no momento.' };
    }

    const itens = this._ler();
    const existente = itens.find(i => i.codProduto === produto.codProduto);
    const quantidadeAtualNoCarrinho = existente ? existente.quantidade : 0;

    if (quantidadeAtualNoCarrinho + quantidadeDesejada > estoqueDisponivel){
      return { ok: false, motivo: `Só temos ${estoqueDisponivel} unidade(s) de "${produto.nome}" disponível(is).` };
    }

    if (existente){
      existente.quantidade += quantidadeDesejada;
    } else {
      itens.push({
        codProduto: produto.codProduto,
        nome: produto.nome,
        preco: Number(produto.preco),
        imagem_url: produto.imagem_url,
        estoqueDisponivel,
        quantidade: quantidadeDesejada
      });
    }
    this._salvar(itens);
    return { ok: true };
  },

  atualizarQuantidade(codProduto, novaQuantidade){
    const itens = this._ler();
    const item = itens.find(i => i.codProduto === codProduto);
    if (!item) return { ok: false };

    if (novaQuantidade <= 0){
      return this.remover(codProduto);
    }
    if (novaQuantidade > item.estoqueDisponivel){
      return { ok: false, motivo: `Estoque máximo disponível: ${item.estoqueDisponivel}.` };
    }
    item.quantidade = novaQuantidade;
    this._salvar(itens);
    return { ok: true };
  },

  remover(codProduto){
    const itens = this._ler().filter(i => i.codProduto !== codProduto);
    this._salvar(itens);
    return { ok: true };
  },

  limpar(){
    this._salvar([]);
  },

  calcularResumo(){
    const itens = this._ler();
    const subtotal = itens.reduce((soma, item) => soma + item.preco * item.quantidade, 0);
    const elegivelDesconto = subtotal >= APP_CONFIG.DESCONTO.VALOR_MINIMO;
    const desconto = elegivelDesconto ? subtotal * APP_CONFIG.DESCONTO.PERCENTUAL : 0;
    const subtotalComDesconto = subtotal - desconto;
    const frete = itens.length === 0
      ? 0
      : (subtotalComDesconto >= APP_CONFIG.FRETE.GRATIS_ACIMA_DE ? 0 : APP_CONFIG.FRETE.VALOR_PADRAO);
    const total = subtotalComDesconto + frete;

    return { itens, subtotal, desconto, frete, total, elegivelDesconto };
  },

  _atualizarBadge(){
    document.querySelectorAll('.badge-carrinho').forEach(badge => {
      const total = this.totalItens();
      badge.textContent = total;
      badge.classList.toggle('oculto', total === 0);
    });
  }
};

document.addEventListener('DOMContentLoaded', () => Carrinho._atualizarBadge());
