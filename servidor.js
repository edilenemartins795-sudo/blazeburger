/**
 * ============================================================================
 *  BLAZE BURGER — SERVIDOR DE PEDIDOS
 * ============================================================================
 *  Liga a página do CLIENTE ao PAINEL DA LOJA.
 *
 *  RODAR LOCAL:   node servidor.js
 *    Cliente → http://localhost:3000
 *    Loja    → http://localhost:3000/painel
 *
 *  PUBLICAR: Render.com (Web Service) · Start: node servidor.js
 * ============================================================================
 */

const http = require('http');
const fs   = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORTA = process.env.PORT || 3000;
const RAIZ  = __dirname;

/* =========================================================================
 *  CONFIGURAÇÃO  ←←← AQUI FICAM OS DADOS DO SEU NEGÓCIO
 * ========================================================================= */
const CONFIG = {
  nome: "Blaze Burger",
  slogan: "Na brasa, do jeito certo",
  whatsapp: "5599991292858",             // +55 (99) 99129-2858
  whatsappVisivel: "(99) 99129-2858",
  instagram: "blazeburrguer",
  instagramUrl: "https://instagram.com/blazeburrguer",
  endereco: "Atendemos em toda a cidade",
  horarios: "Seg, Qua, Qui, Sex, Sáb e Dom — 19h às 23h30",   // texto mostrado no site
  // --- HORÁRIO DE FUNCIONAMENTO ---
  // Um registro por dia. "abre"/"fecha" em horas decimais (19.5 = 19h30).
  // aberto:false = fechado o dia todo. O site consulta isto e abre/fecha sozinho.
  funcionamento: {
    seg: { aberto: true,  abre: 19, fecha: 23.5 },
    ter: { aberto: false, abre: 19, fecha: 23.5 },
    qua: { aberto: true,  abre: 19, fecha: 23.5 },
    qui: { aberto: true,  abre: 19, fecha: 23.5 },
    sex: { aberto: true,  abre: 19, fecha: 23.5 },
    sab: { aberto: true,  abre: 19, fecha: 23.5 },
    dom: { aberto: true,  abre: 19, fecha: 23.5 }
  },

  taxaEntrega: 0,                        // taxa grátis
  pedidoMinimo: 0,

  // --- PRAZOS (em minutos) ---
  // A contagem começa quando você ACEITA o pedido, não quando ele chega.
  prazoEntrega: 60,
  prazoRetirada: 40,
  aceiteAutomatico: false,               // pode ligar/desligar pelo painel

  senhaPainel: process.env.SENHA_PAINEL || "Edilene.85@",

  /* --- CARDÁPIO -------------------------------------------------------------------
     cat     = categoria que agrupa o item no cardapio
     grupos  = complementos que aparecem DENTRO do item:
               obrigatorio:true → o cliente PRECISA escolher
               min / max        → quantas opcoes pode marcar
               preco > 0        → cobra a diferenca (usado na troca de bebida dos combos)
     ----------------------------------------------------------------------------- */
  cardapio: [
  {cat:"Burgers", nome:"Clássico", desc:"Um clássico irresistível com pão macio, hambúrguer suculento, queijo derretido, alface crocante, tomate fresquinho e nosso molho especial da casa.", preco:16.99, precoAntigo:18.99, tag:"Oferta", grupos:[{id:"molhos",nome:"Escolha seu molho",obrigatorio:true,min:1,max:1,opcoes:[{nome:"Maionese verde",preco:0},{nome:"Maionese de alho",preco:0},{nome:"Maionese apimentada",preco:0}]},{id:"turbine",nome:"Turbine seu lanche",obrigatorio:false,min:0,max:5,opcoes:[{nome:"Abacaxi na chapa",preco:3.99},{nome:"Queijo cheddar",preco:3.99},{nome:"Bacon crocante",preco:4.99},{nome:"Cebola caramelizada",preco:4.99},{nome:"Hambúrguer extra",preco:7.99}]},{id:"bebidas",nome:"Quer uma bebida?",obrigatorio:false,min:0,max:9,opcoes:[{nome:"Coca-Cola 1L",preco:13.99},{nome:"Guaraná Antarctica Lata 350ml",preco:6.99},{nome:"Coca-Cola Lata 350ml",preco:7.99},{nome:"Jesus Guaraná Lata 350ml",preco:7.99},{nome:"Guaraná Antarctica 1L",preco:11.99},{nome:"Guaraná Jesus PET 1L",preco:12.99},{nome:"Coca-Cola Original 2L",preco:15.99},{nome:"Guaraná Jesus 2L",preco:15.99},{nome:"Guaraná 2L",preco:13.99}]},{id:"sucos",nome:"Quer um suco?",obrigatorio:false,min:0,max:4,opcoes:[{nome:"Suco de Acerola 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Caju 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Goiaba 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Maracujá 500ml",preco:10.99,precoAntigo:12.99}]}]},
  {cat:"Burgers", nome:"Caramelizado", desc:"Ideal para quem ama um sabor marcante! Pão selado na manteiga, hambúrguer artesanal com queijo, cebola caramelizada no ponto certo, alface fresquinho, tomate e um toque de molho da casa. Uma delícia sofisticada.", preco:19.99, precoAntigo:21.99, tag:"Oferta", grupos:[{id:"molhos",nome:"Escolha seu molho",obrigatorio:true,min:1,max:1,opcoes:[{nome:"Maionese verde",preco:0},{nome:"Maionese de alho",preco:0},{nome:"Maionese apimentada",preco:0}]},{id:"turbine",nome:"Turbine seu lanche",obrigatorio:false,min:0,max:5,opcoes:[{nome:"Abacaxi na chapa",preco:3.99},{nome:"Queijo cheddar",preco:3.99},{nome:"Bacon crocante",preco:4.99},{nome:"Cebola caramelizada",preco:4.99},{nome:"Hambúrguer extra",preco:7.99}]},{id:"bebidas",nome:"Quer uma bebida?",obrigatorio:false,min:0,max:9,opcoes:[{nome:"Coca-Cola 1L",preco:13.99},{nome:"Guaraná Antarctica Lata 350ml",preco:6.99},{nome:"Coca-Cola Lata 350ml",preco:7.99},{nome:"Jesus Guaraná Lata 350ml",preco:7.99},{nome:"Guaraná Antarctica 1L",preco:11.99},{nome:"Guaraná Jesus PET 1L",preco:12.99},{nome:"Coca-Cola Original 2L",preco:15.99},{nome:"Guaraná Jesus 2L",preco:15.99},{nome:"Guaraná 2L",preco:13.99}]},{id:"sucos",nome:"Quer um suco?",obrigatorio:false,min:0,max:4,opcoes:[{nome:"Suco de Acerola 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Caju 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Goiaba 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Maracujá 500ml",preco:10.99,precoAntigo:12.99}]}]},
  {cat:"Burgers", nome:"Havaiano", desc:"Uma explosão de sabores tropicais! Pão fofinho, hambúrguer artesanal com queijo, fatia de abacaxi grelhado e molho especial da casa.", preco:19.99, precoAntigo:21.99, tag:"Oferta", grupos:[{id:"molhos",nome:"Escolha seu molho",obrigatorio:true,min:1,max:1,opcoes:[{nome:"Maionese verde",preco:0},{nome:"Maionese de alho",preco:0},{nome:"Maionese apimentada",preco:0}]},{id:"turbine",nome:"Turbine seu lanche",obrigatorio:false,min:0,max:5,opcoes:[{nome:"Abacaxi na chapa",preco:3.99},{nome:"Queijo cheddar",preco:3.99},{nome:"Bacon crocante",preco:4.99},{nome:"Cebola caramelizada",preco:4.99},{nome:"Hambúrguer extra",preco:7.99}]},{id:"bebidas",nome:"Quer uma bebida?",obrigatorio:false,min:0,max:9,opcoes:[{nome:"Coca-Cola 1L",preco:13.99},{nome:"Guaraná Antarctica Lata 350ml",preco:6.99},{nome:"Coca-Cola Lata 350ml",preco:7.99},{nome:"Jesus Guaraná Lata 350ml",preco:7.99},{nome:"Guaraná Antarctica 1L",preco:11.99},{nome:"Guaraná Jesus PET 1L",preco:12.99},{nome:"Coca-Cola Original 2L",preco:15.99},{nome:"Guaraná Jesus 2L",preco:15.99},{nome:"Guaraná 2L",preco:13.99}]},{id:"sucos",nome:"Quer um suco?",obrigatorio:false,min:0,max:4,opcoes:[{nome:"Suco de Acerola 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Caju 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Goiaba 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Maracujá 500ml",preco:10.99,precoAntigo:12.99}]}]},
  {cat:"Burgers", nome:"Bacon com cheddar", desc:"A combinação que conquista todo mundo! Pão fofinho, hambúrguer artesanal com fatias generosas de bacon crocante, queijo cheddar cremoso e um toque de maionese especial da casa.", preco:19.99, precoAntigo:21.99, tag:"Oferta", grupos:[{id:"molhos",nome:"Escolha seu molho",obrigatorio:true,min:1,max:1,opcoes:[{nome:"Maionese verde",preco:0},{nome:"Maionese de alho",preco:0},{nome:"Maionese apimentada",preco:0}]},{id:"turbine",nome:"Turbine seu lanche",obrigatorio:false,min:0,max:5,opcoes:[{nome:"Abacaxi na chapa",preco:3.99},{nome:"Queijo cheddar",preco:3.99},{nome:"Bacon crocante",preco:4.99},{nome:"Cebola caramelizada",preco:4.99},{nome:"Hambúrguer extra",preco:7.99}]},{id:"bebidas",nome:"Quer uma bebida?",obrigatorio:false,min:0,max:9,opcoes:[{nome:"Coca-Cola 1L",preco:13.99},{nome:"Guaraná Antarctica Lata 350ml",preco:6.99},{nome:"Coca-Cola Lata 350ml",preco:7.99},{nome:"Jesus Guaraná Lata 350ml",preco:7.99},{nome:"Guaraná Antarctica 1L",preco:11.99},{nome:"Guaraná Jesus PET 1L",preco:12.99},{nome:"Coca-Cola Original 2L",preco:15.99},{nome:"Guaraná Jesus 2L",preco:15.99},{nome:"Guaraná 2L",preco:13.99}]},{id:"sucos",nome:"Quer um suco?",obrigatorio:false,min:0,max:4,opcoes:[{nome:"Suco de Acerola 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Caju 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Goiaba 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Maracujá 500ml",preco:10.99,precoAntigo:12.99}]}]},
  {cat:"Burgers", nome:"Smash duplo", desc:"Duas carnes smash, cheddar derretido, cebola roxa fininha e nosso molho especial, tudo no pão brioche selado na manteiga e bacon crocante. Suculento e cheio de sabor.", preco:24.99, precoAntigo:26.99, tag:"Oferta", grupos:[{id:"molhos",nome:"Escolha seu molho",obrigatorio:true,min:1,max:1,opcoes:[{nome:"Maionese verde",preco:0},{nome:"Maionese de alho",preco:0},{nome:"Maionese apimentada",preco:0}]},{id:"turbine",nome:"Turbine seu lanche",obrigatorio:false,min:0,max:5,opcoes:[{nome:"Abacaxi na chapa",preco:3.99},{nome:"Queijo cheddar",preco:3.99},{nome:"Bacon crocante",preco:4.99},{nome:"Cebola caramelizada",preco:4.99},{nome:"Hambúrguer extra",preco:7.99}]},{id:"bebidas",nome:"Quer uma bebida?",obrigatorio:false,min:0,max:9,opcoes:[{nome:"Coca-Cola 1L",preco:13.99},{nome:"Guaraná Antarctica Lata 350ml",preco:6.99},{nome:"Coca-Cola Lata 350ml",preco:7.99},{nome:"Jesus Guaraná Lata 350ml",preco:7.99},{nome:"Guaraná Antarctica 1L",preco:11.99},{nome:"Guaraná Jesus PET 1L",preco:12.99},{nome:"Coca-Cola Original 2L",preco:15.99},{nome:"Guaraná Jesus 2L",preco:15.99},{nome:"Guaraná 2L",preco:13.99}]},{id:"sucos",nome:"Quer um suco?",obrigatorio:false,min:0,max:4,opcoes:[{nome:"Suco de Acerola 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Caju 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Goiaba 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Maracujá 500ml",preco:10.99,precoAntigo:12.99}]}]},
  {cat:"Supremos", nome:"Supremo Abacaxi com Bacon", desc:"Uma explosão de sabores tropicais! Pão fofinho, hambúrguer artesanal com queijo, abacaxi e bacon em cubos refogados e molho especial da casa.", preco:26.99, precoAntigo:28.99, tag:"Oferta", grupos:[{id:"molhos",nome:"Escolha seu molho",obrigatorio:true,min:1,max:1,opcoes:[{nome:"Maionese verde",preco:0},{nome:"Maionese de alho",preco:0},{nome:"Maionese apimentada",preco:0}]},{id:"turbine",nome:"Turbine seu lanche",obrigatorio:false,min:0,max:5,opcoes:[{nome:"Abacaxi na chapa",preco:3.99},{nome:"Queijo cheddar",preco:3.99},{nome:"Bacon crocante",preco:4.99},{nome:"Cebola caramelizada",preco:4.99},{nome:"Hambúrguer extra",preco:7.99}]},{id:"bebidas",nome:"Quer uma bebida?",obrigatorio:false,min:0,max:9,opcoes:[{nome:"Coca-Cola 1L",preco:13.99},{nome:"Guaraná Antarctica Lata 350ml",preco:6.99},{nome:"Coca-Cola Lata 350ml",preco:7.99},{nome:"Jesus Guaraná Lata 350ml",preco:7.99},{nome:"Guaraná Antarctica 1L",preco:11.99},{nome:"Guaraná Jesus PET 1L",preco:12.99},{nome:"Coca-Cola Original 2L",preco:15.99},{nome:"Guaraná Jesus 2L",preco:15.99},{nome:"Guaraná 2L",preco:13.99}]},{id:"sucos",nome:"Quer um suco?",obrigatorio:false,min:0,max:4,opcoes:[{nome:"Suco de Acerola 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Caju 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Goiaba 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Maracujá 500ml",preco:10.99,precoAntigo:12.99}]}]},
  {cat:"Supremos", nome:"Supremo Caramelizado", desc:"Um clássico irresistível! Pão macio selado na manteiga, dois hambúrgueres artesanais suculentos, queijo derretido e cebola caramelizada no ponto certo.", preco:24.99, precoAntigo:26.99, tag:"Oferta", grupos:[{id:"molhos",nome:"Escolha seu molho",obrigatorio:true,min:1,max:1,opcoes:[{nome:"Maionese verde",preco:0},{nome:"Maionese de alho",preco:0},{nome:"Maionese apimentada",preco:0}]},{id:"turbine",nome:"Turbine seu lanche",obrigatorio:false,min:0,max:5,opcoes:[{nome:"Abacaxi na chapa",preco:3.99},{nome:"Queijo cheddar",preco:3.99},{nome:"Bacon crocante",preco:4.99},{nome:"Cebola caramelizada",preco:4.99},{nome:"Hambúrguer extra",preco:7.99}]},{id:"bebidas",nome:"Quer uma bebida?",obrigatorio:false,min:0,max:9,opcoes:[{nome:"Coca-Cola 1L",preco:13.99},{nome:"Guaraná Antarctica Lata 350ml",preco:6.99},{nome:"Coca-Cola Lata 350ml",preco:7.99},{nome:"Jesus Guaraná Lata 350ml",preco:7.99},{nome:"Guaraná Antarctica 1L",preco:11.99},{nome:"Guaraná Jesus PET 1L",preco:12.99},{nome:"Coca-Cola Original 2L",preco:15.99},{nome:"Guaraná Jesus 2L",preco:15.99},{nome:"Guaraná 2L",preco:13.99}]},{id:"sucos",nome:"Quer um suco?",obrigatorio:false,min:0,max:4,opcoes:[{nome:"Suco de Acerola 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Caju 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Goiaba 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Maracujá 500ml",preco:10.99,precoAntigo:12.99}]}]},
  {cat:"Supremos", nome:"Supremo Bacon com Cheddar", desc:"A combinação que conquista todo mundo! Pão fofinho, 2 hambúrgueres artesanais com fatias generosas de bacon crocante, queijo cheddar cremoso e um toque de maionese especial da casa.", preco:24.99, precoAntigo:26.99, tag:"Oferta", grupos:[{id:"molhos",nome:"Escolha seu molho",obrigatorio:true,min:1,max:1,opcoes:[{nome:"Maionese verde",preco:0},{nome:"Maionese de alho",preco:0},{nome:"Maionese apimentada",preco:0}]},{id:"turbine",nome:"Turbine seu lanche",obrigatorio:false,min:0,max:5,opcoes:[{nome:"Abacaxi na chapa",preco:3.99},{nome:"Queijo cheddar",preco:3.99},{nome:"Bacon crocante",preco:4.99},{nome:"Cebola caramelizada",preco:4.99},{nome:"Hambúrguer extra",preco:7.99}]},{id:"bebidas",nome:"Quer uma bebida?",obrigatorio:false,min:0,max:9,opcoes:[{nome:"Coca-Cola 1L",preco:13.99},{nome:"Guaraná Antarctica Lata 350ml",preco:6.99},{nome:"Coca-Cola Lata 350ml",preco:7.99},{nome:"Jesus Guaraná Lata 350ml",preco:7.99},{nome:"Guaraná Antarctica 1L",preco:11.99},{nome:"Guaraná Jesus PET 1L",preco:12.99},{nome:"Coca-Cola Original 2L",preco:15.99},{nome:"Guaraná Jesus 2L",preco:15.99},{nome:"Guaraná 2L",preco:13.99}]},{id:"sucos",nome:"Quer um suco?",obrigatorio:false,min:0,max:4,opcoes:[{nome:"Suco de Acerola 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Caju 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Goiaba 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Maracujá 500ml",preco:10.99,precoAntigo:12.99}]}]},
  {cat:"Supremos", nome:"Smash Supremo Triplo", desc:"Três carnes smash, cheddar derretido, cebola roxa fininha e nosso molho especial, tudo no pão brioche selado na manteiga, e bacon crocante cheio de sabor.", preco:29.99, precoAntigo:31.99, tag:"Oferta", grupos:[{id:"molhos",nome:"Escolha seu molho",obrigatorio:true,min:1,max:1,opcoes:[{nome:"Maionese verde",preco:0},{nome:"Maionese de alho",preco:0},{nome:"Maionese apimentada",preco:0}]},{id:"turbine",nome:"Turbine seu lanche",obrigatorio:false,min:0,max:5,opcoes:[{nome:"Abacaxi na chapa",preco:3.99},{nome:"Queijo cheddar",preco:3.99},{nome:"Bacon crocante",preco:4.99},{nome:"Cebola caramelizada",preco:4.99},{nome:"Hambúrguer extra",preco:7.99}]},{id:"bebidas",nome:"Quer uma bebida?",obrigatorio:false,min:0,max:9,opcoes:[{nome:"Coca-Cola 1L",preco:13.99},{nome:"Guaraná Antarctica Lata 350ml",preco:6.99},{nome:"Coca-Cola Lata 350ml",preco:7.99},{nome:"Jesus Guaraná Lata 350ml",preco:7.99},{nome:"Guaraná Antarctica 1L",preco:11.99},{nome:"Guaraná Jesus PET 1L",preco:12.99},{nome:"Coca-Cola Original 2L",preco:15.99},{nome:"Guaraná Jesus 2L",preco:15.99},{nome:"Guaraná 2L",preco:13.99}]},{id:"sucos",nome:"Quer um suco?",obrigatorio:false,min:0,max:4,opcoes:[{nome:"Suco de Acerola 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Caju 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Goiaba 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Maracujá 500ml",preco:10.99,precoAntigo:12.99}]}]},
  {cat:"Combos", nome:"Combo Clássico Individual", desc:"1 Clássico, 1 porção de batata frita e 1 refrigerante em lata. Perfeito para matar a fome sozinho, sem exagero no bolso.", preco:36.99, precoAntigo:39.99, tag:"Oferta", grupos:[{id:"molhos",nome:"Molhos",obrigatorio:true,min:1,max:1,opcoes:[{nome:"Maionese verde",preco:0},{nome:"Maionese de alho",preco:0},{nome:"Maionese apimentada",preco:0}]},{id:"bebida",nome:"Bebida",obrigatorio:true,min:1,max:1,opcoes:[{nome:"Coca-Cola Lata 350ml",preco:0},{nome:"Jesus Guaraná Lata 350ml",preco:0},{nome:"Guaraná Antarctica Lata 269ml",preco:0},{nome:"Coca-Cola 1L",preco:6.0},{nome:"Jesus Guaraná 1L",preco:4.0},{nome:"Guaraná Antarctica 1L",preco:4.0}]}]},
  {cat:"Combos", nome:"Combo Clássico Casal", desc:"2 Clássicos, uma porção de batata frita e um refrigerante em lata. Quer a bebida de 1L? É só escolher e pagar a diferença.", preco:44.99, precoAntigo:49.99, tag:"Oferta", grupos:[{id:"molhos",nome:"Molhos",obrigatorio:true,min:1,max:3,opcoes:[{nome:"Maionese verde",preco:0},{nome:"Maionese de alho",preco:0},{nome:"Maionese apimentada",preco:0}]},{id:"bebida",nome:"Bebida",obrigatorio:true,min:1,max:6,opcoes:[{nome:"Jesus Guaraná Lata 350ml",preco:0},{nome:"Coca-Cola Lata 350ml",preco:0},{nome:"Guaraná Antarctica Lata 269ml",preco:0},{nome:"Jesus Guaraná 1L",preco:4.0},{nome:"Coca-Cola 1L",preco:6.0},{nome:"Guaraná Antarctica 1L",preco:4.0}]}]},
  {cat:"Combos", nome:"Combo Smash Individual", desc:"Smash triplo, batata crinkle com cheddar e bacon, e refrigerante 350ml. Um combo insano pra quem não brinca com a fome!", preco:49.99, precoAntigo:54.99, tag:"Oferta", grupos:[{id:"molhos",nome:"Molhos",obrigatorio:true,min:1,max:1,opcoes:[{nome:"Maionese verde",preco:0},{nome:"Maionese de alho",preco:0},{nome:"Maionese apimentada",preco:0}]},{id:"bebida",nome:"Bebida",obrigatorio:true,min:1,max:1,opcoes:[{nome:"Jesus Guaraná Lata 350ml",preco:0},{nome:"Coca-Cola Lata 350ml",preco:0},{nome:"Guaraná Antarctica Lata 269ml",preco:0},{nome:"Jesus Guaraná 1L",preco:5.0},{nome:"Coca-Cola 1L",preco:7.0},{nome:"Guaraná Antarctica 1L",preco:5.0}]}]},
  {cat:"Combos", nome:"Combo Smash Casal", desc:"1 Smash Duplo + 1 Smash Triplo, 1 porção de batata crinkle com cheddar e bacon e 1 refrigerante de 1L. Perfeito para matar a fome com muito sabor!", preco:79.99, precoAntigo:89.99, tag:"Oferta", grupos:[{id:"molhos",nome:"Molhos",obrigatorio:true,min:1,max:1,opcoes:[{nome:"Maionese verde",preco:0},{nome:"Maionese de alho",preco:0},{nome:"Maionese apimentada",preco:0}]},{id:"bebida",nome:"Bebidas",obrigatorio:true,min:1,max:1,opcoes:[{nome:"Coca-Cola 1l",preco:0},{nome:"Guaraná Antarctica 1l",preco:0},{nome:"Guaraná Jesus Pet 1l",preco:0}]}]},
  {cat:"Combos", nome:"Combo Amor & Bacon", desc:"2 hambúrgueres de Bacon com Cheddar, acompanhado de uma porção generosa de batata com cheddar e bacon, e como bebida acompanha um refrigerante de 1L da sua preferência.", preco:54.99, precoAntigo:57.99, tag:"Oferta", grupos:[{id:"molhos",nome:"Molhos",obrigatorio:true,min:1,max:1,opcoes:[{nome:"Maionese verde",preco:0},{nome:"Maionese de alho",preco:0},{nome:"Maionese apimentada",preco:0}]},{id:"bebida",nome:"Bebidas",obrigatorio:true,min:1,max:1,opcoes:[{nome:"Coca-Cola 1l",preco:0},{nome:"Guaraná Antarctica 1l",preco:0},{nome:"Guaraná Jesus Pet 1l",preco:0}]}]},
  {cat:"Acompanhamentos", nome:"Porção de Batata Frita", desc:"Batatas fritas crocantes por fora, macias por dentro, servidas no ponto perfeito! Acompanham molhos especiais pra deixar tudo ainda mais saboroso.", preco:14.99, precoAntigo:15.99, tag:"Oferta", grupos:[{id:"sucos",nome:"Sucos",obrigatorio:false,min:0,max:4,opcoes:[{nome:"Suco de Acerola 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Caju 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Goiaba 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Maracujá 500ml",preco:10.99,precoAntigo:12.99}]},{id:"bebidas",nome:"Bebidas",obrigatorio:false,min:0,max:9,opcoes:[{nome:"Coca-Cola 1l",preco:13.99},{nome:"Refrigerante Guaraná Antarctica Lata 350ml",preco:6.99},{nome:"Refrigerante Coca-Cola Lata 350ml",preco:7.99},{nome:"Refrigerante Jesus Guaraná Lata 350ml",preco:7.99},{nome:"Guaraná Antarctica 1l",preco:11.99},{nome:"Refrigerante Guaraná Jesus Pet 1l",preco:12.99},{nome:"Refrigerante Coca-Cola Original 2l",preco:15.99},{nome:"Refrigerante Guarana Jesus 2l",preco:15.99},{nome:"Refrigerante Guaraná 2l",preco:13.99}]},{id:"molhos",nome:"Molhos",obrigatorio:true,min:1,max:3,opcoes:[{nome:"Maionese verde",preco:0},{nome:"Maionese de alho",preco:0},{nome:"Maionese apimentada",preco:0}]}]},
  {cat:"Acompanhamentos", nome:"Porção de Batata Frita com Bacon e Cheddar", desc:"Batata frita crocante coberta com uma generosa camada de cheddar cremoso e pedaços de bacon crocante. Uma explosão de sabor!", preco:17.99, precoAntigo:18.99, tag:"Oferta", grupos:[{id:"sucos",nome:"Sucos",obrigatorio:false,min:0,max:4,opcoes:[{nome:"Suco de Acerola 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Caju 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Goiaba 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Maracujá 500ml",preco:10.99,precoAntigo:12.99}]},{id:"bebidas",nome:"Bebidas",obrigatorio:false,min:0,max:9,opcoes:[{nome:"Coca-Cola 1l",preco:13.99},{nome:"Refrigerante Guaraná Antarctica Lata 350ml",preco:6.99},{nome:"Refrigerante Coca-Cola Lata 350ml",preco:7.99},{nome:"Refrigerante Jesus Guaraná Lata 350ml",preco:7.99},{nome:"Guaraná Antarctica 1l",preco:11.99},{nome:"Refrigerante Guaraná Jesus Pet 1l",preco:12.99},{nome:"Refrigerante Coca-Cola Original 2l",preco:15.99},{nome:"Refrigerante Guarana Jesus 2l",preco:15.99},{nome:"Refrigerante Guaraná 2l",preco:13.99}]},{id:"molhos",nome:"Molhos",obrigatorio:true,min:1,max:3,opcoes:[{nome:"Maionese verde",preco:0},{nome:"Maionese de alho",preco:0},{nome:"Maionese apimentada",preco:0}]}]},
  {cat:"Acompanhamentos", nome:"Batata Crinkle", desc:"Crocante por fora, macia por dentro e cheia de personalidade! Nossa Batata Crinkle tem cortes ondulados que deixam cada mordida ainda mais saborosa.", preco:17.99, grupos:[{id:"sucos",nome:"Sucos",obrigatorio:false,min:0,max:4,opcoes:[{nome:"Suco de Acerola 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Caju 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Goiaba 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Maracujá 500ml",preco:10.99,precoAntigo:12.99}]},{id:"bebidas",nome:"Bebidas",obrigatorio:false,min:0,max:9,opcoes:[{nome:"Coca-Cola 1l",preco:13.99},{nome:"Refrigerante Guaraná Antarctica Lata 350ml",preco:6.99},{nome:"Refrigerante Coca-Cola Lata 350ml",preco:7.99},{nome:"Refrigerante Jesus Guaraná Lata 350ml",preco:7.99},{nome:"Guaraná Antarctica 1l",preco:11.99},{nome:"Refrigerante Guaraná Jesus Pet 1l",preco:12.99},{nome:"Refrigerante Coca-Cola Original 2l",preco:15.99},{nome:"Refrigerante Guarana Jesus 2l",preco:15.99},{nome:"Refrigerante Guaraná 2l",preco:13.99}]},{id:"molhos",nome:"Molhos",obrigatorio:true,min:1,max:3,opcoes:[{nome:"Maionese verde",preco:0},{nome:"Maionese de alho",preco:0},{nome:"Maionese apimentada",preco:0}]}]},
  {cat:"Acompanhamentos", nome:"Batata Crinkle com Cheddar e Bacon", desc:"Um clássico que nunca decepciona! Nossa irresistível Batata Crinkle ganha uma camada generosa de cheddar cremoso e é finalizada com bacon crocante por cima.", preco:19.99, grupos:[{id:"sucos",nome:"Sucos",obrigatorio:false,min:0,max:4,opcoes:[{nome:"Suco de Acerola 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Caju 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Goiaba 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Maracujá 500ml",preco:10.99,precoAntigo:12.99}]},{id:"bebidas",nome:"Bebidas",obrigatorio:false,min:0,max:9,opcoes:[{nome:"Coca-Cola 1l",preco:13.99},{nome:"Refrigerante Guaraná Antarctica Lata 350ml",preco:6.99},{nome:"Refrigerante Coca-Cola Lata 350ml",preco:7.99},{nome:"Refrigerante Jesus Guaraná Lata 350ml",preco:7.99},{nome:"Guaraná Antarctica 1l",preco:11.99},{nome:"Refrigerante Guaraná Jesus Pet 1l",preco:12.99},{nome:"Refrigerante Coca-Cola Original 2l",preco:15.99},{nome:"Refrigerante Guarana Jesus 2l",preco:15.99},{nome:"Refrigerante Guaraná 2l",preco:13.99}]},{id:"molhos",nome:"Molhos",obrigatorio:true,min:1,max:3,opcoes:[{nome:"Maionese verde",preco:0},{nome:"Maionese de alho",preco:0},{nome:"Maionese apimentada",preco:0}]}]},
  {cat:"Acompanhamentos", nome:"Onion Rings", desc:"Acompanhamento de respeito! Nossas Onion Rings são feitas com fatias generosas de cebola empanadas em uma massa leve e super crocante.", preco:17.99, grupos:[{id:"sucos",nome:"Sucos",obrigatorio:false,min:0,max:4,opcoes:[{nome:"Suco de Acerola 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Caju 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Goiaba 500ml",preco:10.99,precoAntigo:12.99},{nome:"Suco de Maracujá 500ml",preco:10.99,precoAntigo:12.99}]},{id:"bebidas",nome:"Bebidas",obrigatorio:false,min:0,max:9,opcoes:[{nome:"Coca-Cola 1l",preco:13.99},{nome:"Refrigerante Guaraná Antarctica Lata 350ml",preco:6.99},{nome:"Refrigerante Coca-Cola Lata 350ml",preco:7.99},{nome:"Refrigerante Jesus Guaraná Lata 350ml",preco:7.99},{nome:"Guaraná Antarctica 1l",preco:11.99},{nome:"Refrigerante Guaraná Jesus Pet 1l",preco:12.99},{nome:"Refrigerante Coca-Cola Original 2l",preco:15.99},{nome:"Refrigerante Guarana Jesus 2l",preco:15.99},{nome:"Refrigerante Guaraná 2l",preco:13.99}]},{id:"molhos",nome:"Molhos",obrigatorio:true,min:1,max:3,opcoes:[{nome:"Maionese verde",preco:0},{nome:"Maionese de alho",preco:0},{nome:"Maionese apimentada",preco:0}]}]},
  {cat:"Sucos", nome:"Suco de Acerola 500ml", desc:"Suco natural, feito na hora.", preco:10.99, precoAntigo:12.99, tag:"Oferta"},
  {cat:"Sucos", nome:"Suco de Caju 500ml", desc:"Suco natural, feito na hora.", preco:10.99, precoAntigo:12.99, tag:"Oferta"},
  {cat:"Sucos", nome:"Suco de Goiaba 500ml", desc:"Suco natural, feito na hora.", preco:10.99, precoAntigo:12.99, tag:"Oferta"},
  {cat:"Sucos", nome:"Suco de Maracujá 500ml", desc:"Suco natural, feito na hora.", preco:10.99, precoAntigo:12.99, tag:"Oferta"},
  {cat:"Bebidas", nome:"Coca-Cola 1L", desc:"Garrafa de 1 litro, gelada.", preco:13.99},
  {cat:"Bebidas", nome:"Guaraná Antarctica Lata 350ml", desc:"Lata gelada.", preco:6.99},
  {cat:"Bebidas", nome:"Coca-Cola Lata 350ml", desc:"Lata gelada.", preco:7.99},
  {cat:"Bebidas", nome:"Jesus Guaraná Lata 350ml", desc:"Lata gelada.", preco:7.99},
  {cat:"Bebidas", nome:"Guaraná Antarctica 1L", desc:"Garrafa de 1 litro, gelada.", preco:11.99},
  {cat:"Bebidas", nome:"Guaraná Jesus PET 1L", desc:"Garrafa PET de 1 litro, gelada.", preco:12.99},
  {cat:"Bebidas", nome:"Coca-Cola Original 2L", desc:"Garrafa de 2 litros, gelada.", preco:15.99},
  {cat:"Bebidas", nome:"Guaraná Jesus 2L", desc:"Garrafa de 2 litros, gelada.", preco:15.99},
  {cat:"Bebidas", nome:"Guaraná 2L", desc:"Garrafa de 2 litros, gelada.", preco:13.99}
  ]
};

