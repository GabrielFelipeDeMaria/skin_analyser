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

## Passo 2 — Seletores já configurados para a CSGOEmpire
`config.js` e `manifest.json` já estão ajustados para
`https://csgoempire.com/withdraw/steam/market`, usando os atributos
`data-testid` reais da página (mais estáveis que classes Tailwind, que mudam
a cada deploy). Só reabra `config.js` se o site mudar o HTML no futuro e os
badges pararem de aparecer — nesse caso, use F12 → Inspecionar em cima de um
item para achar o novo `data-testid` equivalente.

## Passo 3 — Instalar no Chrome
1. Acesse `chrome://extensions`
2. Ative o "Modo do desenvolvedor" (canto superior direito)
3. Clique em "Carregar sem compactação" e selecione a pasta `skin-scout`
4. Clique no ícone da extensão na barra do Chrome, cole sua API key do
   CSFloat e ajuste os critérios de bom/neutro/ruim
5. Na página do mercado, clique em **Filtros** e marque **"Somente leilões"**
   (importante — ver seção abaixo) antes de olhar os itens. Os badges devem
   aparecer sobre cada item

## Ajustando os critérios de score
No popup da extensão você define:
- **Desconto mínimo (%)** para ser "bom" / "neutro"

A lógica de classificação está em `scoring.js`, comentada, caso você queira
adicionar outros fatores (ex: peso por pattern especial, StatTrak, etc).

**Sobre trade lock**: a extensão não considera trade lock — CSGOEmpire e
CSFloat já liberam pra troca na hora, então esse critério não se aplica.

**Sobre liquidez**: a extensão não usa liquidez como critério de score. A
API gratuita do CSFloat só mostra anúncios ativos (quantos estão à venda
agora), não histórico de vendas — então não dá pra medir liquidez de
verdade (velocidade de venda) sem uma fonte paga de terceiro. Contar
"quantos anúncios existem agora" não é a mesma coisa e podia induzir a
decisões erradas, por isso tiramos esse critério em vez de fingir que
funciona.

## Câmbio: por que isso existe e como configurar
O preço do leilão vem em **Coins da CSGOEmpire** (sem câmbio fixo — o valor
real da coin varia conforme o preço que você pagou, ex: R$3,10 a R$3,15) e o
preço de mercado vem do **CSFloat**, na moeda configurada na sua conta lá.
Comparar os dois números brutos sem converter pra uma moeda comum não tem
sentido. Por isso, no popup:

- **Valor de 1 Coin da CSGOEmpire em R$**: atualize sempre que comprar coins
  a um preço diferente (ex: 3.15). A extensão converte o preço do leilão
  usando esse valor antes de comparar.
- **Moeda configurada na sua conta CSFloat**: selecione a moeda que você vê
  quando navega/consulta preços no CSFloat. **Se não for BRL, mude isso em
  csfloat.com → configurações de conta** — a extensão assume que o preço de
  mercado do CSFloat já vem em BRL e não faz nenhuma conversão adicional
  (ela só te avisa no console do DevTools se detectar que está configurado
  diferente, para você não confiar num número errado sem perceber).

Com isso, o preço do leilão é convertido pra R$ e comparado contra o preço
do CSFloat (assumido em BRL) — o badge mostra o lucro estimado já em `R$`.

## Importante: como a extensão sabe o que é leilão
A CSGOEmpire mistura leilões e itens de mercado normal na mesma grade, e o
único indício visual de leilão (ícone de martelo + contador) **só aparece
depois que o item recebe pelo menos 1 lance** — um leilão zerado fica
idêntico a um item comum no HTML. Não existe outro atributo confiável para
diferenciar os dois por card.

Por isso a extensão (`config.js` → `processNonAuctionItems: true`) badgeia
**tudo que estiver visível na tela**, sem tentar adivinhar. O filtro correto
é aplicado por você, usando o próprio filtro do site: clique em **Filtros**
→ marque **"Somente leilões"** → **Aplicar**. Assim, tudo que aparece na
tela já é garantidamente leilão. Se você navegar sem esse filtro, a
extensão vai badgear itens de mercado normal também (não quebra nada, já
que é só informativo — mas o rótulo deixa de significar "leilão").

## Como o "preço de mercado" é calculado (comparação com o CSFloat)
A lógica replica o processo manual: pesquisar a skin no CSFloat e filtrar
por um **range explícito de float**, nunca ultrapassando os limites da wear
(condição):

