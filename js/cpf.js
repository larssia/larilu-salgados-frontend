/* =========================================================
   VALIDAÇÃO MATEMÁTICA DE CPF (módulo 11)
   ========================================================= */
const ValidadorCpf = {
  formatar(valor){
    const digitos = valor.replace(/\D/g, '').slice(0, 11);
    return digitos
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  },

  ehValido(cpfBruto){
    const cpf = String(cpfBruto).replace(/\D/g, '');

    if (cpf.length !== 11) return false;
    // Rejeita sequências repetidas (ex: 111.111.111-11), que passam
    // matematicamente mas não são CPFs reais.
    if (/^(\d)\1{10}$/.test(cpf)) return false;

    const calcularDigito = (base, pesoInicial) => {
      let soma = 0;
      for (let i = 0; i < base.length; i++){
        soma += parseInt(base[i], 10) * (pesoInicial - i);
      }
      const resto = (soma * 10) % 11;
      return resto === 10 ? 0 : resto;
    };

    const primeiroDigito = calcularDigito(cpf.slice(0, 9), 10);
    if (primeiroDigito !== parseInt(cpf[9], 10)) return false;

    const segundoDigito = calcularDigito(cpf.slice(0, 10), 11);
    if (segundoDigito !== parseInt(cpf[10], 10)) return false;

    return true;
  }
};