/* =========================================================================
 *  ARMAZENAMENTO
 * ========================================================================= */
// O Render apaga o disco do container a cada reinicio.
// Se existir um disco persistente montado em /var/data, usamos ele.
const PASTA_DADOS = (() => {
  const candidatos = [
    process.env.DATA_DIR,          // definido por nos, se quiser
    '/var/data',                   // disco persistente do Render
    RAIZ                           // ultimo recurso: a propria pasta
  ].filter(Boolean);
  for (const p of candidatos){
    try { if (fs.existsSync(p) && fs.statSync(p).isDirectory()) return p; } catch(e){}
  }
  return RAIZ;
})();
const ARQ = path.join(PASTA_DADOS, 'pedidos.json');
console.log('[dados] guardando em: ' + ARQ);
let pedidos = [];
let proximoNumero = 1001;
let aceiteAutomatico = CONFIG.aceiteAutomatico;
let funcionamento = JSON.parse(JSON.stringify(CONFIG.funcionamento));

// o cardápio pode ser editado pelo painel; começa com o do CONFIG
let cardapio = JSON.parse(JSON.stringify(CONFIG.cardapio));

// Se existir a variável CARDAPIO no Render (JSON), ela tem prioridade —
// assim os valores não se perdem quando o serviço reinicia.
try {
  if (process.env.CARDAPIO){
    const daEnv = JSON.parse(process.env.CARDAPIO);
    if (Array.isArray(daEnv) && daEnv.length){
      cardapio = daEnv;
      console.log('[dados] cardápio lido da variável CARDAPIO (' + cardapio.length + ' itens)');
    }
  }
} catch(e){ console.warn('[dados] CARDAPIO inválido, ignorando:', e.message); }

