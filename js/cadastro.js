/* =========================================================
   CADASTRO DE CLIENTE
   - Valida CPF matematicamente antes do envio.
   - Autocompleta endereço via ViaCEP a partir do CEP digitado.
   - POST /usuarios (rota pública)
   ========================================================= */
(function () {
  document.addEventListener('DOMContentLoaded', () => {
    if (Auth.estaLogado()){
      window.location.href = Caminho.pagina('inicio.html');
      return;
    }

    mascararTelefone(document.getElementById('telefone'));
    mascararCpf(document.getElementById('cpf'));
    mascararCep(document.getElementById('cep'));

    document.getElementById('cpf').addEventListener('blur', validarCampoCpf);
    document.getElementById('cep').addEventListener('blur', buscarEnderecoPorCep);
    document.getElementById('confirmarSenha').addEventListener('blur', validarConfirmacaoSenha);

    document.getElementById('formCadastro').addEventListener('submit', tratarEnvio);
  });

  function mascararTelefone(input){
    input.addEventListener('input', () => {
      let v = input.value.replace(/\D/g, '').slice(0, 11);
      if (v.length > 6) v = v.replace(/(\d{2})(\d{5})(\d{0,4})/, '($1) $2-$3');
      else if (v.length > 2) v = v.replace(/(\d{2})(\d{0,5})/, '($1) $2');
      input.value = v.trim();
    });
  }

  function mascararCpf(input){
    input.addEventListener('input', () => {
      input.value = ValidadorCpf.formatar(input.value);
      limparErro('cpf', 'erroCpf');
    });
  }

  function mascararCep(input){
    input.addEventListener('input', () => {
      let v = input.value.replace(/\D/g, '').slice(0, 8);
      if (v.length > 5) v = v.replace(/(\d{5})(\d{0,3})/, '$1-$2');
      input.value = v;
    });
  }

  function validarCampoCpf(){
    const input = document.getElementById('cpf');
    if (!input.value) return;
    if (!ValidadorCpf.ehValido(input.value)){
      marcarInvalido('cpf', 'erroCpf');
    } else {
      marcarValido('cpf', 'erroCpf');
    }
  }

  function validarConfirmacaoSenha(){
    const senha = document.getElementById('senha').value;
    const confirmar = document.getElementById('confirmarSenha').value;
    if (confirmar && senha !== confirmar){
      marcarInvalido('confirmarSenha', 'erroConfirmarSenha');
    } else {
      marcarValido('confirmarSenha', 'erroConfirmarSenha');
    }
  }

  async function buscarEnderecoPorCep(){
    const inputCep = document.getElementById('cep');
    const cepLimpo = inputCep.value.replace(/\D/g, '');
    if (cepLimpo.length !== 8){
      if (inputCep.value) marcarInvalido('cep', 'erroCep');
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

  async function tratarEnvio(evento){
    evento.preventDefault();
    let valido = true;

    const campos = {
      nome: document.getElementById('nome').value.trim(),
      email: document.getElementById('email').value.trim(),
      telefone: document.getElementById('telefone').value.trim(),
      cpf: document.getElementById('cpf').value.trim(),
      senha: document.getElementById('senha').value,
      confirmarSenha: document.getElementById('confirmarSenha').value,
      cep: document.getElementById('cep').value.trim(),
      logradouro: document.getElementById('logradouro').value.trim(),
      numero: document.getElementById('numero').value.trim(),
      complemento: document.getElementById('complemento').value.trim(),
      bairro: document.getElementById('bairro').value.trim(),
      cidade: document.getElementById('cidade').value.trim(),
      uf: document.getElementById('uf').value.trim()
    };

    if (campos.nome.split(' ').length < 2){ marcarInvalido('nome', 'erroNome'); valido = false; } else marcarValido('nome', 'erroNome');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(campos.email)){ marcarInvalido('email', 'erroEmail'); valido = false; } else marcarValido('email', 'erroEmail');
    if (campos.telefone.replace(/\D/g, '').length < 10){ marcarInvalido('telefone', 'erroTelefone'); valido = false; } else marcarValido('telefone', 'erroTelefone');
    if (!ValidadorCpf.ehValido(campos.cpf)){ marcarInvalido('cpf', 'erroCpf'); valido = false; } else marcarValido('cpf', 'erroCpf');
    if (campos.senha.length < 6){ marcarInvalido('senha', 'erroSenha'); valido = false; } else marcarValido('senha', 'erroSenha');
    if (campos.senha !== campos.confirmarSenha){ marcarInvalido('confirmarSenha', 'erroConfirmarSenha'); valido = false; } else marcarValido('confirmarSenha', 'erroConfirmarSenha');
    if (campos.cep.replace(/\D/g, '').length !== 8 || !campos.logradouro){ marcarInvalido('cep', 'erroCep'); valido = false; } else marcarValido('cep', 'erroCep');
    if (!campos.numero){ marcarInvalido('numero', 'erroNumero'); valido = false; } else marcarValido('numero', 'erroNumero');

    if (!valido){
      Toast.erro('Revise os campos destacados antes de continuar.');
      return;
    }

    const botao = document.getElementById('botaoCadastrar');
    botao.disabled = true;
    botao.innerHTML = '<span class="spinner"></span> Criando conta...';

    const payload = {
      nome: campos.nome,
      email: campos.email,
      senha: campos.senha,
      telefone: campos.telefone,
      cpf: campos.cpf,
      endereco: {
        cep: campos.cep,
        logradouro: campos.logradouro,
        numero: campos.numero,
        complemento: campos.complemento,
        bairro: campos.bairro,
        localidade: campos.cidade,
        uf: campos.uf
      }
    };

    const mensagemErro = document.getElementById('mensagemErro');
    mensagemErro.classList.remove('mostrar');

    try {
      await Api.cadastrarUsuario(payload);
      Toast.sucesso('Conta criada com sucesso! Faça login para continuar.');
      setTimeout(() => window.location.href = Caminho.raiz('index.html'), 900);
    } catch (erro) {
      mensagemErro.textContent = erro.status === 409
        ? 'Já existe uma conta com esse e-mail ou CPF.'
        : (erro.message || 'Não foi possível concluir o cadastro.');
      mensagemErro.classList.add('mostrar');
      botao.disabled = false;
      botao.textContent = 'Criar minha conta';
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
  function limparErro(idCampo, idErro){
    document.getElementById(idCampo).classList.remove('invalido');
    document.getElementById(idErro).classList.remove('mostrar');
  }
})();
