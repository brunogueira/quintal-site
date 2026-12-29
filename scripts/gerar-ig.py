#!/usr/bin/env python3
"""Gera as páginas de bio do Instagram a partir de assets/dados.js:
  ig/index.html                 perfil @quintalapps, com todos os apps
  ja-dizia-a-vo/ig/index.html   perfil @jadiziaavo, com o quiz em destaque

Rodar na raiz do site:  python3 scripts/gerar-ig.py
Rode de novo sempre que um app entrar, sair ou mudar de nome em dados.js.
"""
import html
import json
from pathlib import Path
from urllib.parse import quote

RAIZ = Path(__file__).resolve().parent.parent
txt = (RAIZ / "assets/dados.js").read_text(encoding="utf-8")
D = json.loads(txt[txt.index("{"): txt.rindex("}") + 1])

REF = quote("utm_source=instagram&utm_medium=social&utm_campaign=bio")
DEV = "https://play.google.com/store/apps/developer?id=Quintal+Apps"
EMAIL = "quintalapps@gmail.com"
e = html.escape


def play(url):
    return f"{url}&referrer={REF}" if url else None


blocos = []
for cat in D["categorias"]:
    apps = [a for a in D["apps"] if a["categoria"] == cat["nome"] and a.get("play")]
    if not apps:
        continue
    itens = "\n".join(
        f'''        <li><a class="app" href="{e(play(a["play"]))}">
          <img src="../{e(a["icone"])}" alt="" width="52" height="52" loading="lazy">
          <span><strong>{e(a["nome"])}</strong><small>{e(a["frase"])}</small></span>
          <svg class="seta" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
        </a></li>''' for a in apps)
    blocos.append(f'''    <section class="cat" id="{e(cat["id"])}" aria-labelledby="t-{e(cat["id"])}">
      <h2 id="t-{e(cat["id"])}">{e(cat["nome"])}</h2>
      <ul>
{itens}
      </ul>
    </section>''')

chips = "\n".join(f'      <a href="#{e(c["id"])}">{e(c["nome"])}</a>' for c in D["categorias"])
total = sum(1 for a in D["apps"] if a.get("play"))

# Os dois apps em evidência no topo. Continuam também na lista da categoria.
PLAY_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.8v16.4a.8.8 0 0 0 1.2.7l13.4-8.2a.8.8 0 0 0 0-1.4L7.2 3.1A.8.8 0 0 0 6 3.8z"/></svg>'
por_id = {a["id"]: a for a in D["apps"]}
vo, mito = por_id["ja-dizia-a-vo"], por_id["mito-ou-verdade"]
destaques = f'''  <section class="destaques" aria-label="Apps em destaque">
    <div class="dq dq-mito">
      <img class="dq-breno" src="../assets/mito/breno-230.webp" alt="" width="230" height="400">
      <span class="dq-app"><img src="../assets/icones/mito-ou-verdade.png" alt="" width="40" height="40">Mito ou Verdade</span>
      <fieldset>
        <legend>A Lua brilha no céu com luz própria.</legend>
        <input type="radio" name="lua" id="lua-mito"><label for="lua-mito">Mito</label>
        <input type="radio" name="lua" id="lua-verdade"><label for="lua-verdade">Verdade</label>
        <p class="dq-resp" role="status"><b class="acertou">Acertou, é mito.</b><b class="errou">Quase. É mito.</b> <span>O luar é luz do Sol refletida pela Lua.</span></p>
      </fieldset>
      <a class="dq-baixar" href="{e(play(mito["play"]))}" aria-label="Baixar grátis o Mito ou Verdade na Google Play">{PLAY_SVG}Baixar grátis</a>
      <img class="dq-turma" src="../assets/mito/turma-900.webp" alt="" width="900" height="600">
    </div>
    <a class="dq dq-vo" href="{e(play(vo["play"]))}">
      <span class="dq-txt">
        <span class="dq-app"><img src="../assets/icones/ja-dizia-a-vo.png" alt="" width="40" height="40">Já Dizia a Vó</span>
        <strong>Você sabe o final?</strong>
        <small>Complete os ditados que a vó sempre dizia.</small>
        <span class="dq-baixar">{PLAY_SVG}Baixar grátis</span>
      </span>
      <img class="dq-arte" src="../assets/vo/familia-900.webp" alt="" width="900" height="840">
    </a>
  </section>'''