// Se existir a variável HORARIO no Render (JSON), ela tem prioridade.
// Assim o horário não se perde quando o serviço reinicia.
try {
  if (process.env.HORARIO){
    const daEnv = JSON.parse(process.env.HORARIO);
    if (daEnv && typeof daEnv === 'object'){
      funcionamento = daEnv;
      console.log('[dados] horário lido da variável HORARIO');
    }
  }
} catch(e){ console.warn('[dados] HORARIO inválida, ignorando:', e.message); }

function carregar(){
  try {
    if (fs.existsSync(ARQ)){
      const d = JSON.parse(fs.readFileSync(ARQ, 'utf8'));
      pedidos = d.pedidos || [];
      proximoNumero = d.proximoNumero || 1001;
      if (typeof d.aceiteAutomatico === 'boolean') aceiteAutomatico = d.aceiteAutomatico;
      if (d.funcionamento && typeof d.funcionamento === 'object') funcionamento = d.funcionamento;
      if (Array.isArray(d.cardapio) && d.cardapio.length) cardapio = d.cardapio;
      console.log('[dados] ' + pedidos.length + ' pedido(s) carregado(s).');
    }
  } catch(e){ console.warn('[dados] erro ao ler:', e.message); }
}

let gravando = null;
function salvar(){
  clearTimeout(gravando);
  gravando = setTimeout(() => {
    try {
      fs.writeFileSync(ARQ, JSON.stringify({pedidos, proximoNumero, aceiteAutomatico, funcionamento, cardapio}, null, 2));
    } catch(e){
      console.warn('[dados] erro ao gravar:', e.message);
      console.warn('[dados] pasta usada: ' + PASTA_DADOS);
    }
  }, 250);
}

