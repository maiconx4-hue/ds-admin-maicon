# Ds Admin Maicon

Crie uma aplicação web moderna e profissional de Dashboard de Gestão de Frota, Veículos e Condutores, conectada em tempo real com o Google Sheets via Webhook Apps Script (com sincronização bidirecional: leitura automática e gravação de edições de volta na planilha).

1. CONEXÃO E FONTE DE DADOS:
- URL do Webhook do Google Apps Script:
  https://script.google.com/macros/s/AKfycby8lh9fla2XLa3n8_SKcSzM7FwNxomv9oVdw_TlFfRrttHWggonBtxgFlI0s4fzITZW/exec
- Leitura via GET: a cada 60 segundos com botão de "Atualizar agora" e indicador visual do último carregamento.
- Gravação bidirecional via POST: ao editar qualquer registro no painel, enviar { condutor, placa, kmAntes, kmAtual, obs, statusOficina, status } para o Webhook para salvar diretamente na linha correspondente da planilha Google.
- Duas abas independentes:
  a) "Google Sheets": sincronizada diretamente com a planilha via Webhook.
  b) "Controle Manual": cópia local editável para simulações e edições offline.

2. ESTRUTURA DOS DADOS (17 Colunas):
- CONDUTORES, ATIVIDADE, SUPERVISOR, LÍDER, PLACA, MODELO, COTA GASOLINA, REBOQUE, CIDADE, HORÁRIO, KM ANTES, KM ATUAL, ÚLTIMA LAVAGEM, EQUIPE, OBSERVAÇÃO, STATUS OFICINA, STATUS.
- Campo calculado dinâmico: KM RODADOS = (KM ATUAL - KM ANTES).

3. CARDS DE RESUMO (KPIs no topo):
- Total de Veículos / Condutores na Frota
- Em Circulação / Ativos
- Em Oficina / Manutenção
- Total de KM Rodados no período
- Botão liga/desliga rápido: "Ocultar veículos parados / oficina" para focar imediatamente nos veículos ativos em rota.

4. GRÁFICOS OPERACIONAIS ESPECÍFICOS:
- Gráfico 1: "Condutores & Placa" (Barras horizontais com o rótulo "CONDUTOR - PLACA", exemplo: "IVAN ALVES LUSTOSA - SYH7F34", colorido conforme o STATUS). Ao clicar no condutor ou na barra, abre o Pop-up de Edição Rápida.
- Gráfico 2: "Supervisor x Status" (Distribuição de condutores e veículos por Supervisor: YURI UCHOA, SHELTON DIAS, etc., detalhando a situação da frota de cada equipe).
- Gráfico 3: "Status da Frota & Oficina" (Gráfico em rosca dividindo Em Circulação vs Em Oficina/Revisão).
- Gráfico 4: "Veículos por Cidade / Base Operacional".

5. POP-UP DE EDIÇÃO RÁPIDA:
- Ao clicar no nome de qualquer condutor (no gráfico ou na tabela), abrir um modal com os seguintes campos:
  * CONDUTORES
  * KM ANTES
  * KM ATUAL (com cálculo em tempo real de KM rodados)
  * OBSERVAÇÃO (área de texto expansível)
  * STATUS OFICINA (seleção: DISPONÍVEL, EM MANUTENÇÃO, REVISÃO, PENDENTE PEÇA, etc.)
  * STATUS (seleção: EM CIRCULAÇÃO, PARADO, etc.)
- Botão "Salvar alterações": atualiza no painel e salva automaticamente na planilha do Google pelo Webhook.

6. TABELA OPERACIONAL COMPLETA (Inferior):
- Campo de busca global rápido (pesquisa condutor, placa, supervisor, cidade ou observação).
- Filtros suspensos combinados: Supervisor, Líder, Cidade, Modelo, Status e Status Oficina.
- Linhas com visual limpo, badges coloridos para os status e botão de edição direta em cada linha.
- Botão para exportar dados filtrados para Excel/CSV.
- Interface moderna, responsiva, com suporte a tema claro e escuro.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://ds-admin-maicon.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/bfaecca3-4f53-4f5e-9502-b84af2db14ca).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
