/* =========================================================
   LOGIN — POST /login, guarda token JWT e redireciona
   ========================================================= */
(function () {
  document.addEventListener('DOMContentLoaded', () => {
    if (Auth.estaLogado()){
      window.location.href = Caminho.pagina('inicio.html');
      return;
    }

    const parametros = new URLSearchParams(window.location.search);
    if (parametros.get('expirado') === '1'){
      const aviso = document.getElementById('mensagemAvisoExpirado');
      aviso.classList.remove('sucesso');
      aviso.classList.add('erro', 'mostrar');
      aviso.style.display = 'block';
      aviso.textContent = 'Sua sessão expirou. Faça login novamente para continuar.';
    }

    document.getElementById('formLogin').addEventListener('submit', tratarEnvio);
  });

  async function tratarEnvio(evento){
    evento.preventDefault();
    const email = document.getElementById('email').value.trim();
    const senha = document.getElementById('senha').value;
    const mensagemErro = document.getElementById('mensagemErro');
    mensagemErro.classList.remove('mostrar');

    let valido = true;
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
      marcarInvalido('email', 'erroEmail'); valido = false;
    } else {
      marcarValido('email', 'erroEmail');
    }
    if (!senha){
      marcarInvalido('senha', 'erroSenha'); valido = false;
    } else {
      marcarValido('senha', 'erroSenha');
    }
    if (!valido) return;

    const botao = document.getElementById('botaoEntrar');
    botao.disabled = true;
    botao.innerHTML = '<span class="spinner"></span> Entrando...';

    try {
      const resposta = await Api.login(email, senha);
      const token = resposta.token || resposta.accessToken;
      const usuario = resposta.usuario || resposta.user || {};
      Auth.salvarSessao(token, usuario);

      const parametros = new URLSearchParams(window.location.search);
      const redirect = parametros.get('redirect');
      window.location.href = redirect && redirect.startsWith('/') ? redirect : Caminho.pagina('inicio.html');
    } catch (erro) {
      // O backend responde 401 tanto para e-mail inexistente quanto para senha errada
      mensagemErro.textContent = erro.status === 401
        ? 'E-mail ou senha incorretos.'
        : (erro.message || 'Não foi possível entrar agora.');
      mensagemErro.classList.add('mostrar');
      botao.disabled = false;
      botao.textContent = 'Entrar';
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
})();