/* =========================================================================
 *  TEMPO REAL (SSE)
 * ========================================================================= */
const paineis = new Set();     // painel da loja
const clientes = new Map();     // cliente acompanhando o pedido: id -> Set(res)

function avisarPainel(evento, dados){
  const p = `event: ${evento}\ndata: ${JSON.stringify(dados)}\n\n`;
  for (const r of paineis){ try { r.write(p); } catch(e){ paineis.delete(r); } }
}

function avisarCliente(pedidoId, evento, dados){
  const conjunto = clientes.get(pedidoId);
  if (!conjunto) return;
  const p = `event: ${evento}\ndata: ${JSON.stringify(dados)}\n\n`;
  for (const r of conjunto){ try { r.write(p); } catch(e){ conjunto.delete(r); } }
}

/* avisa todos os clientes conectados que o cardápio mudou */
function avisarClientesCardapio(){
  const pacote = 'event: cardapio\ndata: ' + JSON.stringify({ cardapio }) + '\n\n';
  let n = 0;
  for (const [id, conjunto] of clientes){
    for (const r of conjunto){ try { r.write(pacote); n++; } catch(e){ conjunto.delete(r); } }
  }
  console.log('  📢 cardápio enviado para ' + n + ' cliente(s) conectado(s)');
}

/* avisa todos os clientes conectados que a loja abriu/fechou */
function avisarClientesSituacao(){
  const sit = situacaoAgora();
  for (const [id, conjunto] of clientes){
    const pacote = 'event: situacao\ndata: ' + JSON.stringify({
      situacao: sit, textoHoje: textoHorario()
    }) + '\n\n';
    for (const r of conjunto){ try { r.write(pacote); } catch(e){ conjunto.delete(r); } }
  }
  avisarPainel('situacao', { situacao: sit });
}

