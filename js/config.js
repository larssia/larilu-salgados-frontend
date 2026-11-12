/* =========================================================
   CONFIGURAÇÃO GLOBAL — Larilu Salgados
   Troque API_BASE_URL pela URL do backend publicado no Railway.
   Ex: 'https://larilu-salgados-api.up.railway.app'
   ========================================================= */
const APP_CONFIG = {
API_BASE_URL: 'https://larilu-salgados-backend-production-9924b7ee.up.railway.app/',

  // Regra de desconto do carrinho (não veio especificada no documento
  // original — assumimos: 10% de desconto acima de R$ 60,00 em produtos,
  // e frete grátis acima de R$ 100,00. Ajuste aqui se as regras reais
  // do P.O. forem diferentes).
  DESCONTO: {
    VALOR_MINIMO: 60,
    PERCENTUAL: 0.10
  },
  FRETE: {
    VALOR_PADRAO: 12.90,
    GRATIS_ACIMA_DE: 100
  },

  CHAVES_STORAGE: {
    TOKEN: 'larilu_token',
    USUARIO: 'larilu_usuario',
    CARRINHO: 'larilu_carrinho'
  }
};


/* =========================================================
   CAMINHOS DAS PÁGINAS

   O index.html fica na raiz do site e as outras telas ficam
   dentro da pasta html/. Como os arquivos JS são usados pelas
   duas, este objeto monta o caminho certo (./ ou ../) na hora.

   Exemplos, estando na raiz:        Estando dentro de html/:
     Caminho.raiz('index.html')        Caminho.raiz('index.html')
       -> ./index.html                   -> ../index.html
     Caminho.pagina('inicio.html')     Caminho.pagina('inicio.html')
       -> ./html/inicio.html             -> ../html/inicio.html
   ========================================================= */
const Caminho = {

  // Devolve './' se a página está na raiz e '../' se está dentro de html/
  base(){
    return window.location.pathname.includes('/html/') ? '../' : './';
  },

  // Caminho de um arquivo que fica na RAIZ (hoje só o index.html)
  raiz(arquivo){
    return this.base() + arquivo;
  },

  // Caminho de uma tela que fica dentro da pasta html/
  pagina(arquivo){
    return this.base() + 'html/' + arquivo;
  }
};
