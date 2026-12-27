/* Já Dizia a Vó: cinco ditados para completar no topo da página.
   Textos, alternativas e fontes vêm do banco do app (ditados 243, 139, 074, 242 e 040). */
(function () {
  var jogo = document.getElementById('vo-jogo');
  if (!jogo) return;
  document.documentElement.classList.add('vo-js');

  /* A página do Instagram manda o próprio link (com a origem da visita) em data-loja e abre na mesma aba */
  var LOJA = jogo.getAttribute('data-loja') || 'https://play.google.com/store/apps/details?id=com.quintalapps.jadiziaavo';
  var ABA = jogo.hasAttribute('data-loja') ? '' : ' target="_blank" rel="noopener"';
  var DITADOS = [
    { i: 'Cachorro mordido de cobra', ops: ['tem medo de chuva', 'late para o vizinho', 'tem medo de linguiça', 'dorme de olho aberto'], c: 2,
      s: 'Quem já levou um susto teme até o que só lembra o perigo.',
      o: 'Já era dito em Portugal no século 17: Antonio Delicado (1651) traz a forma “Gato, a quem morde a cobra, tem medo à corda”.', f: 'Delicado, 1651; Adágios, 1841' },
    { i: 'Em casa de ferreiro,', ops: ['espeto de pau', 'panela de ferro', 'porta de aço', 'fogão a lenha'], c: 0,
      s: 'Às vezes falta em casa justamente aquilo que a pessoa faz como profissão.',
      o: 'Já era dito em Portugal no século 19: o adagiário de 1841 traz “Em casa de ferreiro espeto de páo”, com a grafia antiga de pau.', f: 'Adágios, 1841' },
    { i: 'De grão em grão', ops: ['o pombo faz o ninho', 'a formiga ganha o dia', 'o milho vira farinha', 'a galinha enche o papo'], c: 3,
      s: 'Juntando pouco a pouco, chega-se a muita coisa.',
      o: 'Já era dito em Portugal no século 17: Antonio Delicado (1651) traz “Grão e grão enche a galinha o papo”.', f: 'Aulete, verbete “grão”; Delicado, 1651' },
    { i: 'A galinha do vizinho', ops: ['é sempre mais barata', 'é sempre mais gorda', 'canta sempre mais cedo', 'é sempre a mais velha'], c: 1,
      s: 'O que é dos outros parece sempre melhor do que aquilo que a gente tem.',
      o: 'Já estava impresso no Rio de Janeiro em 1848: Perestrello da Câmara traz “A galinha de minha vizinha é mais gorda do que a minha”.', f: 'Perestrello da Câmara, 1848; Adágios, 1841' },
    { i: 'Cão que ladra', ops: ['não obedece', 'não tem dono', 'não morde', 'não dorme'], c: 2,
      s: 'Quem faz muito barulho raramente parte para a ação.',
      o: 'Já era dito em Portugal no século 17, um pouco diferente: “Cão, que muito ladra, pouco morde”, como registrou Antonio Delicado em 1651.', f: 'Michaelis e Aulete, verbete “cão”; Delicado, 1651' }
  ];
  var SETA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var SIM = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var NAO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var arte = document.getElementById('vo-arte');
  var n = 0, notas = [];

  function reage(classe) {
    if (!arte) return;
    arte.classList.remove('gostou', 'estranhou');
    void arte.offsetWidth;
    arte.classList.add(classe);
  }
  function topo(texto) {
    var passos = DITADOS.map(function (_, i) {
      return '<i class="' + (notas[i] === true ? 'sim' : notas[i] === false ? 'nao' : i === n ? 'agora' : '') + '"></i>';
    }).join('');
    return '<p class="vo-conta"><span>' + texto + '</span><span class="vo-passos" aria-hidden="true">' + passos + '</span></p>';
  }
  function foca(seletor) {
    var el = jogo.querySelector(seletor);
    if (el) el.focus({ preventScroll: true });
  }
  function pergunta(comFoco) {
    var d = DITADOS[n];
    jogo.innerHTML = topo('Complete o ditado · ' + (n + 1) + ' de ' + DITADOS.length) +
      '<p class="vo-ditado" id="vo-ditado" tabindex="-1">' + d.i + ' <span class="vo-lacuna" role="img" aria-label="lacuna"></span></p>' +
      '<div class="vo-ops" role="group" aria-labelledby="vo-ditado">' + d.ops.map(function (t, i) {
        return '<button type="button" class="vo-op" data-i="' + i + '">' + t + '</button>';
      }).join('') + '</div>';
    if (comFoco) foca('#vo-ditado');
  }
  function responde(i) {
    var d = DITADOS[n], ok = i === d.c;
    if (notas[n] != null) return;
    notas[n] = ok;
    jogo.querySelectorAll('.vo-op').forEach(function (b, k) {
      b.disabled = true;
      if (k === d.c) { b.classList.add('sim'); b.insertAdjacentHTML('beforeend', SIM); }
      else if (k === i) { b.classList.add('nao'); b.insertAdjacentHTML('beforeend', NAO); }
    });
    reage(ok ? 'gostou' : 'estranhou');
    setTimeout(function () { resposta(i, ok); }, 750);
  }
  function resposta(i, ok) {
    var d = DITADOS[n], ultimo = n === DITADOS.length - 1;
    jogo.innerHTML = topo('Complete o ditado · ' + (n + 1) + ' de ' + DITADOS.length) +
      '<p class="vo-ditado">' + d.i + ' <span class="vo-final">' + d.ops[d.c] + '</span></p>' +
      '<div class="vo-resp"><p class="vo-veredito ' + (ok ? 'sim' : 'nao') + '" id="vo-veredito" tabindex="-1">' +
      (ok ? 'Acertou.' : 'Você disse “' + d.ops[i] + '”.') + '</p>' +
      '<p>' + d.s + '</p><p class="vo-origem">' + d.o + ' <br>Fonte: ' + d.f + '.</p>' +
      '<div class="vo-pe"><button type="button" class="vo-bt cor" data-vai="1">' + (ultimo ? 'Ver resultado' : 'Próximo ditado') + SETA + '</button></div></div>';
    foca('#vo-veredito');
  }
  function resultado() {
    var c = notas.filter(Boolean).length;
    jogo.innerHTML = topo('Seu resultado') +
      '<p class="vo-ditado" id="vo-ditado" tabindex="-1">' + (c === 5 ? 'Cinco de cinco. A vó ia gostar.' : 'Você acertou ' + c + ' de 5.') + '</p>' +
      '<div class="vo-resp"><p>No app são 257 ditados, em rodadas de 10, com um desafio novo por dia.</p>' +
      '<div class="vo-pe"><a class="vo-bt cor" href="' + LOJA.replace(/&/g, '&amp;') + '"' + ABA + '>Continuar no app' + SETA + '</a>' +
      '<button type="button" class="vo-link" data-vai="0">Jogar de novo</button></div></div>';
    if (c >= 3) reage('gostou');
    foca('#vo-ditado');
  }
  jogo.addEventListener('click', function (e) {
    var op = e.target.closest('.vo-op'), vai = e.target.closest('[data-vai]');
    if (op && !op.disabled) return responde(+op.getAttribute('data-i'));
    if (!vai) return;
    if (vai.getAttribute('data-vai') === '0') { n = 0; notas = []; return pergunta(true); }
    n++;
    if (n < DITADOS.length) pergunta(true); else resultado();
  });
  pergunta(false);

  /* O Q da Quintal só se monta quando aparece na tela */
  var abre = document.querySelector('.abre');
  if (abre && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (v) {
      if (v[0].isIntersecting) { abre.classList.add('chegou'); io.disconnect(); }
    }, { threshold: .35 });
    io.observe(abre);
  } else if (abre) abre.classList.add('chegou');
})();