function avisarClienteMensagem(pedidoId, msg){
  avisarCliente(pedidoId, 'mensagem', msg);
  avisarPainel('mensagem', msg);
}

/* =========================================================================
 *  UTILITÁRIOS
 * ========================================================================= */
const MIME = {
  '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.js':'application/javascript; charset=utf-8', '.json':'application/json; charset=utf-8',
  '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg',
  '.webp':'image/webp', '.svg':'image/svg+xml', '.ico':'image/x-icon',
  '.woff2':'font/woff2', '.txt':'text/plain; charset=utf-8'
};

function json(res, cod, obj){
  res.writeHead(cod, {
    'Content-Type':'application/json; charset=utf-8',
    'Access-Control-Allow-Origin':'*',
    'Access-Control-Allow-Headers':'Content-Type',
    'Access-Control-Allow-Methods':'GET,POST,OPTIONS',
    'Cache-Control':'no-store'
  });
  res.end(JSON.stringify(obj));
}

function corpo(req){
  return new Promise(res => {
    let d = '';
    req.on('data', c => { d += c; if (d.length > 2e6) req.destroy(); });
    req.on('end', () => { try { res(JSON.parse(d || '{}')); } catch(e){ res(null); } });
  });
}

const limpo = (s, max) => String(s == null ? '' : s).replace(/[<>]/g,'').trim().slice(0, max || 300);
const limpo_ = limpo;
const agora = () => new Date();

