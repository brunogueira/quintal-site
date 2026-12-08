/*
 * Modal de app da Quintal Apps.
 * Janela do app usada pela página inicial (abre por data-app="<id>" ou por /#<id>).
 * Resposta da pergunta de amostra compartilhada com o baralho da página (cfg.resposta e evento qm:resposta).
 *
 * Tudo cabe numa tela, sem rolagem:
 *   desktop e tablet largo (>= 900 px): grade de 3 colunas (identidade, sobre, mostra) na altura da janela;
 *   celular (< 900 px): folha de baixo de tela inteira, topo compacto e abas Jogar/Tela e Sobre.
 *   ajustar() mede o que foi montado e encaixa o texto (esconde o 2º parágrafo, corta o 1º em linhas inteiras
 *   e, em último caso, diminui um pouco as letras com data-aperto), contando também o estado já respondido.
 *
 * Uso:
 *   QModal.iniciar({ base: '', abertura: 'crescer' | 'cortina', ordem: [ids] });
 *   Qualquer elemento com data-app="<id>" abre o modal do app ao ser clicado.
 *   A URL ganha #<id>; abrir a página com #<id> já abre o modal.
 */
(function () {
  'use strict';

  var Q = window.QUINTAL;
  var APPS = Q.apps;
  var porId = {};
  APPS.forEach(function (a) { porId[a.id] = a; });

  var cfg = {
    base: '',
    abertura: 'crescer',
    ordem: APPS.map(function (a) { return a.id; }),
    origem: function (id) {
      var els = document.querySelectorAll('[data-app="' + id + '"]');
      for (var i = 0; i < els.length; i++) if (els[i].getClientRects().length) return els[i];
      return els[0] || null;
    },
    aoAbrir: null,
    aoFechar: null,
    resposta: null
  };

  var EASE = 'cubic-bezier(.2,.8,.2,1)';
  var EASE_SAI = 'cubic-bezier(.4,0,.2,1)';
  var EASE_CORTINA = 'cubic-bezier(.76,0,.24,1)';
  var LETRAS = 'ABCD';
  var MAX_APERTO = 4;

  var ICONE = {
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    esq: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    dir: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg>',
    ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    erro: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>',
    escudo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5.5c0 4.4-3 8.1-7 9.5-4-1.4-7-5.1-7-9.5V6z"/></svg>',
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.1"/></svg>',
    denovo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v4h4"/></svg>'
  };

  var dlg, fundo, painel, conteudo, cortina, veu, veuImg, btnAnt, btnProx, conta;
  var atual = null;
  var origemEl = null;
  var aberto = false;
  var animando = false;
  // Esc, X ou toque fora durante a animação de abrir/trocar: fecha assim que ela termina.
  var fecharPendente = false;

  var mqCel = matchMedia('(max-width: 899px)');
  var mqReduz = matchMedia('(prefers-reduced-motion: reduce)');
  function celular() { return mqCel.matches; }
  function reduz() { return mqReduz.matches; }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function vizinho(dir) {
    var i = cfg.ordem.indexOf(atual);
    var n = cfg.ordem.length;
    return porId[cfg.ordem[(i + dir + n) % n]];
  }

  function $(sel) { return conteudo.querySelector(sel); }

  /* ---------- Montagem ---------- */

  function construir() {
    dlg = document.createElement('dialog');
    dlg.className = 'qm';
    dlg.setAttribute('aria-labelledby', 'qm-nome');
    dlg.setAttribute('data-aba', 'mostra');
    dlg.innerHTML =
      '<div class="qm-fundo" data-fechar></div>' +
      '<article class="qm-painel">' +
        '<div class="qm-veu" aria-hidden="true"><img alt=""></div>' +
        '<div class="qm-alca" aria-hidden="true"></div>' +
        '<div class="qm-barra">' +
          '<p class="qm-conta" aria-hidden="true"></p>' +
          '<div class="qm-navs">' +
            '<button type="button" class="qm-bt qm-ant" aria-label="App anterior">' + ICONE.esq + '</button>' +
            '<button type="button" class="qm-bt qm-prox" aria-label="Próximo app">' + ICONE.dir + '</button>' +
            '<button type="button" class="qm-bt qm-x" aria-label="Fechar">' + ICONE.x + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="qm-conteudo"></div>' +
      '</article>' +
      '<div class="qm-cortina" aria-hidden="true"></div>';
    document.body.appendChild(dlg);

    fundo = dlg.querySelector('.qm-fundo');
    painel = dlg.querySelector('.qm-painel');
    conteudo = dlg.querySelector('.qm-conteudo');
    cortina = dlg.querySelector('.qm-cortina');
    veu = dlg.querySelector('.qm-veu');
    veuImg = veu.querySelector('img');
    btnAnt = dlg.querySelector('.qm-ant');
    btnProx = dlg.querySelector('.qm-prox');
    conta = dlg.querySelector('.qm-conta');

    dlg.addEventListener('cancel', function (e) { e.preventDefault(); fechar(); });
    fundo.addEventListener('click', function () { fechar(); });
    dlg.querySelector('.qm-x').addEventListener('click', function () { fechar(); });
    btnAnt.addEventListener('click', function () { trocar(-1); });
    btnProx.addEventListener('click', function () { trocar(1); });

    dlg.addEventListener('keydown', function (e) {
      if (e.altKey || e.metaKey || e.ctrlKey) return;
      var naAba = e.target.closest && e.target.closest('.qm-aba');
      if (naAba && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault();
        var outra = naAba.getAttribute('data-aba') === 'mostra' ? 'sobre' : 'mostra';
        mudarAba(outra, true);
        return;
      }
      if (e.key === 'ArrowLeft') { e.preventDefault(); trocar(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); trocar(1); }
    });

    conteudo.addEventListener('click', function (e) {
      var op = e.target.closest('.qm-op');
      if (op) { responder(op); return; }
      if (e.target.closest('.qm-denovo')) { recomecar(e.target.closest('.qm-amostra')); return; }
      var aba = e.target.closest('.qm-aba');
      if (aba) mudarAba(aba.getAttribute('data-aba'));
    });

    var pendente = 0;
    window.addEventListener('resize', function () {
      if (!aberto || pendente) return;
      pendente = requestAnimationFrame(function () { pendente = 0; ajustar(); });
    });
    var aoMudarModo = function () { if (aberto) { papeisDasAbas(); ajustar(); } };
    if (mqCel.addEventListener) mqCel.addEventListener('change', aoMudarModo);
    else if (mqCel.addListener) mqCel.addListener(aoMudarModo);

    gestos();
  }

  /* ---------- Conteúdo ---------- */

  function htmlAmostra(a) {
    var m = a.amostra;
    var ops = m.opcoes.map(function (o, i) {
      return '<button type="button" class="qm-op" data-i="' + i + '">' +
        '<span class="qm-letra" aria-hidden="true">' + LETRAS[i] + '</span>' +
        '<span class="qm-op-txt">' + esc(o) + '</span>' +
        '<span class="qm-marca" aria-hidden="true"></span></button>';
    }).join('');
    var tam = m.pergunta.length < 70 ? 'curta' : m.pergunta.length < 130 ? 'media' : 'longa';
    return '<div class="qm-cartao qm-amostra perg-' + tam + '">' +
      '<p class="qm-am-pergunta" id="qm-am-p">' + esc(m.pergunta) + '</p>' +
      '<div class="qm-am-espaco" aria-hidden="true"><p class="qm-am-dica">Escolha uma resposta</p></div>' +
      '<div class="qm-opcoes" role="group" aria-labelledby="qm-am-p">' + ops + '</div>' +
      '<div class="qm-resposta" aria-live="polite"></div>' +
      '</div>';
  }

  function render(a) {
    var quiz = !!a.amostra;
    var tipo = a.tipo === 'quiz' ? 'Quiz' : 'Calculadora';
    var palavra = Math.max.apply(null, a.nome.split(/\s+/).map(function (p) { return p.length; }));
    var h = '<div class="qm-grade ' + (quiz ? 'com-amostra' : 'com-tela') + (a.aviso ? ' com-aviso' : '') + '">';

    h += '<header class="qm-ident">' +
      '<img class="qm-icone" src="' + cfg.base + a.icone + '" alt="Ícone: ' + esc(a.nome) + '" width="112" height="112">' +
      '<div class="qm-ident-txt">' +
        '<p class="qm-tipo">' + tipo + ' <span aria-hidden="true">·</span> ' + esc(a.categoria) + '</p>' +
        '<h2 class="qm-nome" id="qm-nome" tabindex="-1" style="--pal:' + palavra + ';--len:' + a.nome.length + '">' + esc(a.nome) + '</h2>' +
        '<p class="qm-frase">' + esc(a.frase) + '</p>' +
      '</div>' +
    '</header>';

    h += '<p class="qm-resumo">' + esc(a.resumo) + '</p>';

    h += '<div class="qm-acoes">' +
      (a.play ? '<a class="qm-play" href="' + a.play + '" target="_blank" rel="noopener">' + ICONE.play + '<span>Baixar na Google Play</span></a>'
        : '<span class="qm-play qm-play-breve" role="note" aria-label="Google Play: em breve">' + ICONE.play + '<span>Google Play</span><em>em breve</em></span>') +
      '<a class="qm-priv" href="' + a.privacidade + '" target="_blank" rel="noopener">' + ICONE.escudo + '<span>Privacidade</span></a>' +
    '</div>';

    if (a.aviso) h += '<p class="qm-aviso">' + ICONE.info + '<span>' + esc(a.aviso) + '</span></p>';

    h += '<div class="qm-abas" role="tablist" aria-label="Partes da janela">' +
      '<span class="qm-abas-ind" aria-hidden="true"></span>' +
      '<button type="button" class="qm-aba" role="tab" id="qm-aba-mostra" aria-controls="qm-mostra" data-aba="mostra">' + (quiz ? 'Jogar' : 'Tela') + '</button>' +
      '<button type="button" class="qm-aba" role="tab" id="qm-aba-sobre" aria-controls="qm-sobre" data-aba="sobre">Sobre</button>' +
    '</div>';

    h += '<section class="qm-sobre" id="qm-sobre" aria-label="Sobre o app">' +
      '<h3 class="qm-h"><span class="qm-n">01</span>O que tem</h3>' +
      '<ul class="qm-destaques">' +
        a.destaques.map(function (d) { return '<li>' + ICONE.ok + '<span>' + esc(d) + '</span></li>'; }).join('') +
      '</ul>' +
      '<div class="qm-desc">' +
        '<h3 class="qm-h"><span class="qm-n">02</span>Sobre o app</h3>' +
        a.descricao.slice(0, 2).map(function (p, i) { return '<p class="qm-p' + (i + 1) + '">' + esc(p) + '</p>'; }).join('') +
      '</div>' +
    '</section>';

    h += '<section class="qm-mostra" id="qm-mostra" aria-label="' + (quiz ? 'Experimente uma pergunta' : 'Tela real do app') + '">' +
      '<h3 class="qm-h"><span class="qm-n">03</span>' + (quiz ? 'Experimente uma pergunta' : 'A tela do app') + '</h3>';
    if (quiz) h += htmlAmostra(a);
    else h += '<figure class="qm-tela"><img src="' + cfg.base + a.tela + '" alt="Tela real: ' + esc(a.nome) + '" decoding="async"></figure>';
    h += '</section>';

    h += '</div>';
    return h;
  }

  function preencher(a) {
    atual = a.id;
    conteudo.innerHTML = render(a);
    dlg.style.setProperty('--cor', a.cor);
    dlg.setAttribute('data-app-aberto', a.id);
    dlg.setAttribute('data-tipo', a.tipo);
    veuImg.src = cfg.base + a.icone;
    var i = cfg.ordem.indexOf(a.id);
    conta.innerHTML = '<b>' + String(i + 1).padStart(2, '0') + '</b><span>/' + cfg.ordem.length + '</span>';
    btnAnt.setAttribute('aria-label', 'App anterior: ' + vizinho(-1).nome);
    btnProx.setAttribute('aria-label', 'Próximo app: ' + vizinho(1).nome);
    papeisDasAbas();
    var ja = a.amostra && cfg.resposta ? cfg.resposta(a.id) : null;
    if (ja != null) {
      var b = conteudo.querySelector('.qm-op[data-i="' + ja + '"]');
      if (b) responder(b, true);
    }
    if (dlg.open) ajustar();
  }

  /* ---------- Abas (só no celular) ---------- */

  function papeisDasAbas() {
    var aba = dlg.getAttribute('data-aba') || 'mostra';
    var cel = celular();
    ['mostra', 'sobre'].forEach(function (n) {
      var b = $('#qm-aba-' + n), p = $('#qm-' + n);
      if (!b || !p) return;
      var sel = n === aba;
      b.setAttribute('aria-selected', String(sel));
      b.tabIndex = sel ? 0 : -1;
      if (cel) { p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', 'qm-aba-' + n); }
      else { p.removeAttribute('role'); p.removeAttribute('aria-labelledby'); }
    });
  }

  function mudarAba(nome, foco) {
    if (dlg.getAttribute('data-aba') === nome) { if (foco) $('#qm-aba-' + nome).focus(); return; }
    dlg.setAttribute('data-aba', nome);
    papeisDasAbas();
    if (foco) $('#qm-aba-' + nome).focus();
    if (reduz()) return;
    var dx = nome === 'sobre' ? 1 : -1;
    var els = nome === 'sobre' ? ['.qm-resumo', '.qm-sobre', '.qm-aviso'] : ['.qm-mostra'];
    els.forEach(function (s, k) {
      var el = $(s);
      if (el) el.animate([{ opacity: 0, transform: 'translateX(' + (dx * 18) + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: k * 30, easing: EASE, fill: 'backwards' });
    });
  }

  /* ---------- Encaixe sem rolagem ---------- */

  function transborda(el) {
    if (!el || !el.getClientRects().length) return false;
    return el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1;
  }

  function encaixaDescricao(cel) {
    var sobre = $('.qm-sobre'), bloco = $('.qm-desc'), p1 = $('.qm-p1'), p2 = $('.qm-p2');
    if (!sobre || !p1) return;
    bloco.hidden = false;
    p1.classList.remove('qm-cortado');
    p1.style.webkitLineClamp = '';
    if (p2) p2.hidden = !!cel;
    if (!transborda(sobre)) return;
    if (p2 && !p2.hidden) { p2.hidden = true; if (!transborda(sobre)) return; }
    var lh = parseFloat(getComputedStyle(p1).lineHeight) || 22;
    var sobra = sobre.scrollHeight - sobre.clientHeight;
    var linhas = Math.floor((p1.offsetHeight - sobra - 1) / lh);
    if (linhas >= 2) {
      p1.classList.add('qm-cortado');
      p1.style.webkitLineClamp = String(linhas);
      if (!transborda(sobre)) return;
      p1.style.webkitLineClamp = String(linhas - 1);
      if (linhas - 1 >= 2 && !transborda(sobre)) return;
    }
    p1.classList.remove('qm-cortado');
    p1.style.webkitLineClamp = '';
    bloco.hidden = true;
  }

  /* No desktop o nome usa a largura da coluna: a palavra mais longa cabe numa linha e o nome em até 2 */
  var regua = null;
  function encaixaNome(cel) {
    var nome = $('.qm-nome');
    if (!nome) return;
    nome.style.fontSize = '';
    if (cel) return;
    var cs = getComputedStyle(nome);
    var teto = parseFloat(cs.fontSize);
    var largura = nome.clientWidth;
    if (!regua) {
      regua = document.createElement('span');
      regua.setAttribute('aria-hidden', 'true');
      regua.style.cssText = 'position:absolute;left:-9999px;top:0;white-space:nowrap;visibility:hidden;';
    }
    nome.parentNode.appendChild(regua);
    regua.style.font = cs.fontWeight + ' 100px ' + cs.fontFamily;
    regua.style.letterSpacing = (parseFloat(cs.letterSpacing) / teto * 100) + 'px';
    var maior = 0;
    nome.textContent.split(/\s+/).forEach(function (p) { regua.textContent = p; maior = Math.max(maior, regua.getBoundingClientRect().width); });
    regua.remove();
    var tam = Math.min(teto, Math.floor(largura / maior * 100 * 0.97));
    var lh = parseFloat(cs.lineHeight) / teto;
    nome.style.fontSize = tam + 'px';
    for (var i = 0; i < 12 && nome.offsetHeight > tam * lh * 2 + tam * 0.32 + 2; i++) {
      tam = Math.floor(tam * 0.94);
      nome.style.fontSize = tam + 'px';
    }
  }

  function cabeAgora() {
    return !transborda($('.qm-grade')) && !transborda($('.qm-mostra')) && !transborda($('.qm-cartao')) && !transborda($('.qm-sobre'));
  }

  function ajustar() {
    if (!dlg || !dlg.open || !$('.qm-grade')) return;
    var cel = celular();
    var abaOrig = dlg.getAttribute('data-aba');
    var sec = $('.qm-amostra');
    var simula = sec && !sec.classList.contains('respondida');
    var m = atual && porId[atual].amostra;
    var pior = null;
    if (simula && m) {
      m.opcoes.forEach(function (o, i) { if (i !== m.certa && (pior == null || o.length > m.opcoes[pior].length)) pior = i; });
    }
    for (var n = 0; n <= MAX_APERTO; n++) {
      if (n) dlg.setAttribute('data-aperto', String(n)); else dlg.removeAttribute('data-aperto');
      var ok = true;
      encaixaNome(cel);
      if (cel) dlg.setAttribute('data-aba', 'sobre');
      encaixaDescricao(cel);
      if (!cabeAgora()) ok = false;
      if (cel) dlg.setAttribute('data-aba', 'mostra');
      if (ok && !cabeAgora()) ok = false;
      if (ok && simula && pior != null) {
        aplicaResposta(sec, pior);
        if (!cabeAgora()) ok = false;
        limpaResposta(sec);
      }
      if (ok) break;
    }
    dlg.setAttribute('data-aba', abaOrig);
  }

  /* ---------- Pergunta de amostra ---------- */

  function aplicaResposta(sec, i) {
    var m = porId[atual].amostra;
    var ok = i === m.certa;
    sec.classList.add('respondida', ok ? 'acertou' : 'errou');
    sec.querySelectorAll('.qm-op').forEach(function (b, j) {
      b.setAttribute('aria-disabled', 'true');
      if (j === m.certa) { b.classList.add('certa'); b.querySelector('.qm-marca').innerHTML = ICONE.ok; }
      else if (j === i) { b.classList.add('errada'); b.querySelector('.qm-marca').innerHTML = ICONE.erro; }
      else { b.classList.add('apagada'); b.tabIndex = -1; }
    });
    sec.querySelector('.qm-resposta').innerHTML = '<div class="qm-resp-in">' +
      '<div class="qm-resp-topo">' +
        '<p class="qm-veredito">' + (ok ? 'Acertou!' : 'Não foi dessa vez.') +
          '<span class="qm-sr"> A resposta é ' + LETRAS[m.certa] + ', ' + esc(m.opcoes[m.certa]) + '.</span></p>' +
        '<button type="button" class="qm-denovo" aria-label="Responder de novo">' + ICONE.denovo + '<span>De novo</span></button>' +
      '</div>' +
      '<p class="qm-expl">' + esc(m.explicacao) + '</p>' +
      '<p class="qm-fonte"><span>Fonte</span>' + esc(m.fonte) + '</p>' +
      '</div>';
  }

  function limpaResposta(sec) {
    sec.querySelector('.qm-resposta').innerHTML = '';
    sec.classList.remove('respondida', 'acertou', 'errou', 'sem-anim');
    sec.querySelectorAll('.qm-op').forEach(function (b) {
      b.removeAttribute('aria-disabled');
      b.removeAttribute('tabindex');
      b.classList.remove('certa', 'errada', 'apagada');
      b.querySelector('.qm-marca').innerHTML = '';
    });
  }

  function medidas(b) {
    var cs = getComputedStyle(b);
    return { height: b.offsetHeight + 'px', minHeight: cs.minHeight, paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, marginTop: cs.marginTop, opacity: cs.opacity };
  }
  var RECOLHIDO = { height: '0px', minHeight: '0px', paddingTop: '0px', paddingBottom: '0px', marginTop: '0px', opacity: 0 };

  function responder(btn, silencioso) {
    var sec = btn.closest('.qm-amostra');
    if (sec.classList.contains('respondida')) return;
    var m = porId[atual].amostra;
    var i = +btn.getAttribute('data-i');
    var anim = !silencioso && !reduz();
    var apagar = [], antes = [];
    if (anim) {
      sec.querySelectorAll('.qm-op').forEach(function (b, j) {
        if (j !== m.certa && j !== i) { apagar.push(b); antes.push(medidas(b)); }
      });
    }
    aplicaResposta(sec, i);
    if (silencioso) sec.classList.add('sem-anim');
    else document.dispatchEvent(new CustomEvent('qm:resposta', { detail: { id: atual, i: i } }));
    if (!anim) return;
    var r = sec.querySelector('.qm-resposta');
    var alt = r.offsetHeight;
    apagar.forEach(function (b, k) {
      var de = Object.assign({}, antes[k], { visibility: 'visible' });
      b.animate([de, { opacity: 0.35, offset: 0.3 }, Object.assign({ visibility: 'visible' }, RECOLHIDO)], { duration: 520, easing: EASE });
    });
    r.animate([{ height: '0px' }, { height: alt + 'px' }], { duration: 520, easing: EASE });
    r.firstChild.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 440, delay: 180, easing: EASE, fill: 'backwards' });
  }

  function recomecar(sec) {
    var r = sec.querySelector('.qm-resposta');
    var apagadas = [].slice.call(sec.querySelectorAll('.qm-op.apagada'));
    var alt = r.offsetHeight;
    var conteudoResp = r.innerHTML;
    limpaResposta(sec);
    var primeira = sec.querySelector('.qm-op');
    if (reduz()) { primeira.focus({ preventScroll: true }); return; }
    var fim = apagadas.map(medidas);
    r.innerHTML = conteudoResp;
    apagadas.forEach(function (b, k) {
      b.animate([RECOLHIDO, fim[k]], { duration: 420, easing: EASE });
    });
    var ar = r.animate([{ height: alt + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 420, easing: EASE, fill: 'forwards' });
    ar.finished.then(function () { r.innerHTML = ''; ar.cancel(); }, function () {});
    primeira.focus({ preventScroll: true });
  }

  /* ---------- Animações ---------- */

  function anima(el, quadros, opcoes) {
    if (reduz()) opcoes = Object.assign({}, opcoes, { duration: Math.min(opcoes.duration, 160), delay: 0 });
    return el.animate(quadros, opcoes);
  }

  function raio(el) {
    var r = parseFloat(getComputedStyle(el).borderTopLeftRadius);
    return isNaN(r) ? 20 : r;
  }

  function alvo(el) {
    if (!el) return null;
    return el.querySelector('[data-origem]') || el;
  }

  function origemVisivel(el) {
    el = alvo(el);
    if (!el || !el.getClientRects().length) return null;
    var r = el.getBoundingClientRect();
    if (r.width < 4 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return null;
    return r;
  }

  function quadrosCrescer(el) {
    var r = origemVisivel(el);
    if (!r) return null;
    var p = painel.getBoundingClientRect();
    var dx = (r.left + r.width / 2) - (p.left + p.width / 2);
    var dy = (r.top + r.height / 2) - (p.top + p.height / 2);
    var ix = Math.max(0, (p.width - r.width) / 2);
    var iy = Math.max(0, (p.height - r.height) / 2);
    var ri = raio(alvo(el)), rf = raio(painel);
    return {
      painel: [
        { transform: 'translate(' + dx + 'px,' + dy + 'px)', clipPath: 'inset(' + iy + 'px ' + ix + 'px round ' + ri + 'px)' },
        { transform: 'translate(0,0)', clipPath: 'inset(0px 0px round ' + rf + 'px)' }
      ],
      tam: Math.min(r.width, r.height)
    };
  }

  function entrar() {
    var efeitos = [];
    efeitos.push(anima(fundo, [{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: 'ease-out' }));

    if (reduz()) {
      efeitos.push(anima(painel, [{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' }));
      return Promise.all(efeitos.map(function (a) { return a.finished; }));
    }

    if (celular()) {
      efeitos.push(painel.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], { duration: 520, easing: EASE }));
      efeitos.push(conteudo.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 400, easing: 'ease-out' }));
    } else if (!quadrosCrescer(origemEl)) {
      painel.style.visibility = 'hidden';
      var sobe = cortina.animate([
        { transform: 'scaleY(0)', transformOrigin: '50% 100%' },
        { transform: 'scaleY(1)', transformOrigin: '50% 100%' }
      ], { duration: 420, easing: EASE_CORTINA, fill: 'forwards' });
      return sobe.finished.then(function () {
        painel.style.visibility = '';
        dlg.querySelector('.qm-nome').focus({ preventScroll: true });
        var sai = cortina.animate([
          { transform: 'scaleY(1)', transformOrigin: '50% 0%' },
          { transform: 'scaleY(0)', transformOrigin: '50% 0%' }
        ], { duration: 560, easing: EASE_CORTINA, fill: 'forwards' });
        var c = conteudo.animate([{ opacity: 0, transform: 'translateY(40px)' }, { opacity: 1, transform: 'none' }], { duration: 620, delay: 80, easing: EASE, fill: 'backwards' });
        return Promise.all([sai.finished, c.finished]).then(function () { sai.cancel(); });
      });
    } else {
      var q = quadrosCrescer(origemEl);
      if (q) {
        veu.style.setProperty('--tam', q.tam + 'px');
        efeitos.push(painel.animate(q.painel, { duration: 620, easing: EASE }));
        efeitos.push(veu.animate([{ opacity: 1 }, { opacity: 1, offset: 0.28 }, { opacity: 0 }], { duration: 620, easing: 'ease-out' }));
        efeitos.push(veuImg.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.5)', opacity: 0 }], { duration: 360, easing: EASE, fill: 'forwards' }));
        efeitos.push(conteudo.animate([{ transform: 'translateY(18px)' }, { transform: 'none' }], { duration: 620, easing: EASE }));
      } else {
        efeitos.push(painel.animate([{ opacity: 0, transform: 'translateY(24px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 480, easing: EASE }));
      }
    }
    return Promise.all(efeitos.map(function (a) { return a.finished; }));
  }

  function sair(deArrasto) {
    var efeitos = [];
    efeitos.push(anima(fundo, [{ opacity: getComputedStyle(fundo).opacity }, { opacity: 0 }], { duration: 300, easing: 'ease-in', fill: 'forwards' }));

    if (reduz()) {
      efeitos.push(anima(painel, [{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'ease-in', fill: 'forwards' }));
      return Promise.all(efeitos.map(function (a) { return a.finished; }));
    }

    if (celular()) {
      var de = deArrasto ? painel.style.transform || 'translateY(0)' : 'translateY(0)';
      painel.style.transform = '';
      efeitos.push(painel.animate([{ transform: de }, { transform: 'translateY(100%)' }], { duration: deArrasto ? 260 : 360, easing: 'cubic-bezier(.3,0,.8,.15)', fill: 'forwards' }));
    } else if (!quadrosCrescer(origemEl)) {
      var desce = cortina.animate([
        { transform: 'scaleY(0)', transformOrigin: '50% 0%' },
        { transform: 'scaleY(1)', transformOrigin: '50% 0%' }
      ], { duration: 420, easing: EASE_CORTINA, fill: 'forwards' });
      return desce.finished.then(function () {
        painel.style.visibility = 'hidden';
        fundo.style.opacity = '0';
        var sai = cortina.animate([
          { transform: 'scaleY(1)', transformOrigin: '50% 100%' },
          { transform: 'scaleY(0)', transformOrigin: '50% 100%' }
        ], { duration: 520, easing: EASE_CORTINA, fill: 'forwards' });
        return sai.finished.then(function () { desce.cancel(); sai.cancel(); });
      });
    } else {
      var q = quadrosCrescer(origemEl);
      if (q) {
        veu.style.setProperty('--tam', q.tam + 'px');
        efeitos.push(painel.animate(q.painel.slice().reverse(), { duration: 480, easing: 'cubic-bezier(.4,0,.1,1)', fill: 'forwards' }));
        efeitos.push(veu.animate([{ opacity: 0 }, { opacity: 1, offset: 0.55 }, { opacity: 1 }], { duration: 480, easing: 'ease-in', fill: 'forwards' }));
        efeitos.push(veuImg.animate([{ opacity: 0, transform: 'scale(1.3)' }, { opacity: 0, offset: 0.4 }, { opacity: 1, transform: 'scale(1)' }], { duration: 480, easing: EASE, fill: 'forwards' }));
      } else {
        efeitos.push(painel.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(16px) scale(.98)' }], { duration: 260, easing: EASE_SAI, fill: 'forwards' }));
      }
    }
    return Promise.all(efeitos.map(function (a) { return a.finished; }));
  }

  /* ---------- Abrir, fechar, trocar ---------- */

  function abrir(id, el) {
    var a = porId[id];
    if (!a || animando) return;
    if (aberto) { if (id !== atual) irPara(id, 0); return; }
    origemEl = el || cfg.origem(id);
    dlg.setAttribute('data-aba', 'mostra');
    preencher(a);
    aberto = true;
    animando = true;
    fecharPendente = false;
    document.documentElement.classList.add('qm-aberto');
    dlg.showModal();
    ajustar();
    painel.style.transform = '';
    if (origemEl && !celular() && origemVisivel(origemEl)) alvo(origemEl).classList.add('qm-origem');
    trocarHash(id);
    var titulo = dlg.querySelector('.qm-nome');
    titulo.focus({ preventScroll: true });
    if (cfg.aoAbrir) cfg.aoAbrir(a);
    entrar().catch(function () {}).then(fimDaAnimacao);
  }

  function fimDaAnimacao() {
    animando = false;
    if (fecharPendente) { fecharPendente = false; fechar(); }
  }

  function fechar(deArrasto) {
    if (aberto && animando) { fecharPendente = true; return; }
    if (!aberto || animando) return;
    animando = true;
    var el = (origemEl && origemEl.getAttribute && origemEl.getAttribute('data-app') === atual) ? origemEl : (cfg.origem(atual) || origemEl);
    origemEl = el;
    sair(deArrasto).catch(function () {}).then(function () {
      dlg.close();
      dlg.getAnimations({ subtree: true }).forEach(function (an) { an.cancel(); });
      painel.style.transform = '';
      painel.style.visibility = '';
      fundo.style.opacity = '';
      document.documentElement.classList.remove('qm-aberto');
      document.querySelectorAll('.qm-origem').forEach(function (o) { o.classList.remove('qm-origem'); });
      aberto = false;
      animando = false;
      fecharPendente = false;
      var id = atual;
      trocarHash(null);
      if (el && el.focus) el.focus({ preventScroll: true });
      if (cfg.aoFechar) cfg.aoFechar(porId[id]);
    });
  }

  function irPara(id, dir) {
    var a = porId[id];
    animando = true;
    var dx = dir === 0 ? 0 : (dir > 0 ? -1 : 1);
    var saiQ = [{ opacity: 1, transform: conteudo.style.transform || 'none' }, { opacity: 0, transform: 'translateX(' + (dx * 40) + 'px)' }];
    conteudo.style.transform = '';
    anima(conteudo, saiQ, { duration: 160, easing: EASE_SAI, fill: 'forwards' }).finished.then(function () {
      document.querySelectorAll('.qm-origem').forEach(function (o) { o.classList.remove('qm-origem'); });
      preencher(a);
      origemEl = cfg.origem(id);
      if (origemEl && !celular() && origemVisivel(origemEl)) alvo(origemEl).classList.add('qm-origem');
      trocarHash(id);
      conteudo.getAnimations().forEach(function (an) { an.cancel(); });
      dlg.querySelector('.qm-nome').focus({ preventScroll: true });
      if (cfg.aoAbrir) cfg.aoAbrir(a);
      return anima(conteudo, [{ opacity: 0, transform: 'translateX(' + (-dx * 48) + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: EASE }).finished;
    }).catch(function () {}).then(fimDaAnimacao);
  }

  function trocar(dir) {
    if (!aberto || animando) return;
    irPara(vizinho(dir).id, dir);
  }

  function trocarHash(id) {
    var url = location.pathname + location.search + (id ? '#' + id : '');
    try { history.replaceState(null, '', url); } catch (e) {}
  }

  /* ---------- Gestos da folha de baixo ---------- */

  function gestos() {
    var t = null;
    painel.addEventListener('touchstart', function (e) {
      if (!celular() || animando || e.touches.length > 1) { t = null; return; }
      var p = e.touches[0];
      t = { x: p.clientX, y: p.clientY, t: performance.now(), modo: null, dx: 0, dy: 0 };
    }, { passive: true });

    painel.addEventListener('touchmove', function (e) {
      if (!t) return;
      var p = e.touches[0];
      var dx = p.clientX - t.x, dy = p.clientY - t.y;
      if (!t.modo) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (dy > 0 && Math.abs(dy) > Math.abs(dx)) t.modo = 'arrasta';
        else if (Math.abs(dx) > Math.abs(dy) * 1.5) t.modo = 'lado';
        else t.modo = 'nada';
      }
      if (t.modo === 'arrasta') {
        e.preventDefault();
        t.dy = Math.max(0, dy);
        painel.style.transform = 'translateY(' + t.dy + 'px)';
        fundo.style.opacity = String(Math.max(0, 1 - t.dy / painel.offsetHeight));
      } else if (t.modo === 'lado') {
        e.preventDefault();
        t.dx = dx;
        conteudo.style.transform = 'translateX(' + (dx * 0.4) + 'px)';
      }
    }, { passive: false });

    function soltar() {
      if (!t) return;
      var dt = Math.max(1, performance.now() - t.t);
      if (t.modo === 'arrasta') {
        if (t.dy > 120 || t.dy / dt > 0.55) { fundo.style.opacity = ''; fechar(true); }
        else {
          var de = painel.style.transform;
          painel.style.transform = '';
          fundo.style.opacity = '';
          painel.animate([{ transform: de }, { transform: 'translateY(0)' }], { duration: 320, easing: EASE });
        }
      } else if (t.modo === 'lado') {
        if (Math.abs(t.dx) > 70) trocar(t.dx < 0 ? 1 : -1);
        else {
          var d = conteudo.style.transform;
          conteudo.style.transform = '';
          conteudo.animate([{ transform: d }, { transform: 'none' }], { duration: 280, easing: EASE });
        }
      }
      t = null;
    }
    painel.addEventListener('touchend', soltar);
    painel.addEventListener('touchcancel', soltar);
  }

  /* ---------- Início ---------- */

  function hashAtual() {
    var id = decodeURIComponent(location.hash.slice(1));
    return porId[id] ? id : null;
  }

  function iniciar(opcoes) {
    Object.assign(cfg, opcoes || {});
    construir();

    document.addEventListener('click', function (e) {
      var el = e.target.closest('[data-app]');
      if (!el || dlg.contains(el)) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
      e.preventDefault();
      abrir(el.getAttribute('data-app'), el);
    });

    window.addEventListener('hashchange', function () {
      var id = hashAtual();
      if (id && id !== atual) abrir(id);
      else if (id && !aberto) abrir(id);
    });

    var inicial = hashAtual();
    if (inicial) requestAnimationFrame(function () { abrir(inicial); });
  }

  window.QModal = {
    iniciar: iniciar,
    abrir: abrir,
    fechar: fechar,
    aberto: function () { return aberto; },
    app: function (id) { return porId[id]; }
  };
})();