```
limite inferior da wear  ────────────────►  nosso float + margem
     (ex: 0.15 pra FT)        "melhor"           "quase igual"
```

1. **Limite inferior = o início oficial da wear** do nosso item (ex: 0.15
   pra Field-Tested, 0.07 pra Minimal Wear etc., conforme as faixas oficiais
   da Valve: `FN: 0.00–0.07` · `MW: 0.07–0.15` · `FT: 0.15–0.38` ·
   `WW: 0.38–0.45` · `BS: 0.45–1.00`). O range **nunca cruza** pra uma wear
   melhor (mais cara) — isso seria comparar coisas diferentes.
2. **Limite superior = nosso float + margem pequena** (configurável em
   `config.js` → `floatMarginForComparables`, padrão `0.009`). A margem
   existe só pra não perder comparáveis quase idênticos que ficaram um
   pouco piores que o nosso.
3. Ou seja: o range cobre **toda a parte da wear que é igual ou MELHOR**
   que a nossa condição (float menor = melhor), mais uma margem mínima pra
   cima. Isso responde "quanto custaria comprar direto um item igual ou
   melhor?" — exatamente a pergunta do processo manual. Só caímos pro
   restante da wear inteira (incluindo condições piores) se não existir
   nenhum comparável dentro desse range (ex: nosso float já é o pior
   possível da wear).
4. **Preço de mercado = menor preço** entre as listagens que sobraram desse
   filtro. Se existir um item de condição melhor mais barato dentro do
   range, ele automaticamente vira a referência — o desconto calculado já
   fica negativo e o item cai pra RUIM sozinho.
5. **Mensagem explícita "float melhor mais barato → RUIM"**: além do ponto
   4, checamos e mostramos no badge qual item de float melhor está mais
   barato, quando é esse o motivo do RUIM — só pra dar uma mensagem mais
   clara do que "-500% abaixo do mercado".

Se os números ainda parecerem estranhos, abra o DevTools Console — cada
item processado loga uma linha `[Skin Scout] <nome> | float=... |
comparáveis=X/Y | marketPrice=R$ ...` mostrando quantas listagens sobraram
do filtro e qual preço foi usado, pra facilitar comparar manualmente com o
que você vê no site do CSFloat.

### O que NÃO dá pra fazer com a API gratuita do CSFloat
Chequei a documentação oficial (docs.csfloat.com) e a API pública do
CSFloat só tem o endpoint de **anúncios ativos** (`/listings`) — não existe
endpoint de **histórico de vendas** nem de **volume vendido nas últimas
24h**. Esses dois pontos (se quiser mesmo assim) exigiriam contratar um
serviço pago de terceiro (ex: SteamWebAPI, CSPriceAPI) com sua própria API
key — não é algo que dá pra puxar da conta gratuita do CSFloat.

## Arquitetura: por que existe um background.js
A chamada à API do CSFloat não acontece dentro do content script
(`csfloat.js` roda junto com `content.js` na aba da CSGOEmpire) — ela é
bloqueada por CORS, porque o CSFloat não libera
`Access-Control-Allow-Origin` para outras origens. `content.js` chama
`window.SkinScoutCSFloat.getMarketData(...)`, que manda uma mensagem
(`chrome.runtime.sendMessage`) pro `background.js` (o service worker da
extensão); é ele quem faz o `fetch` de verdade, e consegue porque
service workers de extensão, com `host_permissions` para `csfloat.com`
declarados no manifest, ignoram essa restrição de CORS. Se você mexer na
lógica de busca do CSFloat, é em `background.js` que fica o `fetch` — não
em `csfloat.js`.

## Limitações conhecidas
- Sem a API key do CSFloat configurada (ou se a API falhar por qualquer
  motivo), a extensão cai no fallback: usa o desconto que a própria
  CSGOEmpire já mostra no card ("-32%" etc.) para classificar bom/neutro/
  ruim, sem dado de float.
- O endpoint da API do CSFloat em `background.js` usa a estrutura pública
  atual documentada em csfloat.com/api/docs — se eles mudarem a API, ajuste
  ali.
- Extensões desse tipo podem esbarrar nos Termos de Serviço do site
  (leitura automatizada da página). Vale checar antes de usar.