function carimbo(){
  return agora().toLocaleString('pt-BR', {
    day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit'
  });
}

/* ---------- AUTENTICAÇÃO DO PAINEL ---------- */
function autorizado(req){
  if (!CONFIG.senhaPainel) return true;
  const cab = req.headers['authorization'] || '';
  if (!cab.startsWith('Basic ')) return false;
  let dec = '';
  try { dec = Buffer.from(cab.slice(6), 'base64').toString('utf8'); } catch(e){ return false; }
  const senha = dec.slice(dec.indexOf(':') + 1);
  const a = Buffer.from(senha), b = Buffer.from(CONFIG.senhaPainel);
  if (a.length !== b.length) return false;
  try { return crypto.timingSafeEqual(a, b); } catch(e){ return false; }
}

function pedirSenha(res){
  res.writeHead(401, {
    'WWW-Authenticate':'Basic realm="Painel Blaze Burger", charset="UTF-8"',
    'Content-Type':'text/html; charset=utf-8', 'Cache-Control':'no-store'
  });
  res.end('<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">'
    + '<title>Acesso restrito</title></head><body style="font-family:sans-serif;'
    + 'background:#0e0c0a;color:#f7f1e6;display:grid;place-items:center;height:100vh;margin:0">'
    + '<div style="text-align:center"><div style="font-size:3rem">🔒</div>'
    + '<h2>Painel restrito</h2><p style="color:#a2968a">Informe usuário e senha.</p>'
    + '<p style="color:#6f655c;font-size:.85rem">O usuário pode ser qualquer um — '
    + 'só a senha importa.</p></div></body></html>');
}

/* =========================================================================
 *  HORÁRIO DE FUNCIONAMENTO — calcula se a loja está aberta agora
 * ========================================================================= */
const DIAS = ['dom','seg','ter','qua','qui','sex','sab'];
const FUSO = 'America/Sao_Paulo';

/* Devolve dia da semana, hora decimal e texto, SEMPRE no horário de São Paulo,
   independente de onde o servidor está rodando. */
function agoraSP(){
  const d = new Date();
  const fmt = new Intl.DateTimeFormat('pt-BR', {
    timeZone: FUSO, weekday:'short', hour:'2-digit', minute:'2-digit', hour12:false
  });
  const partes = fmt.formatToParts(d);
  const pega = t => (partes.find(p => p.type === t) || {}).value || '';

  // o weekday vem como "seg.", "ter." etc — normaliza
  const wd = pega('weekday').toLowerCase().replace('.', '').trim();
  const mapa = {'dom':'dom','seg':'seg','ter':'ter','qua':'qua','qui':'qui','sex':'sex','sab':'sab'};
  const dia = mapa[wd] || DIAS[d.getDay()];

  const hh = parseInt(pega('hour'), 10) || 0;
  const mm = parseInt(pega('minute'), 10) || 0;
  const h = hh + mm / 60;

  return { dia, hora: h, texto: String(hh).padStart(2,'0') + ':' + String(mm).padStart(2,'0') };
}

function situacaoAgora(){
  const sp = agoraSP();                       // <- horário de São Paulo
  const dia = sp.dia;
  const h = sp.hora;
  const cfg = funcionamento[dia] || { aberto: true, abre: 0, fecha: 24 };

  if (!cfg.aberto){
    return { aberto:false, motivo:'fechado hoje', dia, agora:h, horaSP:sp.texto, fuso:FUSO };
  }
  const abre = Number(cfg.abre), fecha = Number(cfg.fecha);

  // horário que vira a madrugada (ex.: 19h às 02h)
  if (fecha <= abre){
    const aberto = h >= abre || h < fecha;
    return { aberto, motivo: aberto ? 'dentro do horário' : 'fora do horário', dia, agora:h, horaSP:sp.texto, fuso:FUSO };
  }
  const aberto = h >= abre && h < fecha;
  return { aberto, motivo: aberto ? 'dentro do horário' : 'fora do horário', dia, agora:h, horaSP:sp.texto, fuso:FUSO };
}

/* texto amigável do horário de hoje, para o site */
function textoHorario(){
  const sp = agoraSP();
  const dia = sp.dia;
  const cfg = funcionamento[dia] || {};
  if (!cfg.aberto) return 'Fechado hoje';
  const f = n => {
    const hh = Math.floor(n), mm = Math.round((n - hh) * 60);
    return String(hh).padStart(2,'0') + 'h' + (mm ? String(mm).padStart(2,'0') : '');
  };
  return f(Number(cfg.abre)) + ' às ' + f(Number(cfg.fecha));
}

/* =========================================================================
 *  PRAZOS
 * ========================================================================= */
function definirPrazo(p){
  const minutos = p.modo === 'retirada' ? CONFIG.prazoRetirada : CONFIG.prazoEntrega;
  p.prazoMinutos = minutos;
  p.prazoEm = null;          // só existe depois do aceite
}

function aceitarPedido(p){
  if (p.status !== 'novo') return false;
  p.status = 'preparo';
  p.aceitoEm = agora().toISOString();
  p.aceitoEmTexto = carimbo();
  const minutos = p.modo === 'retirada' ? CONFIG.prazoRetirada : CONFIG.prazoEntrega;
  p.prazoMinutos = minutos;
  p.prazoEm = new Date(Date.now() + minutos * 60000).toISOString();
  return true;
}

/* =========================================================================
 *  CHAT
 * ========================================================================= */
function novaMensagem(pedidoId, de, texto){
  const p = pedidos.find(x => x.id === Number(pedidoId));
  if (!p) return null;
  if (!Array.isArray(p.chat)) p.chat = [];
  const msg = {
    id: crypto.randomBytes(6).toString('hex'),
    pedidoId: p.id,                                  // <-- o painel precisa disto
    numPedido: p.numPedido,
    clienteNome: (p.cliente && p.cliente.nome) || '',
    de: de === 'loja' ? 'loja' : 'cliente',
    texto: limpo(texto, 800),
    em: agora().toISOString(),
    emTexto: agora().toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'})
  };
  if (!msg.texto) return null;
  p.chat.push(msg);
  if (p.chat.length > 300) p.chat = p.chat.slice(-300);
  p.naoLidasLoja = p.chat.filter(m => m.de === 'cliente').length;
  salvar();
  avisarClienteMensagem(p.id, msg);
  if (p.chat.length === 1) avisarPainel('chat-novo', { id: p.id, numPedido: p.numPedido });
  return msg;
}

/* =========================================================================
 *  CRIAR PEDIDO
 * ========================================================================= */
function criar(dados){
  const id = proximoNumero++;
  const itens = Array.isArray(dados.itens) ? dados.itens.map(i => ({
    nome: limpo(i.nome, 120),
    preco: Number(i.preco) || 0,
    qtd: Math.max(1, Math.min(99, parseInt(i.qtd, 10) || 1))
  })).filter(i => i.nome) : [];

  if (!itens.length) return { erro:'Pedido sem itens.' };

  const subtotal = itens.reduce((s,i) => s + i.preco * i.qtd, 0);
  const entrega = dados.modo === 'entrega' ? (Number(dados.taxa) || 0) : 0;

  const pedido = {
    id,
    numPedido: '#' + id,
    criadoEm: agora().toISOString(),
    criadoEmTexto: carimbo(),
    status: 'novo',
    arquivado: false,
    aceitoEm: null, aceitoEmTexto: null,
    prazoMinutos: null, prazoEm: null,
    cliente: { nome: limpo(dados.nome, 120), tel: limpo(dados.tel, 40) },
    modo: ['entrega','retirada'].includes(dados.modo) ? dados.modo : 'entrega',
    endereco: limpo(dados.endereco, 600),
    pagamento: limpo(dados.pagamento, 140),
    obs: limpo(dados.obs, 600),
    itens, subtotal, entrega,
    total: subtotal + entrega,
    chat: [],
    naoLidasLoja: 0
  };

  definirPrazo(pedido);

  // aceite automático: já entra como "em preparo" com o prazo correndo
  if (aceiteAutomatico) aceitarPedido(pedido);

  pedidos.unshift(pedido);
  if (pedidos.length > 500) pedidos = pedidos.slice(0, 500);
  salvar();

  console.log('\n  🔥 NOVO PEDIDO ' + pedido.numPedido + (aceiteAutomatico ? ' (aceito automaticamente)' : ''));
  console.log('     ' + pedido.cliente.nome + ' · ' + pedido.modo + ' · R$ ' + pedido.total.toFixed(2) + '\n');

  avisarPainel('novo-pedido', pedido);
  return { pedido };
}

