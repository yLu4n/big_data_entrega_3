# Publicação na Cloudflare

O dashboard público usa Cloudflare Pages e um Worker em modo avançado para a API. Os cálculos interativos usam JavaScript e Plotly no navegador. A versão original em Python/Dash continua disponível para execução local. O layout, os textos metodológicos e as fórmulas são os mesmos.

**Endereço público:** https://empreendedorismo-feminino-bahia.pages.dev/

Publicado e verificado em 30/11/2026. A API respondeu com 20.706 registros e SHA-256 `56e0ec04ce8030c1a293dae268b32df73cf3d904a97114a50e9ac4943c346a68`. Também foram conferidos os indicadores, os filtros de trimestre/território/raça-cor e a exportação CSV no navegador público.

## Preparação e testes

Na raiz do projeto, com as dependências Python instaladas e Node.js disponível:

```powershell
.\.venv\Scripts\python.exe scripts/build_cloudflare.py
.\.venv\Scripts\python.exe -m unittest discover -s tests -p test_cloudflare.py -v
node --test cloudflare/worker.test.js
```

O primeiro comando gera `output/cloudflare/site/` e `output/cloudflare/empreendedorismo-feminino-bahia.zip`. O teste compara 84 recortes com o Python, incluindo os seis indicadores e a tabela interseccional, valores ausentes e amostras vazias.

O script reutiliza `app.py` para gerar os textos e a estrutura HTML, `assets/style.css` para a aparência, a biblioteca Plotly já instalada e o ZIP tratado do repositório. Não inclui `.env`, certificados, ambientes virtuais, arquivos brutos ou credenciais no pacote.

## Implantação

No painel Cloudflare: Workers & Pages, Create application, Continue to Pages, Drag and drop your files. Crie o projeto `empreendedorismo-feminino-bahia`, envie o ZIP gerado e publique. O arquivo `_worker.js` contém a API; não deve ser removido. A aplicação deve servir em HTTPS no endereço `pages.dev` informado após a implantação.

Para novas implantações pelo terminal, após autenticar o Wrangler na sua própria máquina:

```powershell
cd cloudflare
npx wrangler pages deploy ../output/cloudflare/site --project-name empreendedorismo-feminino-bahia
```

A configuração está em `cloudflare/wrangler.jsonc`. O projeto criado por envio direto não possui integração automática com Git: um commit no GitHub, sozinho, não publica uma nova versão. Gere e envie novamente o pacote após mudanças. Não existe dependência de um servidor no computador do usuário.

## API e atualização dos dados

- `/health`: saúde do serviço.
- `/api/v1/observacoes`: snapshot completo das observações da implantação atual.
- `/openapi.json`: contrato da API pública.

O painel consulta a API automaticamente a cada 60 segundos e também pelo botão Atualizar dados. Os filtros são aplicados à resposta da API no navegador. Se a consulta falhar, os indicadores ficam indisponíveis, evitando apresentar valores antigos como atuais.

Na nuvem, a fonte é o snapshot da implantação, gerado do ZIP tratado. Para incorporar novos dados, atualize `Dados_tratados/Entrega_Tecnica_Fase_2_Bahia.zip`, regenere o pacote e publique uma nova implantação. Não há ingestão automática de novas divulgações do IBGE ou sincronização de arquivos locais. `meta.consultado_em` registra a geração do snapshot; o cabeçalho `X-Consulta-Em` registra cada consulta HTTP. `meta.versao` identifica o conteúdo por SHA-256.

## Verificação pública e reversão

Após publicar, verifique a página, as três rotas da API, o trimestre selecionado, os filtros, os quatro gráficos e o CSV. Compare os indicadores com a execução local. Em Deployments no painel Cloudflare, uma implantação anterior pode ser restaurada como produção. Preserve o ZIP de cada versão usada para auditoria.

O código utiliza os recursos de Pages e Functions, sujeitos aos limites do plano da conta. Esta implantação não ativa um plano pago, Containers ou um banco de dados. Consulte o uso da conta na Cloudflare antes de ampliar a carga.

Referências: [Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) e [Advanced mode](https://developers.cloudflare.com/pages/functions/advanced-mode/).
