/* =========================================================
   PERFIL DO USUÁRIO (rota privada)
   GET  /usuarios/perfil
   PUT  /usuarios/:id   (atualização completa — dados + endereço)
   PATCH /usuarios/:id  (atualização parcial — ex: telefone)

   O endereço é o usado na entrega dos pedidos. O checkout
   (POST /pedidos) exige que ele esteja preenchido.
   ========================================================= */
(function () {
  let usuarioAtual = null;

  document.addEventListener('DOMContentLoaded', () => {
    if (!Auth.protegerPagina()) return;
    carregarPerfil();

    mascararCep(document.getElementById('cep'));
    document.getElementById('cep').addEventListener('blur', buscarEnderecoPorCep);

    document.getElementById('formPerfil').addEventListener('submit', salvarCompleto);
    document.getElementById('botaoSalvarTelefone').addEventListener('click', salvarTelefone);
  });

  async function carregarPerfil(){
    try {
      const dados = await Api.consultarPerfil();
      usuarioAtual = dados.usuario || dados;

      document.getElementById('nome').value = usuarioAtual.nome || '';
      document.getElementById('email').value = usuarioAtual.email || '';
      document.getElementById('telefone').value = usuarioAtual.telefone || '';
      document.getElementById('cpf').value = usuarioAtual.cpf || '';

      // Endereço de entrega
      ['cep', 'logradouro', 'numero', 'complemento', 'bairro', 'cidade', 'uf'].forEach(campo => {
        document.getElementById(campo).value = usuarioAtual[campo] || '';
      });

      document.getElementById('carregandoPerfil').classList.add('oculto');
      document.getElementById('formPerfil').classList.remove('oculto');

      // Veio do carrinho porque faltava o endereço: avisa e leva até ele
      const parametros = new URLSearchParams(window.location.search);
      if (parametros.get('endereco') === '1' || !usuarioAtual.logradouro){
        if (parametros.get('endereco') === '1'){
          mostrarMensagem('mensagemErro', 'Cadastre o seu endereço de entrega para conseguir finalizar pedidos.');
        }
        document.getElementById('tituloEndereco').scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } catch (erro) {
      Toast.erro(erro.message || 'Não foi possível carregar seus dados.');
    }
  }

  function mascararCep(input){
    input.addEventListener('input', () => {
      let v = input.value.replace(/\D/g, '').slice(0, 8);
      if (v.length > 5) v = v.replace(/(\d{5})(\d{0,3})/, '$1-$2');
      input.value = v;
    });
  }

  async function buscarEnderecoPorCep(){
    const inputCep = document.getElementById('cep');
    const cepLimpo = inputCep.value.replace(/\D/g, '');
    if (!cepLimpo) return;
    if (cepLimpo.length !== 8){
      marcarInvalido('cep', 'erroCep');
      return;
    }

    const camposEndereco = ['logradouro', 'bairro', 'cidade', 'uf'].map(id => document.getElementById(id));
    camposEndereco.forEach(c => c.value = 'Buscando...');

    try {
      const dados = await Api.consultarCep(cepLimpo);
      document.getElementById('logradouro').value = dados.logradouro || '';
      document.getElementById('bairro').value = dados.bairro || '';
      document.getElementById('cidade').value = dados.localidade || '';
      document.getElementById('uf').value = dados.uf || '';
      marcarValido('cep', 'erroCep');
      document.getElementById('numero').focus();
    } catch (erro) {
      camposEndereco.forEach(c => c.value = '');
      marcarInvalido('cep', 'erroCep');
      Toast.erro('CEP não encontrado. Confira o número digitado.');
    }
  }

  async function salvarCompleto(evento){
    evento.preventDefault();
    const botao = document.getElementById('botaoSalvarCompleto');

    const endereco = {
      cep: document.getElementById('cep').value.trim(),
      logradouro: document.getElementById('logradouro').value.trim(),
      numero: document.getElementById('numero').value.trim(),
      complemento: document.getElementById('complemento').value.trim(),
      bairro: document.getElementById('bairro').value.trim(),
      cidade: document.getElementById('cidade').value.trim(),
      uf: document.getElementById('uf').value.trim()
    };

    // Se começou a preencher o endereço, ele precisa ficar completo
    const preencheuEndereco = endereco.cep || endereco.numero;
    if (preencheuEndereco){
      let valido = true;
      if (endereco.cep.replace(/\D/g, '').length !== 8 || !endereco.logradouro){ marcarInvalido('cep', 'erroCep'); valido = false; } else marcarValido('cep', 'erroCep');
      if (!endereco.numero){ marcarInvalido('numero', 'erroNumero'); valido = false; } else marcarValido('numero', 'erroNumero');
      if (!valido){
        Toast.erro('Complete o endereço de entrega antes de salvar.');
        return;
      }
    }

    const payload = {
      nome: document.getElementById('nome').value.trim(),
      email: document.getElementById('email').value.trim(),
      telefone: document.getElementById('telefone').value.trim(),
      ...(preencheuEndereco ? endereco : {})
    };
    await enviarAtualizacao(botao, 'PUT', payload, 'Dados atualizados com sucesso!');
  }

  async function salvarTelefone(){
    const botao = document.getElementById('botaoSalvarTelefone');
    const payload = { telefone: document.getElementById('telefone').value.trim() };
    await enviarAtualizacao(botao, 'PATCH', payload, 'Telefone atualizado com sucesso!');
  }

  async function enviarAtualizacao(botao, metodo, payload, mensagemSucesso){
    const textoOriginal = botao.textContent;
    botao.disabled = true;
    botao.innerHTML = '<span class="spinner"></span> Salvando...';
    esconderMensagens();

    try {
      const id = usuarioAtual.codUsuario || usuarioAtual.id;
      if (metodo === 'PUT') await Api.atualizarUsuario(id, payload);
      else await Api.atualizarUsuarioParcial(id, payload);

      // Atualiza só nome/e-mail/telefone na sessão (o resto não fica guardado no navegador)
      const usuarioLocal = Auth.getUsuario() || {};
      const { nome, email, telefone } = { ...usuarioLocal, ...payload };
      Auth.salvarSessao(Auth.getToken(), { ...usuarioLocal, nome, email, telefone });
      usuarioAtual = { ...usuarioAtual, ...payload };

      mostrarMensagem('mensagemSucesso', mensagemSucesso);
      Toast.sucesso(mensagemSucesso);
    } catch (erro) {
      mostrarMensagem('mensagemErro', erro.message || 'Não foi possível salvar as alterações.');
    } finally {
      botao.disabled = false;
      botao.textContent = textoOriginal;
    }
  }

  function marcarInvalido(idCampo, idErro){
    document.getElementById(idCampo).classList.add('invalido');
    document.getElementById(idErro).classList.add('mostrar');
  }
  function marcarValido(idCampo, idErro){
    document.getElementById(idCampo).classList.remove('invalido');
    document.getElementById(idErro).classList.remove('mostrar');
  }

  function mostrarMensagem(id, texto){
    const el = document.getElementById(id);
    el.textContent = texto;
    el.classList.add('mostrar');
  }
  function esconderMensagens(){
    document.getElementById('mensagemErro').classList.remove('mostrar');
    document.getElementById('mensagemSucesso').classList.remove('mostrar');
  }
})();