/* =========================================================================
 *  ROTAS
 * ========================================================================= */
const servidor = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://' + (req.headers.host || 'x'));
  const rota = url.pathname;

  if (req.method === 'OPTIONS'){
    res.writeHead(204, {
      'Access-Control-Allow-Origin':'*',
      'Access-Control-Allow-Headers':'Content-Type',
      'Access-Control-Allow-Methods':'GET,POST,OPTIONS'
    });
    return res.end();
  }

  /* ---------- páginas ---------- */
  if (rota === '/' || rota === '/index.html') return arquivo(res, 'index.html');

  if (rota === '/painel' || rota === '/painel.html'){
    if (!autorizado(req)) return pedirSenha(res);
    return arquivo(res, 'painel.html');
  }

  /* ---------- cardápio e dados da loja (público) ---------- */
  if (rota === '/api/cardapio' && req.method === 'GET'){
    return json(res, 200, {
      loja: {
        nome: CONFIG.nome, slogan: CONFIG.slogan,
        whatsapp: CONFIG.whatsapp, whatsappVisivel: CONFIG.whatsappVisivel,
        instagram: CONFIG.instagram, instagramUrl: CONFIG.instagramUrl,
        endereco: CONFIG.endereco, horarios: CONFIG.horarios,
        funcionamento: funcionamento,
        situacao: situacaoAgora(),
        textoHoje: textoHorario(),
        abreAs: CONFIG.abreAs, fechaAs: CONFIG.fechaAs,
        taxaEntrega: CONFIG.taxaEntrega, pedidoMinimo: CONFIG.pedidoMinimo,
        prazoEntrega: CONFIG.prazoEntrega, prazoRetirada: CONFIG.prazoRetirada
      },
      cardapio: cardapio
    });
  }

  /* ---------- criar pedido (público) ---------- */
  if (rota === '/api/pedido' && req.method === 'POST'){
    const d = await corpo(req);
    if (!d) return json(res, 400, { erro:'JSON inválido.' });
    const r = criar(d);
    if (r.erro) return json(res, 400, { erro: r.erro });
    return json(res, 201, { ok:true, id: r.pedido.id, numPedido: r.pedido.numPedido });
  }

  /* ---------- status do pedido para o CLIENTE (público, por id+nome) ---------- */
  if (rota.startsWith('/api/acompanhar/')){
    const id = Number(rota.split('/').pop());
    const p = pedidos.find(x => x.id === id);
    if (!p) return json(res, 404, { erro:'Pedido não encontrado.' });
    return json(res, 200, {
      id: p.id, numPedido: p.numPedido, status: p.status,
      criadoEm: p.criadoEm, criadoEmTexto: p.criadoEmTexto,
      aceitoEm: p.aceitoEm, aceitoEmTexto: p.aceitoEmTexto,
      prazoEm: p.prazoEm, prazoMinutos: p.prazoMinutos,
      modo: p.modo, itens: p.itens, total: p.total,
      pagamento: p.pagamento, chat: p.chat || []
    });
  }

  /* ---------- chat: cliente escreve (público) ---------- */
  if (rota === '/api/chat/cliente' && req.method === 'POST'){
    const d = await corpo(req);
    if (!d || !d.id) return json(res, 400, { erro:'Falta o id.' });
    const m = novaMensagem(d.id, 'cliente', d.texto);
    if (!m) return json(res, 400, { erro:'Mensagem vazia.' });
    // aviso redundante: garante que a loja saiba, mesmo se o SSE falhar
    avisarPainel('chat-cliente', {
      id: m.pedidoId, numPedido: m.numPedido,
      clienteNome: m.clienteNome, texto: m.texto
    });
    return json(res, 201, { ok:true, mensagem:m });
  }

  /* ---------- chat: loja escreve (protegido) ---------- */
  if (rota === '/api/chat/loja' && req.method === 'POST'){
    if (!autorizado(req)) return pedirSenha(res);
    const d = await corpo(req);
    if (!d || !d.id) return json(res, 400, { erro:'Falta o id.' });
    const m = novaMensagem(d.id, 'loja', d.texto);
    if (!m) return json(res, 400, { erro:'Mensagem vazia.' });
    return json(res, 201, { ok:true, mensagem:m });
  }

  /* ---------- chat: histórico ---------- */
  if (rota === '/api/chat' && req.method === 'GET'){
    const id = Number(url.searchParams.get('id'));
    const p = pedidos.find(x => x.id === id);
    if (!p) return json(res, 404, { erro:'Pedido não encontrado.' });
    if (id && !autorizado(req) && false) return pedirSenha(res);   // o cliente vê o chat do próprio pedido
    return json(res, 200, { chat: p.chat || [] });
  }

  /* ---------- tempo real do CLIENTE (acompanha um pedido) ---------- */
  if (rota === '/eventos/cliente'){
    const id = Number(url.searchParams.get('id'));
    res.writeHead(200, {
      'Content-Type':'text/event-stream; charset=utf-8', 'Cache-Control':'no-cache',
      'Connection':'keep-alive', 'Access-Control-Allow-Origin':'*', 'X-Accel-Buffering':'no'
    });
    res.write('retry: 3000\n\n');
    res.write('event: conectado\ndata: {"ok":true}\n\n');
    if (!clientes.has(id)) clientes.set(id, new Set());
    clientes.get(id).add(res);
    const ping = setInterval(() => { try { res.write(': ping\n\n'); } catch(e){} }, 20000);
    req.on('close', () => { clearInterval(ping); const s = clientes.get(id); if (s) s.delete(res); });
    return;
  }

  /* ---------- rotas protegidas do painel ---------- */
  if (rota === '/api/pedidos' && req.method === 'GET'){
    if (!autorizado(req)) return pedirSenha(res);
    return json(res, 200, { pedidos, proximoNumero, aceiteAutomatico,
                            prazos:{ entrega: CONFIG.prazoEntrega, retirada: CONFIG.prazoRetirada } });
  }

  if (rota === '/api/status' && req.method === 'POST'){
    if (!autorizado(req)) return pedirSenha(res);
    const d = await corpo(req);
    if (!d || !d.id) return json(res, 400, { erro:'Falta o id.' });
    const p = pedidos.find(x => x.id === Number(d.id));
    if (!p) return json(res, 404, { erro:'Pedido não encontrado.' });

    if (d.status === 'preparo' && p.status === 'novo'){
      aceitarPedido(p);
    } else if (['novo','preparo','saiu','concluido','cancelado'].includes(d.status)){
      p.status = d.status;
      if (d.status === 'novo'){ p.aceitoEm = null; p.aceitoEmTexto = null; p.prazoEm = null; }

      // cancelamento: guarda o motivo e o momento
      if (d.status === 'cancelado'){
        p.motivoCancelamento = limpo(d.motivo, 300);
        p.canceladoEm = agora().toISOString();
        p.canceladoEmTexto = carimbo();
        console.log('  🚫 Pedido ' + p.numPedido + ' cancelado' +
                    (p.motivoCancelamento ? ' — motivo: ' + p.motivoCancelamento : ''));
      } else {
        p.motivoCancelamento = '';
      }
    }
    salvar();
    avisarPainel('status', { id:p.id, status:p.status, prazoEm:p.prazoEm });
    avisarCliente(p.id, 'status', { status:p.status, prazoEm:p.prazoEm, aceitoEm:p.aceitoEm });
    avisarCliente(p.id, 'pedido', p);
    return json(res, 200, { ok:true, pedido:p });
  }

  /* ---------- cardápio: salvar alterações (painel) ---------- */
  if (rota === '/api/cardapio' && req.method === 'POST'){
    if (!autorizado(req)) return pedirSenha(res);
    const d = await corpo(req);
    if (!d || !Array.isArray(d.cardapio)) return json(res, 400, { erro:'Cardápio inválido.' });

    const limpo = [];
    for (const it of d.cardapio){
      if (!it || !it.nome) continue;
      const item = {
        cat:   limpo_(it.cat, 40) || 'Outros',
        nome:  limpo_(it.nome, 120),
        desc:  limpo_(it.desc, 400),
        preco: Math.max(0, Number(it.preco) || 0)
      };
      if (it.tag) item.tag = limpo_(it.tag, 30);
      if (Array.isArray(it.grupos) && it.grupos.length){
        item.grupos = it.grupos.map(g => ({
          id:   limpo_(g.id, 30) || 'grupo',
          nome: limpo_(g.nome, 60),
          obrigatorio: !!g.obrigatorio,
          min: Math.max(0, parseInt(g.min, 10) || 0),
          max: Math.max(1, parseInt(g.max, 10) || 1),
          opcoes: (Array.isArray(g.opcoes) ? g.opcoes : []).map(o => ({
            nome: limpo_(o.nome, 90),
            preco: Math.max(0, Number(o.preco) || 0)
          })).filter(o => o.nome)
        })).filter(g => g.opcoes.length);
      }
      limpo.push(item);
    }

    if (!limpo.length) return json(res, 400, { erro:'Cardápio ficaria vazio.' });
    cardapio = limpo;
    salvar();
    console.log('  📝 Cardápio atualizado pelo painel: ' + cardapio.length + ' itens');
    console.log('  (para fixar no Render, use a variável CARDAPIO com este JSON:)');
    console.log(JSON.stringify(cardapio));
    avisarPainel('cardapio', { total: cardapio.length });
    avisarClientesCardapio();          // <- o site atualiza sozinho
    return json(res, 200, { ok:true, total: cardapio.length });
  }

  /* ---------- horário de funcionamento (painel) ---------- */
  if (rota === '/api/funcionamento' && req.method === 'POST'){
    if (!autorizado(req)) return pedirSenha(res);
    const d = await corpo(req);
    if (!d || typeof d.funcionamento !== 'object') return json(res, 400, { erro:'Dados inválidos.' });

    // valida cada dia antes de aceitar
    const novo = {};
    const problemas = [];
    DIAS.forEach(k => {
      const c = d.funcionamento[k] || {};
      const aberto = !!c.aberto;
      let abre  = Number(c.abre);
      let fecha = Number(c.fecha);
      if (!isFinite(abre))  abre  = 19;
      if (!isFinite(fecha)) fecha = 23.5;
      abre  = Math.max(0, Math.min(24, abre));
      fecha = Math.max(0, Math.min(24, fecha));

      // dia ligado exige um intervalo que exista
      if (aberto){
        if (abre === fecha){
          problemas.push(k + ': abertura e fechamento iguais');
        } else if (fecha === 0){
          // fecha à meia-noite: válido, significa até o fim do dia
        }
      }
      novo[k] = { aberto, abre, fecha };
    });

    if (problemas.length){
      return json(res, 400, {
        erro: 'Horário inválido — ' + problemas.join('; '),
        problemas
      });
    }
    funcionamento = novo;
    salvar();
    // imprime no log: útil para fixar o horário na variável HORARIO do Render
    console.log('  ⏰ Horário salvo. Para fixar no Render, use a variável HORARIO com este valor:');
    console.log(JSON.stringify(novo));
    avisarPainel('funcionamento', { funcionamento, situacao: situacaoAgora() });
    avisarClientesSituacao();
    return json(res, 200, { ok:true, funcionamento, situacao: situacaoAgora() });
  }

  /* ---------- consulta rápida do cliente ---------- */
  if (rota === '/api/situacao'){
    return json(res, 200, { situacao: situacaoAgora(), textoHoje: textoHorario(), funcionamento });
  }

  if (rota === '/api/aceite-automatico' && req.method === 'POST'){
    if (!autorizado(req)) return pedirSenha(res);
    const d = await corpo(req);
    aceiteAutomatico = !!d.ativar;
    salvar();
    avisarPainel('aceite-automatico', { ativo: aceiteAutomatico });
    return json(res, 200, { ok:true, aceiteAutomatico });
  }

  if (rota === '/api/arquivar' && req.method === 'POST'){
    if (!autorizado(req)) return pedirSenha(res);
    let n = 0;
    pedidos.forEach(p => { if (p.status === 'concluido' && !p.arquivado){ p.arquivado = true; n++; } });
    salvar(); avisarPainel('arquivado', { n });
    return json(res, 200, { ok:true, arquivados:n });
  }

  if (rota === '/api/apagar' && req.method === 'POST'){
    if (!autorizado(req)) return pedirSenha(res);
    const d = await corpo(req);
    if (!d || !d.id) return json(res, 400, { erro:'Falta o id.' });
    pedidos = pedidos.filter(x => x.id !== Number(d.id));
    salvar(); avisarPainel('apagado', { id: Number(d.id) });
    return json(res, 200, { ok:true });
  }

  /* ---------- tempo real do PAINEL ---------- */
  if (rota === '/eventos'){
    if (!autorizado(req)) return pedirSenha(res);
    res.writeHead(200, {
      'Content-Type':'text/event-stream; charset=utf-8', 'Cache-Control':'no-cache',
      'Connection':'keep-alive', 'Access-Control-Allow-Origin':'*', 'X-Accel-Buffering':'no'
    });
    res.write('retry: 3000\n\n');
    res.write('event: conectado\ndata: {"ok":true}\n\n');
    paineis.add(res);
    const ping = setInterval(() => { try { res.write(': ping\n\n'); } catch(e){} }, 20000);
    req.on('close', () => { clearInterval(ping); paineis.delete(res); });
    return;
  }

  /* ---------- estáticos ---------- */
  const seguro = path.normalize(rota).replace(/^(\.\.[/\\])+/, '');
  const completo = path.join(RAIZ, seguro);
  if (completo.startsWith(RAIZ) && fs.existsSync(completo) && fs.statSync(completo).isFile()){
    return arquivo(res, seguro);
  }

  res.writeHead(404, { 'Content-Type':'text/plain; charset=utf-8' });
  res.end('404 — não encontrado');
});

