/* =========================================================
   PERFIL DO USUÁRIO (rota privada)
   GET  /usuarios/perfil
   PUT  /usuarios/:id   (atualização completa)
   PATCH /usuarios/:id  (atualização parcial — ex: telefone)
   ========================================================= */
(function () {
  let usuarioAtual = null;

  document.addEventListener('DOMContentLoaded', () => {
    if (!Auth.protegerPagina()) return;
    carregarPerfil();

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

      document.getElementById('carregandoPerfil').classList.add('oculto');
      document.getElementById('formPerfil').classList.remove('oculto');
    } catch (erro) {
      Toast.erro(erro.message || 'Não foi possível carregar seus dados.');
    }
  }

  async function salvarCompleto(evento){
    evento.preventDefault();
    const botao = document.getElementById('botaoSalvarCompleto');
    const payload = {
      nome: document.getElementById('nome').value.trim(),
      email: document.getElementById('email').value.trim(),
      telefone: document.getElementById('telefone').value.trim()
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

      const usuarioLocal = Auth.getUsuario() || {};
      Auth.salvarSessao(Auth.getToken(), { ...usuarioLocal, ...payload });

      mostrarMensagem('mensagemSucesso', mensagemSucesso);
      Toast.sucesso(mensagemSucesso);
    } catch (erro) {
      mostrarMensagem('mensagemErro', erro.message || 'Não foi possível salvar as alterações.');
    } finally {
      botao.disabled = false;
      botao.textContent = textoOriginal;
    }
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