pagina = f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<!-- Gerado por scripts/gerar-ig.py a partir de assets/dados.js. Não edite à mão. -->
<!-- Página de links da bio do Instagram: fora do índice (noindex) e sem link no resto do site.
     Os links da Google Play levam utm_source=instagram no referrer, que a Play Console mostra em Aquisição de usuários. -->
<title>Quintal Apps: nossos apps</title>
<meta name="description" content="Apps brasileiros, simples e gratuitos para Android. Todos na Google Play.">
<meta name="robots" content="noindex">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#f5f5f7" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#000000" media="(prefers-color-scheme: dark)">
<link rel="icon" href="../assets/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="../apple-touch-icon.png">
<script src="../assets/tema.js"></script>
<style>
:root {{
  --bg: #F5F5F7; --sup: #FFFFFF; --sup2: #EEEEF1; --texto: #15161A; --texto2: #6B6C72;
  --linha: rgba(21,22,26,.1); --tinta: #15161A; --tinta-txt: #FFFFFF; --laranja: #E8590C;
  --ease: cubic-bezier(.23,1,.32,1); color-scheme: light;
}}
:root[data-theme="dark"] {{
  --bg: #000000; --sup: #17171A; --sup2: #222226; --texto: #F2F2F4; --texto2: #9C9CA3;
  --linha: rgba(255,255,255,.12); --tinta: #F2F2F4; --tinta-txt: #15161A; --laranja: #FF6A1F; color-scheme: dark;
}}
@media (prefers-color-scheme: dark) {{
  :root:not([data-theme="light"]) {{
    --bg: #000000; --sup: #17171A; --sup2: #222226; --texto: #F2F2F4; --texto2: #9C9CA3;
    --linha: rgba(255,255,255,.12); --tinta: #F2F2F4; --tinta-txt: #15161A; --laranja: #FF6A1F; color-scheme: dark;
  }}
}}
* {{ box-sizing: border-box; }}
html {{ -webkit-text-size-adjust: 100%; scroll-behavior: smooth; background: var(--bg); }}
body {{ margin: 0; background: var(--bg); color: var(--texto); font: 17px/1.4 -apple-system, "SF Pro Text", "Inter", system-ui, sans-serif; -webkit-font-smoothing: antialiased; }}
a {{ color: inherit; text-decoration: none; -webkit-tap-highlight-color: transparent; }}
img {{ display: block; }}
:focus-visible {{ outline: 3px solid var(--texto); outline-offset: 3px; border-radius: 8px; }}
.pg {{ width: min(480px, 100%); margin: 0 auto; padding: 0 16px calc(32px + env(safe-area-inset-bottom)); }}

