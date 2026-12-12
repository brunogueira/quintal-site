# Site da Quintal Apps

Landing page, política de privacidade e termos de uso: https://quintalapps.com.br

HTML e CSS sem build, publicados pelo GitHub Pages a partir da branch `main`.

## Página da bio do Instagram (/ig/)

`ig/index.html` é gerada a partir de `assets/dados.js`. Depois de mudar um app em `dados.js`, rode:

```
python3 scripts/gerar-ig.py
```

A página fica fora do índice (noindex) e não tem link no resto do site. Os links da Google Play levam `utm_source=instagram` no referrer.