function arquivo(res, nome){
  fs.readFile(path.join(RAIZ, nome), (err, dados) => {
    if (err){
      res.writeHead(404, { 'Content-Type':'text/plain; charset=utf-8' });
      return res.end('Arquivo não encontrado: ' + nome);
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(nome).toLowerCase()] || 'application/octet-stream',
      'Cache-Control':'no-store'
    });
    res.end(dados);
  });
}

/* =========================================================================
 *  RELÓGIO DOS PRAZOS — avisa o painel quando um pedido estoura
 * ========================================================================= */
/* relógio do funcionamento: a cada 30s confere se abriu ou fechou */
let ultimaSituacao = null;
setInterval(() => {
  const sit = situacaoAgora();
  const chave = sit.aberto ? 'aberto' : 'fechado';
  if (ultimaSituacao !== null && ultimaSituacao !== chave){
    console.log('  ⏰ Loja ' + (sit.aberto ? 'ABRIU' : 'FECHOU') + ' pelo horário programado');
    avisarClientesSituacao();
  }
  ultimaSituacao = chave;
}, 30000);

setInterval(() => {
  const atrasados = pedidos.filter(p =>
    !p.arquivado && p.prazoEm && ['preparo','saiu'].includes(p.status) &&
    Date.now() > new Date(p.prazoEm).getTime()
  );
  if (atrasados.length){
    atrasados.forEach(p => {
      if (!p.avisouAtraso){
        p.avisouAtraso = true;
        avisarPainel('atrasado', { id:p.id, numPedido:p.numPedido });
        salvar();
      }
    });
  }
}, 30000);

/* =========================================================================
 *  SOBE O SERVIDOR
 * ========================================================================= */
carregar();
servidor.listen(PORTA, () => {
  console.log('');
  console.log('  🔥  ' + CONFIG.nome + ' — sistema no ar');
  console.log('  ───────────────────────────────────────────────');
  console.log('  CLIENTE  →  http://localhost:' + PORTA);
  console.log('  LOJA     →  http://localhost:' + PORTA + '/painel');
  console.log('  ───────────────────────────────────────────────');
  console.log('  Painel protegido por senha: ' + (CONFIG.senhaPainel ? 'SIM' : 'NÃO (atenção!)'));
  console.log('  Aceite automático: ' + (aceiteAutomatico ? 'LIGADO' : 'desligado'));
  console.log('  Prazos: entrega ' + CONFIG.prazoEntrega + 'min · retirada ' + CONFIG.prazoRetirada + 'min');
  console.log('');
});
