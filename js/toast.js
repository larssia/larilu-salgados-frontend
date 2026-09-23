/* =========================================================
   TOASTS — notificações rápidas no canto da tela
   ========================================================= */
const Toast = {
  _garantirContainer(){
    let pilha = document.querySelector('.pilha-toasts');
    if (!pilha){
      pilha = document.createElement('div');
      pilha.className = 'pilha-toasts';
      document.body.appendChild(pilha);
    }
    return pilha;
  },

  mostrar(mensagem, tipo = 'info', duracao = 3400){
    const pilha = this._garantirContainer();
    const toast = document.createElement('div');
    toast.className = `toast ${tipo}`;
    toast.textContent = mensagem;
    pilha.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity .25s ease';
      setTimeout(() => toast.remove(), 250);
    }, duracao);
  },

  sucesso(msg){ this.mostrar(msg, 'sucesso'); },
  erro(msg){ this.mostrar(msg, 'erro'); },
  info(msg){ this.mostrar(msg, 'info'); }
};
