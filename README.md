# Skin Scout — Sinalizador de Leilão

Extensão de Chrome só de **leitura/informativa**: analisa as skins listadas na
página de leilão e coloca um selo 🟢/🟡/🔴 com lucro estimado, com base em
dados de preço do CSFloat. Ela **não dá lance, não clica em nada, não envia
formulários** — só lê a página e desenha um badge visual. A ação de arrematar
continua sendo feita por você, manualmente.

## Passo 1 — Pegar a API key do CSFloat
1. Crie uma conta em https://csfloat.com
2. Gere sua chave gratuita em https://csfloat.com/api
3. Guarde essa chave, você vai colar no popup da extensão.

## Passo 2 — Ajustar os seletores para o site real
Abra `config.js` e edite os seletores CSS conforme o HTML real da página de
leilão do site (use F12 → Inspecionar em cima de um item listado):

- `itemSelector`: o card/linha que representa cada skin no leilão
- `fields.name`: onde fica o nome da skin
- `fields.float`: onde fica o float/wear (se aparecer na página)
- `fields.price`: onde fica o preço pedido no leilão
- `fields.tradeLock`: onde fica o trade lock, se exibido

Também edite `manifest.json`, substituindo `SEU_SITE_DE_APOSTAS_AQUI` pelo
domínio real (ex: `https://exemplo.com/*`), nos campos `host_permissions` e
`content_scripts.matches`.

## Passo 3 — Instalar no Chrome
1. Acesse `chrome://extensions`
2. Ative o "Modo do desenvolvedor" (canto superior direito)
3. Clique em "Carregar sem compactação" e selecione a pasta `skin-scout`
4. Clique no ícone da extensão na barra do Chrome, cole sua API key do
   CSFloat e ajuste os critérios de bom/neutro/ruim
5. Abra a página de leilão do site — os badges devem aparecer sobre cada item

## Ajustando os critérios de score
No popup da extensão você define:
- **Desconto mínimo (%)** para ser "bom" / "neutro"
- **Liquidez mínima** (quantidade de listagens/vendas próximas encontradas
  no CSFloat) para "bom" / "neutro"
- **Trade lock máximo** aceitável em dias

A lógica de classificação está em `scoring.js`, comentada, caso você queira
adicionar outros fatores (ex: peso por pattern especial, StatTrak, etc).

## Limitações conhecidas
- Os seletores em `config.js` são placeholders — **não funciona out-of-the-box**,
  precisa adaptar ao HTML real do site.
- O endpoint da API do CSFloat em `csfloat.js` usa a estrutura pública atual
  documentada em csfloat.com/api/docs — se eles mudarem a API, ajuste ali.
- Extensões desse tipo podem esbarrar nos Termos de Serviço do site de
  leilão (leitura automatizada da página). Vale checar antes de usar.
