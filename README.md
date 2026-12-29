# Site da Quintal Apps

Landing page, política de privacidade e termos de uso: https://quintalapps.com.br

HTML e CSS sem build, publicados pelo GitHub Pages a partir da branch `main`.

## Páginas da bio do Instagram

- `/ig/`: perfil @quintalapps, com todos os apps. No topo ficam em destaque o Mito ou Verdade e, depois, o Já Dizia a Vó; para trocar, edite `destaques` em `scripts/gerar-ig.py`.
- `/ja-dizia-a-vo/ig/`: perfil @jadiziaavo, com o quiz em destaque. O desenho fica em `scripts/ig-ja-dizia-a-vo.html` e reaproveita
  `assets/vo/`. A página `/ja-dizia-a-vo/`, um nível acima, é o endereço de privacidade usado na Play: não mudar.

`ig/index.html` e `ja-dizia-a-vo/ig/index.html` são geradas a partir de `assets/dados.js`. Depois de mudar um app em `dados.js`, rode:

```
python3 scripts/gerar-ig.py
```

As páginas ficam fora do índice (noindex) e não têm link no resto do site. Os links da Google Play levam `utm_source=instagram` no
referrer; os do @jadiziaavo levam também `utm_content=jadiziaavo`.