.topo {{ display: flex; flex-direction: column; align-items: center; text-align: center; padding: 40px 8px 8px; }}
.avatar {{ width: 92px; height: 92px; border-radius: 50%; background: #FFFFFF; box-shadow: 0 0 0 1px var(--linha), 0 10px 24px -14px rgba(0,0,0,.35); }}
.topo h1 {{ margin: 16px 0 4px; font-size: 26px; line-height: 1.1; letter-spacing: -.02em; font-weight: 700; }}
.topo p {{ margin: 0; color: var(--texto2); max-width: 30ch; }}
.icones {{ display: flex; gap: 4px; list-style: none; margin: 10px 0 0; padding: 0; }}
.icones a {{ display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; }}
.icones svg {{ width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; }}
.icones .cheio {{ fill: currentColor; stroke: none; }}

.todos {{ display: flex; align-items: center; gap: 14px; margin-top: 20px; min-height: 68px; padding: 12px 18px; border-radius: 18px; background: var(--tinta); color: var(--tinta-txt); }}
.todos > svg {{ width: 24px; height: 24px; flex: none; fill: currentColor; }}
.todos span {{ display: flex; flex-direction: column; line-height: 1.2; flex: 1; }}
.todos strong {{ font-size: 17px; font-weight: 650; }}
.todos small {{ font-size: 13px; opacity: .75; }}
.todos .q {{ width: 8px; height: 8px; border-radius: 2px; background: var(--laranja); flex: none; }}

.chips {{ display: flex; gap: 8px; margin: 24px -16px 0; padding: 0 16px 4px; overflow-x: auto; scrollbar-width: none; }}
.chips::-webkit-scrollbar {{ display: none; }}
.chips a {{ flex: none; display: inline-flex; align-items: center; min-height: 36px; padding: 0 14px; border-radius: 999px; background: var(--sup); box-shadow: inset 0 0 0 1px var(--linha); font-size: 14px; font-weight: 600; }}

.cat {{ margin-top: 28px; scroll-margin-top: 16px; }}
.cat h2 {{ margin: 0 4px 10px; font-size: 13px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--texto2); }}
.cat ul {{ list-style: none; margin: 0; padding: 0; border-radius: 18px; background: var(--sup); box-shadow: inset 0 0 0 1px var(--linha); overflow: hidden; }}
.cat li + li .app {{ border-top: 1px solid var(--linha); }}
.app {{ display: flex; align-items: center; gap: 14px; min-height: 72px; padding: 10px 14px; margin-left: 0; }}
.app img {{ width: 52px; height: 52px; border-radius: 22.5%; flex: none; box-shadow: 0 0 0 1px var(--linha); }}
.app span {{ display: flex; flex-direction: column; min-width: 0; flex: 1; line-height: 1.25; }}
.app strong {{ font-size: 16px; font-weight: 650; }}
.app small {{ font-size: 14px; color: var(--texto2); }}
.seta {{ width: 18px; height: 18px; flex: none; fill: none; stroke: var(--texto2); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }}

.irma {{ display: flex; align-items: center; gap: 14px; margin-top: 28px; min-height: 72px; padding: 10px 14px; border-radius: 18px; background: var(--sup); box-shadow: inset 0 0 0 1px var(--linha); }}
.irma img {{ width: 52px; height: 52px; border-radius: 22.5%; flex: none; box-shadow: 0 0 0 1px var(--linha); }}
.irma span {{ display: flex; flex-direction: column; flex: 1; line-height: 1.25; }}
.irma strong {{ font-size: 16px; font-weight: 650; }}
.irma small {{ font-size: 14px; color: var(--texto2); }}

.pe {{ display: flex; flex-direction: column; align-items: center; gap: 2px; margin-top: 32px; color: var(--texto2); font-size: 14px; }}
.pe .marca {{ display: inline-flex; align-items: center; min-height: 44px; }}
.pe .marca img {{ height: 16px; width: auto; }}
.pe nav {{ display: flex; gap: 18px; }}
.pe nav a {{ display: inline-flex; align-items: center; min-height: 44px; }}
.logo-escuro {{ display: none; }}
:root[data-theme="dark"] .logo-claro {{ display: none; }}
:root[data-theme="dark"] .logo-escuro {{ display: block; }}
@media (prefers-color-scheme: dark) {{
  :root:not([data-theme="light"]) .logo-claro {{ display: none; }}
  :root:not([data-theme="light"]) .logo-escuro {{ display: block; }}
}}

@media (hover: hover) and (pointer: fine) {{
  .app:hover, .irma:hover {{ background: var(--sup2); }}
  .chips a:hover {{ background: var(--sup2); }}
  .icones a:hover {{ background: var(--sup2); }}
}}
@media (prefers-reduced-motion: no-preference) {{
  .app, .irma, .todos, .chips a {{ transition: transform .16s var(--ease), background-color .16s; }}
  .app:active, .irma:active, .todos:active, .chips a:active {{ transform: scale(.97); }}
}}
  .destaques {{ display: grid; gap: 12px; margin-top: 24px; }}
  .dq {{ position: relative; display: block; overflow: hidden; border-radius: 24px; padding: 18px; color: #fff; text-decoration: none; }}
  .dq-vo {{ background: #A0547A; min-height: 252px; }}
  .dq-mito {{ background: #5B2A86; }}
  .dq-txt {{ position: relative; z-index: 1; display: flex; flex-direction: column; align-items: flex-start; width: 52%; min-height: 216px; }}
  .dq-app {{ display: flex; align-items: center; gap: 10px; font-size: 15px; font-weight: 600; white-space: nowrap; }}
  .dq-app img {{ flex: none; border-radius: 22.5%; }}
  .dq strong, .dq legend {{ font-size: clamp(24px, 7.2vw, 30px); line-height: 1.1; font-weight: 700; letter-spacing: -.02em; text-wrap: balance; }}
  .dq strong {{ margin-top: 16px; }}
  .dq small {{ margin: 8px 0 16px; font-size: 15px; line-height: 1.35; }}
  .dq-baixar {{ display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 48px; padding: 0 18px; border-radius: 999px; background: #fff; color: #15161A; font-size: 16px; font-weight: 600; text-decoration: none; white-space: nowrap; }}
  .dq-baixar svg {{ width: 18px; height: 18px; fill: currentColor; flex: none; }}
  .dq-txt .dq-baixar {{ margin-top: auto; }}
  .dq-arte {{ position: absolute; right: -22px; bottom: 0; width: 56%; height: auto; }}
  .dq fieldset {{ display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 16px 0 12px; padding: 0; border: 0; min-width: 0; }}
  .dq legend {{ padding: 0; margin-bottom: 14px; }}
  .dq input {{ position: absolute; opacity: 0; pointer-events: none; }}
  .dq label {{ display: grid; place-items: center; min-height: 52px; border-radius: 14px; background: rgba(255,255,255,.16); font-size: 17px; font-weight: 600; cursor: pointer; }}
  .dq input:checked + label {{ background: #fff; color: #5B2A86; }}
  .dq input:focus-visible + label, .dq :focus-visible, a.dq:focus-visible {{ outline: 3px solid #fff; outline-offset: 2px; }}
  a.dq:focus-visible {{ outline-color: var(--texto); }}
  .dq-resp {{ display: none; grid-column: 1 / -1; margin: 2px 0 0; font-size: 16px; line-height: 1.4; }}
  .dq-resp b {{ display: none; }}
  .dq input:checked ~ .dq-resp {{ display: block; }}
  #lua-mito:checked ~ .dq-resp .acertou, #lua-verdade:checked ~ .dq-resp .errou {{ display: inline; }}
  .dq-mito .dq-baixar {{ width: 100%; }}
  .dq-mito legend {{ padding-right: 88px; }}
  .dq-breno {{ position: absolute; top: -8px; right: 14px; width: 88px; height: auto; }}
  .dq-turma {{ display: block; width: calc(100% + 36px); height: auto; margin: 8px -18px -18px; }}
  @media (max-width: 350px) {{ .dq-arte {{ width: 50%; }} }}
  @media (prefers-reduced-motion: no-preference) {{
    a.dq, .dq label, div.dq .dq-baixar {{ transition: transform .16s var(--ease); }}
    a.dq:active, .dq label:active, div.dq .dq-baixar:active {{ transform: scale(.97); }}
    .dq-arte {{ animation: chega .7s var(--ease) both; }}
    .dq-resp {{ animation: chega .3s var(--ease) both; }}
    @keyframes chega {{ from {{ opacity: 0; transform: translateY(14px); }} }}
  }}
</style>
</head>
<body>
<main class="pg">
  <header class="topo">
    <img class="avatar" src="../assets/icone.svg" alt="" width="92" height="92">
    <h1>Quintal Apps</h1>
    <p>Apps brasileiros, simples e gratuitos para Android.</p>
    <ul class="icones">
      <li><a href="../" aria-label="Site da Quintal Apps"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg></a></li>
      <li><a href="{DEV}" aria-label="Quintal Apps na Google Play"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="cheio" d="M6 3.8v16.4a.8.8 0 0 0 1.2.7l13.4-8.2a.8.8 0 0 0 0-1.4L7.2 3.1A.8.8 0 0 0 6 3.8z"/></svg></a></li>
      <li><a href="mailto:{EMAIL}" aria-label="E-mail da Quintal Apps"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg></a></li>
    </ul>
  </header>

{destaques}

  <a class="todos" href="{DEV}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 2.5v19a1 1 0 0 0 1.5.86l16-9.5a1 1 0 0 0 0-1.72l-16-9.5A1 1 0 0 0 4 2.5z"/></svg>
    <span><strong>Todos os {total} apps na Google Play</strong><small>Grátis, sem cadastro e funcionam sem internet</small></span>
    <i class="q" aria-hidden="true"></i>
  </a>

  <nav class="chips" aria-label="Categorias">
{chips}
  </nav>

{chr(10).join(blocos)}

  <a class="irma" href="https://despensa.online/">
    <img src="../assets/icones/despensa.png" alt="" width="52" height="52" loading="lazy">
    <span><strong>Despensa</strong><small>Lista de compras da casa que lê a nota fiscal.</small></span>
    <svg class="seta" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
  </a>

  <footer class="pe">
    <a class="marca" href="../" aria-label="Quintal Apps, site">
      <img class="logo-claro" src="../assets/logo-horizontal.svg" alt="Quintal Apps" width="130" height="16">
      <img class="logo-escuro" src="../assets/logo-horizontal-negativo.svg" alt="Quintal Apps" width="130" height="16">
    </a>
    <nav aria-label="Informações"><a href="../privacidade/">Privacidade</a><a href="../termos/">Termos</a><a href="mailto:{EMAIL}">Contato</a></nav>
  </footer>
</main>
</body>
</html>
'''
(RAIZ / "ig").mkdir(exist_ok=True)
(RAIZ / "ig/index.html").write_text(pagina, encoding="utf-8")
print(f"ig/index.html gerado com {total} apps")


# ---------------------------------------------------------------- @jadiziaavo
# O topo e o jogo são os mesmos da página inicial (assets/vo/vo.css e vo.js).
# utm_content separa, na Play Console, quem veio deste perfil de quem veio do @quintalapps.
VO = next(a for a in D["apps"] if a["id"] == "ja-dizia-a-vo")
REF_VO = quote("utm_source=instagram&utm_medium=social&utm_campaign=bio&utm_content=jadiziaavo")


def play_vo(url):
    return e(f"{url}&referrer={REF_VO}")


grupos = []
for cat in D["categorias"]:
    apps = [a for a in D["apps"] if a["categoria"] == cat["nome"] and a.get("play") and a is not VO]
    if apps:
        itens = "\n".join(
            f"""        <li><a class="app" href="{play_vo(a["play"])}"><img src="../../{e(a["icone"])}" alt="" width="52" height="52" loading="lazy"><span><strong>{e(a["nome"])}</strong><small>{e(a["frase"])}</small></span></a></li>"""
            for a in apps)
        grupos.append(f"""      <section class="cat"><h3>{e(cat["nome"])}</h3>
      <ul>
{itens}
      </ul></section>""")

pagina_vo = (RAIZ / "scripts/ig-ja-dizia-a-vo.html").read_text(encoding="utf-8")
for marca, valor in {
    "{{LOJA}}": play_vo(VO["play"]), "{{GRUPOS}}": "\n".join(grupos), "{{OUTROS}}": str(total - 1),
    "{{DEV}}": e(DEV), "{{EMAIL}}": EMAIL,
}.items():
    assert marca in pagina_vo, marca
    pagina_vo = pagina_vo.replace(marca, valor)
(RAIZ / "ja-dizia-a-vo/ig").mkdir(exist_ok=True)
(RAIZ / "ja-dizia-a-vo/ig/index.html").write_text(pagina_vo, encoding="utf-8")
print(f"ja-dizia-a-vo/ig/index.html gerado: o quiz e mais {total - 1} apps")
