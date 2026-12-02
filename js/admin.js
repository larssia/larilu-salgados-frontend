/* =========================================================
   PAINEL ADMINISTRATIVO (rota privada)

   Quem entra aqui precisa ter alguma permissão de gestão.
   Dentro do painel, cada parte é liberada conforme a permissão:
     - pode_cadastrar          -> botão de novo produto
     - pode_editar             -> botão de editar
     - pode_apagar             -> botão de apagar
     - pode_movimentar_estoque -> aba de estoque
     - pode_ver_relatorios     -> aba de relatórios (gráficos)
   ========================================================= */
(function () {
  let categorias = [];
  let produtosCache = [];
  let graficoCategoria = null;
  let graficoFaturamento = null;

  document.addEventListener('DOMContentLoaded', () => {
    // Precisa estar logado e ter pelo menos uma permissão de gestão
    if (!Auth.protegerPagina()) return;

    if (!Auth.temAcessoAoPainel()){
      alert('Você não tem permissão para acessar o painel.');
      window.location.href = Caminho.pagina('inicio.html');
      return;
    }

    aplicarPermissoesNaTela();

    ligarAbas();
    ligarModais();
    carregarCategorias().then(() => {
      carregarProdutos();
    });

    if (Auth.pode('pode_movimentar_estoque')) carregarEstoque();
    if (Auth.pode('pode_ver_relatorios')) carregarRelatorios();
    if (Auth.ehDono()) carregarEquipe();

    document.getElementById('buscaProdutosAdmin').addEventListener('input', debounce(renderizarTabelaProdutos, 250));
    document.getElementById('formProduto').addEventListener('submit', salvarProduto);
    document.getElementById('formEstoque').addEventListener('submit', salvarEstoque);
  });

  // ---------------- PERMISSÕES NA TELA ----------------
  // Esconde os botões e abas que o usuário não pode usar.
  function aplicarPermissoesNaTela(){
    mostrarSePuder('.exige-cadastrar', 'pode_cadastrar');
    mostrarSePuder('.exige-editar', 'pode_editar');
    mostrarSePuder('.exige-apagar', 'pode_apagar');
    mostrarSePuder('.exige-estoque', 'pode_movimentar_estoque');
    mostrarSePuder('.exige-relatorios', 'pode_ver_relatorios');

    // Mostra o cargo do usuário no topo do painel
    const etiqueta = document.getElementById('cargoUsuario');
    if (etiqueta) etiqueta.textContent = Auth.getCargo() || '';
  }

  function mostrarSePuder(seletor, permissao){
    const liberado = Auth.pode(permissao);
    document.querySelectorAll(seletor).forEach(el => {
      el.style.display = liberado ? '' : 'none';
    });
  }

  // ---------------- ABAS ----------------
  function ligarAbas(){
    document.querySelectorAll('.aba').forEach(botao => {
      botao.addEventListener('click', () => {
        document.querySelectorAll('.aba').forEach(b => b.classList.remove('ativa'));
        document.querySelectorAll('.painel-aba').forEach(p => p.classList.remove('ativo'));
        botao.classList.add('ativa');
        document.getElementById(`painel-${botao.dataset.aba}`).classList.add('ativo');
      });
    });

    abrirPrimeiraAbaLiberada();
  }

  // Se a aba que abre por padrão estiver escondida por falta de permissão,
  // abre a primeira aba que o usuário realmente pode ver.
  function abrirPrimeiraAbaLiberada(){
    const abas = Array.from(document.querySelectorAll('.aba'));
    const abaAtiva = abas.find(b => b.classList.contains('ativa'));

    // Confere o display calculado (vale tanto para o style quanto para o CSS)
    const visivel = (botao) => getComputedStyle(botao).display !== 'none';

    if (abaAtiva && visivel(abaAtiva)) return;

    const primeiraLiberada = abas.find(visivel);
    if (primeiraLiberada) primeiraLiberada.click();
  }

  // ---------------- CATEGORIAS ----------------
  async function carregarCategorias(){
    try {
      const resposta = await Api.listarCategorias();
      categorias = Array.isArray(resposta) ? resposta : (resposta.dados || []);
      const select = document.getElementById('produtoCategoria');
      select.innerHTML = categorias.map(c => `<option value="${c.codCategoria}">${c.nome}</option>`).join('');
    } catch (erro) {
      Toast.erro('Não foi possível carregar as categorias.');
    }
  }

  // ---------------- PRODUTOS (CRUD) ----------------
  async function carregarProdutos(){
    try {
      // Usa a lista do painel, que inclui os salgados inativos
      const resposta = await Api.listarProdutosPainel();
      produtosCache = Array.isArray(resposta) ? resposta : (resposta.dados || []);
      renderizarTabelaProdutos();
    } catch (erro) {
      document.getElementById('corpoTabelaProdutos').innerHTML =
        `<tr><td colspan="6" class="texto-centro" style="padding:24px;">${erro.message || 'Erro ao carregar produtos.'}</td></tr>`;
    }
  }

  function renderizarTabelaProdutos(){
    const termo = document.getElementById('buscaProdutosAdmin').value.trim().toLowerCase();
    const corpo = document.getElementById('corpoTabelaProdutos');
    const lista = produtosCache.filter(p => p.nome.toLowerCase().includes(termo));

    if (!lista.length){
      corpo.innerHTML = `<tr><td colspan="6" class="texto-centro" style="padding:24px;">Nenhum produto encontrado.</td></tr>`;
      return;
    }

    // Só monta os botões que o usuário tem permissão de usar
    const podeEditar = Auth.pode('pode_editar');
    const podeApagar = Auth.pode('pode_apagar');

    corpo.innerHTML = lista.map(p => `
      <tr>
        <td>#${p.codProduto}</td>
        <td>${p.nome}</td>
        <td>${p.categoriaProduto?.nome || nomeCategoriaPorId(p.idCategoria) || '—'}</td>
        <td>R$ ${Number(p.preco).toFixed(2).replace('.', ',')}</td>
        <td><span class="selo-status ${p.ativo === false ? 'cancelado' : 'entregue'}">${p.ativo === false ? 'Inativo' : 'Ativo'}</span></td>
        <td style="white-space:nowrap;">
          ${podeEditar ? `<button class="btn btn-sm btn-secundario" data-editar="${p.codProduto}">Editar</button>` : ''}
          ${podeApagar ? `<button class="btn btn-sm btn-perigo" data-apagar="${p.codProduto}">Apagar</button>` : ''}
          ${(!podeEditar && !podeApagar) ? '<span style="color:var(--cor-texto-suave); font-size:.85rem;">Sem permissão</span>' : ''}
        </td>
      </tr>
    `).join('');

    corpo.querySelectorAll('[data-editar]').forEach(botao => {
      botao.addEventListener('click', () => abrirModalProduto(Number(botao.dataset.editar)));
    });
    corpo.querySelectorAll('[data-apagar]').forEach(botao => {
      botao.addEventListener('click', () => apagarProduto(Number(botao.dataset.apagar)));
    });
  }

  function nomeCategoriaPorId(id){
    const cat = categorias.find(c => c.codCategoria === id);
    return cat?.nome;
  }

  function ligarModais(){
    document.getElementById('botaoNovoProduto').addEventListener('click', () => abrirModalProduto(null));
    document.getElementById('fecharModalProduto').addEventListener('click', () => fecharModal('modalProduto'));
    document.getElementById('fecharModalEstoque').addEventListener('click', () => fecharModal('modalEstoque'));
    [['modalProduto'], ['modalEstoque'], ['modalMembro']].forEach(([id]) => {
      document.getElementById(id).addEventListener('click', (e) => { if (e.target.id === id) fecharModal(id); });
    });

    const botaoNovoMembro = document.getElementById('botaoNovoMembro');
    const fecharModalMembro = document.getElementById('fecharModalMembro');
    if (botaoNovoMembro && Auth.ehDono()){
      botaoNovoMembro.addEventListener('click', () => {
        document.getElementById('formMembro').reset();
        abrirModal('modalMembro');
      });
      fecharModalMembro.addEventListener('click', () => fecharModal('modalMembro'));
      document.getElementById('formMembro').addEventListener('submit', salvarMembroEquipe);
    }
  }

  function abrirModal(id){ document.getElementById(id).classList.add('aberta'); }
  function fecharModal(id){ document.getElementById(id).classList.remove('aberta'); }

  function abrirModalProduto(codProduto){
    const form = document.getElementById('formProduto');
    form.reset();
    document.getElementById('produtoId').value = '';
    document.getElementById('tituloModalProduto').textContent = 'Novo salgado';
    // Estoque inicial só aparece no cadastro; depois o ajuste é feito na aba Estoque
    document.getElementById('camposEstoqueInicial').style.display = codProduto ? 'none' : '';
    document.getElementById('produtoEstoqueInicial').value = 0;
    document.getElementById('produtoEstoqueMinimo').value = 5;

    if (codProduto){
      const produto = produtosCache.find(p => p.codProduto === codProduto);
      if (produto){
        document.getElementById('tituloModalProduto').textContent = 'Editar salgado';
        document.getElementById('produtoId').value = produto.codProduto;
        document.getElementById('produtoNome').value = produto.nome;
        document.getElementById('produtoDescricao').value = produto.descricao || '';
        document.getElementById('produtoPreco').value = produto.preco;
        document.getElementById('produtoCategoria').value = produto.idCategoria || '';
        document.getElementById('produtoImagem').value = produto.imagem_url || '';
        document.getElementById('produtoAtivo').value = String(produto.ativo !== false);
      }
    }
    abrirModal('modalProduto');
  }

  async function salvarProduto(evento){
    evento.preventDefault();
    const id = document.getElementById('produtoId').value;
    const payload = {
      nome: document.getElementById('produtoNome').value.trim(),
      descricao: document.getElementById('produtoDescricao').value.trim(),
      preco: Number(document.getElementById('produtoPreco').value),
      idCategoria: Number(document.getElementById('produtoCategoria').value),
      imagem_url: document.getElementById('produtoImagem').value.trim() || null,
      ativo: document.getElementById('produtoAtivo').value === 'true'
    };

    const botao = document.getElementById('botaoSalvarProduto');
    botao.disabled = true;
    botao.innerHTML = '<span class="spinner"></span> Salvando...';

    try {
      if (id){
        await Api.atualizarProduto(id, payload);
      } else {
        // No cadastro, o produto já nasce com o estoque inicial informado
        payload.quantidade_atual = Number(document.getElementById('produtoEstoqueInicial').value) || 0;
        payload.quantidade_minima = Number(document.getElementById('produtoEstoqueMinimo').value) || 0;
        await Api.criarProduto(payload);
      }
      Toast.sucesso(id ? 'Salgado atualizado!' : 'Salgado cadastrado!');
      fecharModal('modalProduto');
      carregarProdutos();
      if (Auth.pode('pode_movimentar_estoque')) carregarEstoque();
    } catch (erro) {
      Toast.erro(erro.message || 'Não foi possível salvar o produto.');
    } finally {
      botao.disabled = false;
      botao.textContent = 'Salvar salgado';
    }
  }

  async function apagarProduto(codProduto){
    const produto = produtosCache.find(p => p.codProduto === codProduto);
    if (!confirm(`Apagar "${produto?.nome}" do cardápio? Essa ação não pode ser desfeita.`)) return;

    try {
      await Api.apagarProduto(codProduto);
      Toast.sucesso('Produto removido.');
      carregarProdutos();
      if (Auth.pode('pode_movimentar_estoque')) carregarEstoque();
    } catch (erro) {
      // Se o salgado já foi vendido, o backend explica que o certo é deixar inativo
      Toast.erro(erro.message || 'Não foi possível apagar o produto.');
    }
  }

  // ---------------- ESTOQUE ----------------
  async function carregarEstoque(){
    try {
      const resposta = await Api.listarProdutosPainel();
      const lista = Array.isArray(resposta) ? resposta : (resposta.dados || []);
      renderizarTabelaEstoque(lista);
    } catch (erro) {
      document.getElementById('corpoTabelaEstoque').innerHTML =
        `<tr><td colspan="5" class="texto-centro" style="padding:24px;">${erro.message || 'Erro ao carregar estoque.'}</td></tr>`;
    }
  }

  function renderizarTabelaEstoque(produtos){
    const corpo = document.getElementById('corpoTabelaEstoque');
    if (!produtos.length){
      corpo.innerHTML = `<tr><td colspan="5" class="texto-centro" style="padding:24px;">Nenhum produto cadastrado.</td></tr>`;
      return;
    }

    corpo.innerHTML = produtos.map(p => {
      const est = p.estoqueProduto || {};
      const atual = est.quantidade_atual ?? 0;
      const minima = est.quantidade_minima ?? 0;
      const situacao = atual === 0 ? ['cancelado', 'Sem estoque'] : (atual <= minima ? ['pendente_pagamento', 'Estoque baixo'] : ['entregue', 'Regular']);
      return `
        <tr>
          <td>${p.nome}${p.ativo === false ? ' <span style="color:var(--cor-texto-suave); font-size:.8rem;">(inativo)</span>' : ''}</td>
          <td>${atual}</td>
          <td>${minima}</td>
          <td><span class="selo-status ${situacao[0]}">${situacao[1]}</span></td>
          <td><button class="btn btn-sm btn-secundario" data-ajustar="${p.codProduto}" data-estoque-id="${est.codEstoque || ''}" data-atual="${atual}" data-minima="${minima}" data-nome="${p.nome}">Ajustar</button></td>
        </tr>`;
    }).join('');

    corpo.querySelectorAll('[data-ajustar]').forEach(botao => {
      botao.addEventListener('click', () => abrirModalEstoque(botao.dataset));
    });
  }

  function abrirModalEstoque(dataset){
    document.getElementById('estoqueId').value = dataset.estoqueId || '';
    document.getElementById('estoqueIdProduto').value = dataset.ajustar;
    document.getElementById('estoqueProdutoNome').textContent = dataset.nome;
    document.getElementById('estoqueQuantidadeAtual').value = dataset.atual;
    document.getElementById('estoqueQuantidadeMinima').value = dataset.minima;
    abrirModal('modalEstoque');
  }

  async function salvarEstoque(evento){
    evento.preventDefault();
    const estoqueId = document.getElementById('estoqueId').value;
    const idProduto = document.getElementById('estoqueIdProduto').value;
    const payload = {
      idProduto: Number(idProduto),
      quantidade_atual: Number(document.getElementById('estoqueQuantidadeAtual').value),
      quantidade_minima: Number(document.getElementById('estoqueQuantidadeMinima').value)
    };

    if (!Number.isInteger(payload.quantidade_atual) || !Number.isInteger(payload.quantidade_minima)
        || payload.quantidade_atual < 0 || payload.quantidade_minima < 0){
      Toast.erro('As quantidades precisam ser números inteiros iguais ou maiores que zero.');
      return;
    }

    try {
      if (estoqueId) await Api.atualizarEstoque(estoqueId, payload);
      else await Api.registrarMovimentoEstoque(payload);
      Toast.sucesso('Estoque atualizado!');
      fecharModal('modalEstoque');
      carregarEstoque();
      carregarProdutos();
      if (Auth.pode('pode_ver_relatorios')) carregarRelatorios();
    } catch (erro) {
      Toast.erro(erro.message || 'Não foi possível atualizar o estoque.');
    }
  }

  // ---------------- RELATÓRIOS (Chart.js) ----------------
  async function carregarRelatorios(){
    try {
      const [vendas, estoque] = await Promise.all([
        Api.relatorioVendas().catch(() => null),
        Api.relatorioEstoque().catch(() => null)
      ]);
      montarStats(vendas, estoque);
      montarGraficoCategoria(vendas);
      montarGraficoFaturamento(vendas);
    } catch (erro) {
      Toast.erro('Não foi possível carregar os relatórios agora.');
    }
  }

  function montarStats(vendas, estoque){
    document.getElementById('statFaturamento').textContent = vendas?.faturamentoMes != null
      ? `R$ ${Number(vendas.faturamentoMes).toFixed(2).replace('.', ',')}` : '—';
    document.getElementById('statPedidos').textContent = vendas?.totalPedidosMes ?? '—';
    document.getElementById('statEstoqueBaixo').textContent = estoque?.itensEstoqueBaixo ?? '—';
  }

  function montarGraficoCategoria(vendas){
    const ctx = document.getElementById('graficoVendasCategoria');
    const dados = vendas?.vendasPorCategoria || [];
    const rotulos = dados.length ? dados.map(d => d.categoria) : ['Sem dados ainda'];
    const valores = dados.length ? dados.map(d => Number(d.totalVendido)) : [0];

    if (graficoCategoria) graficoCategoria.destroy();
    graficoCategoria = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: rotulos,
        datasets: [{
          label: 'Unidades vendidas',
          data: valores,
          backgroundColor: '#E8368F',
          borderRadius: 8,
          maxBarThickness: 46
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
      }
    });
  }

  function montarGraficoFaturamento(vendas){
    const ctx = document.getElementById('graficoFaturamentoMensal');
    const dados = vendas?.faturamentoPorMes || [];
    const rotulos = dados.length ? dados.map(d => d.mes) : ['Sem dados ainda'];
    const valores = dados.length ? dados.map(d => Number(d.total)) : [0];

    if (graficoFaturamento) graficoFaturamento.destroy();
    graficoFaturamento = new Chart(ctx, {
      type: 'line',
      data: {
        labels: rotulos,
        datasets: [{
          label: 'Faturamento (R$)',
          data: valores,
          borderColor: '#7C2E96',
          backgroundColor: 'rgba(124,46,150,0.15)',
          fill: true,
          tension: 0.35,
          pointBackgroundColor: '#7C2E96'
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true } }
      }
    });
  }

  function debounce(fn, atraso){
    let timer;
    return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), atraso); };
  }

  // ---------------- EQUIPE (somente o dono usa esta parte) ----------------

  const NOMES_PERMISSOES = [
    'pode_comprar', 'pode_cadastrar', 'pode_editar',
    'pode_apagar', 'pode_movimentar_estoque', 'pode_ver_relatorios'
  ];

  async function carregarEquipe(){
    const corpo = document.getElementById('corpoTabelaEquipe');
    try {
      const resposta = await Api.listarUsuarios();
      const usuarios = Array.isArray(resposta) ? resposta : (resposta.dados || []);

      if (!usuarios.length){
        corpo.innerHTML = `<tr><td colspan="8" class="texto-centro" style="padding:24px;">Nenhum usuário encontrado.</td></tr>`;
        return;
      }

      corpo.innerHTML = usuarios.map(linhaEquipeHtml).join('');
      ligarCheckboxesPermissao();

    } catch (erro) {
      corpo.innerHTML = `<tr><td colspan="8" class="texto-centro" style="padding:24px;">Não foi possível carregar a equipe.</td></tr>`;
    }
  }

  function linhaEquipeHtml(usuario){
    const ehVoceMesmo = Auth.getUsuario() && Auth.getUsuario().codUsuario === usuario.codUsuario;

    const checkboxes = NOMES_PERMISSOES.map(permissao => `
      <td>
        <input type="checkbox"
               data-usuario="${usuario.codUsuario}"
               data-permissao="${permissao}"
               ${usuario[permissao] ? 'checked' : ''}
               ${ehVoceMesmo ? 'disabled title="Você não pode alterar suas próprias permissões"' : ''}>
      </td>
    `).join('');

    return `
      <tr>
        <td>${usuario.nome}${ehVoceMesmo ? ' <span style="color:var(--cor-texto-suave); font-size:.8rem;">(você)</span>' : ''}</td>
        <td>${usuario.tipo_usuario}</td>
        ${checkboxes}
      </tr>
    `;
  }

  function ligarCheckboxesPermissao(){
    document.querySelectorAll('#corpoTabelaEquipe input[type="checkbox"]').forEach(caixa => {
      caixa.addEventListener('change', async () => {
        const codUsuario = Number(caixa.dataset.usuario);
        const permissao = caixa.dataset.permissao;

        try {
          await Api.alterarPermissoes(codUsuario, { [permissao]: caixa.checked });
          Toast.sucesso('Permissão atualizada!');
        } catch (erro) {
          caixa.checked = !caixa.checked; // desfaz a marcação se der erro
          Toast.erro(erro.message || 'Não foi possível atualizar a permissão.');
        }
      });
    });
  }

  async function salvarMembroEquipe(evento){
    evento.preventDefault();

    const cpf = document.getElementById('membroCpf').value;
    if (!ValidadorCpf.ehValido(cpf)){
      Toast.erro('CPF inválido. Confira os números digitados.');
      return;
    }

    const payload = {
      nome: document.getElementById('membroNome').value.trim(),
      email: document.getElementById('membroEmail').value.trim(),
      senha: document.getElementById('membroSenha').value,
      telefone: document.getElementById('membroTelefone').value.trim(),
      cpf,
      tipo_usuario: document.getElementById('membroCargo').value
    };

    const botao = evento.target.querySelector('button[type="submit"]');
    botao.disabled = true;
    botao.textContent = 'Cadastrando...';

    try {
      await Api.cadastrarMembroEquipe(payload);
      Toast.sucesso('Membro da equipe cadastrado!');
      fecharModal('modalMembro');
      carregarEquipe();
    } catch (erro) {
      Toast.erro(erro.message || 'Não foi possível cadastrar o membro.');
    } finally {
      botao.disabled = false;
      botao.textContent = 'Cadastrar membro';
    }
  }
})();
