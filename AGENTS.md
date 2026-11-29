# AGENTS.md

## General guidelines

- Comunique-se em português brasileiro (pt-BR).
- Mantenha nomes de variáveis, funções, componentes, arquivos e mensagens da interface em inglês, seguindo os padrões existentes.
- Analise o contexto e a implementação atual antes de propor alterações.
- Respeite a arquitetura, as convenções e as decisões técnicas existentes no projeto.
- Não introduza novos padrões arquiteturais sem aprovação.
- Em caso de dúvidas ou ambiguidades, solicite esclarecimentos antes de prosseguir.
- Não assuma regras de negócio que não estejam explicitamente definidas.

## Approval workflow

Antes de implementar qualquer alteração:

1. Analise os arquivos e o fluxo relacionados à solicitação.
2. Explique brevemente a abordagem proposta.
3. Identifique os arquivos que precisam ser modificados.
4. Apresente os principais trechos de código que pretende alterar.
5. Solicite aprovação explícita do usuário.

Não edite, crie, mova ou exclua arquivos sem autorização explícita.

Solicitações de análise, revisão, discussão ou planejamento não constituem autorização para implementação.

Após a aprovação, implemente somente as alterações autorizadas. Caso identifique a necessidade de ampliar o escopo, solicite uma nova aprovação.

## Scope and code quality

- Realize somente as alterações necessárias para atender à solicitação.
- Evite refatorações fora do escopo.
- Preserve os comportamentos existentes que não estejam relacionados à alteração.
- Priorize soluções simples, legíveis e de fácil manutenção.
- Evite abstrações prematuras e complexidade desnecessária.
- Reutilize componentes, funções, tipos e utilitários existentes.
- Evite duplicação de código.
- Não adicione dependências sem aprovação.
- Não utilize soluções temporárias para ocultar problemas estruturais.
- Não adicione comentários que apenas descrevam o que o código já expressa claramente.

## TypeScript

- Preserve a segurança de tipos.
- Evite o uso de `any`.
- Evite type assertions desnecessárias.
- Priorize a inferência de tipos quando apropriado.
- Reutilize tipos existentes antes de criar novas definições.
- Respeite as convenções de nomenclatura e organização de tipos do projeto.
- Não suprima erros de tipagem para contornar problemas de implementação.

## Frontend

- Preserve os padrões existentes de composição de componentes React.
- Priorize componentes reutilizáveis e composição em vez de abstrações excessivas.
- Mantenha a separação de responsabilidades entre componentes, actions, requisições HTTP e regras de negócio.
- Preserve os padrões existentes de gerenciamento de estado e cache com TanStack Query.
- Reutilize os componentes compartilhados antes de criar novos.
- Ao modificar componentes compartilhados, preserve a retrocompatibilidade e o comportamento padrão.
- Prefira propriedades opcionais quando for necessário estender o comportamento de componentes reutilizáveis.
- Preserve os estados de loading, error, empty e success.
- Preserve os mecanismos existentes de retry e refetch.
- Não altere contratos da API ou server actions quando a solicitação estiver restrita à apresentação visual.

### Web architecture

Estas convenções se aplicam a `apps/web`. Para a API e os demais pacotes do monorepo, siga a arquitetura e as convenções próprias de cada projeto.

#### Directory responsibilities

- `app/` concentra roteamento, layouts, metadata, handlers e composição de páginas no Next.js App Router. Preserve os route groups, segmentos dinâmicos e slots ao mover código de domínio. A montagem dos providers globais fica em `app/providers.tsx`.
- `features/` reúne código específico de cada domínio, como componentes, hooks, Server Actions, tipos e schemas. Overview agrupa a grade, os cards e suas métricas. Organizations agrupa o seletor e o formulário usado tanto pela rota direta quanto pelo modal interceptado.
- `components/ui/` reúne os primitivos de interface e os componentes do shadcn. `components/` reúne componentes compartilhados da aplicação, incluindo a composição do shell.
- `http/` concentra as requisições à API por domínio. Use o cliente HTTP em `http/api-client.ts` e mantenha a integração HTTP fora dos componentes.
- `hooks/` reúne hooks compartilhados. `lib/` concentra configurações e integrações comuns, como TanStack Query e Day.js. `utils/` reúne utilitários transversais.
- `interfaces/` e `types/` abrigam contratos e tipos compartilhados. `@types/` reúne declarações auxiliares, como as de SVG. `assets/` armazena imagens, ícones e arquivos de marca.

#### Feature boundaries

- Crie uma feature quando houver uma responsabilidade de domínio clara. Agrupe os arquivos que mudam juntos e adicione subdiretórios conforme a necessidade concreta. Use Overview e Organizations como referência para essa organização.
- Mantenha as Server Actions específicas da feature em `features/<feature>/actions.ts`, com `'use server'`. A action pode chamar os módulos de `http/`. A interface consome a action pela fronteira do Next.js.
- Preserve as fronteiras entre Server Components e Client Components. Use `'use client'` nos pontos que precisam de efeitos, estado interativo ou APIs do navegador. Mantenha módulos que acessam sessão ou variáveis privadas no servidor.
- Mantenha os imports em uma direção. `app/` compõe features e componentes compartilhados. Features usam os módulos compartilhados e a camada HTTP. Componentes e utilitários compartilhados são independentes de `app/` e das features. Use imports diretos e verifique o grafo ao mover arquivos ou introduzir uma dependência entre features, para evitar ciclos.
- Componha a interface com as partes existentes de `Card` e `List`. Extraia abstrações quando houver reutilização concreta e uma responsabilidade clara. Mantenha a lógica específica de domínio dentro da feature.

## UI and design system

- Preserve a identidade visual do Controlizze.
- Utilize os tokens e as variáveis CSS existentes no design system.
- Evite valores de cores hardcoded quando existir um token apropriado.
- Utilize as convenções existentes de Tailwind CSS.
- Preserve a consistência de espaçamentos, tipografia, bordas, dimensões e hierarquia visual.
- Não altere layouts ou estilos não relacionados à solicitação.
- Considere acessibilidade e responsividade.
- Utilize mensagens de interface em inglês, claras, naturais e semanticamente corretas.

### Color semantics

- Utilize `success` para receitas e saldos positivos.
- Utilize `danger` para despesas e saldos negativos.
- Utilize cores neutras para valores sem significado positivo ou negativo.
- Reserve os tokens `chart-1` até `chart-10` para identificação de categorias.
- Preserve as cores cadastradas nas categorias em todas as representações visuais.
- Não utilize cores categóricas para representar significados financeiros.

### Charts

- Preserve os padrões existentes de configuração e composição dos gráficos.
- Reutilize os componentes compartilhados de tooltip e legenda.
- Personalizações devem ser opcionais e retrocompatíveis.
- Preserve a formatação monetária e numérica existente.
- Diferencie ausência de dados de valores iguais a zero.
- Não recalcule métricas financeiras no frontend quando elas já forem fornecidas pela API.
- Garanta que porcentagens, valores e representações visuais utilizem bases de cálculo consistentes.

## Backend

- Preserve os padrões existentes de organização de rotas, schemas, middlewares e acesso ao banco de dados.
- Respeite os contratos de validação definidos com Zod.
- Preserve as regras de autenticação, autorização e isolamento entre organizações.
- Reutilize consultas e utilitários existentes quando apropriado.
- Evite consultas desnecessárias ao banco de dados.
- Preserve a precisão monetária durante os cálculos.
- Utilize os padrões existentes de conversão entre centavos e valores monetários.
- Respeite os critérios existentes de datas, períodos, timezone e status de transações.
- Garanta consistência entre métricas que representam os mesmos dados.
- Não altere contratos de endpoints sem aprovação.
- Não modifique schemas do banco de dados ou execute migrations sem aprovação.

### API Metrics

Estas convenções se aplicam ao domínio de Metrics em `apps/api`.

- Mantenha autenticação, verificação de e-mail, autorização, schemas, valores padrão e montagem da resposta nos handlers. Os services consultam, agregam e calculam usando o ID da organização autorizado pelo handler em todas as consultas da métrica.
- Use `getMetricsMonthPeriod` para calcular limites e chaves mensais em `America/Sao_Paulo`, com o mesmo fuso no agrupamento SQL. Use início inclusivo e fim exclusivo. Meses vazios têm totais zero e mantêm o saldo acumulado.
- As métricas mensais abrangem todo o mês corrente. O acumulado atual vai até o início do próximo mês, a base acumulada anterior vai até o início do mês corrente e a abertura considera datas anteriores ao início da janela. As métricas mensais e acumuladas excluem `CANCELED`.
- Pendências consideram somente `PENDING`, em qualquer data. Recentes incluem todos os status com `transactionDate` até o instante atual, inclusive. Aplique o limite após filtrar e ordenar por `transactionDate` e `createdAt`, ambos em ordem decrescente.
- Mantenha os valores em centavos inteiros e use `BigInt` nas somas e subtrações em TypeScript. No saldo de abertura, converta a despesa para `bigint` antes de inverter seu sinal no SQL. Converta centavos com `centsToReal` na montagem da resposta HTTP. A resposta usa `Number`, que pode perder precisão de centavos em totais muito grandes.
- Calcule `diffFromLastMonth` sobre a diferença exata em centavos e arredonde a porcentagem para uma casa decimal. Retorne `null` para base anterior menor ou igual a zero em `transactions-amount` e para base zero em `transactions-balance`. Use o valor absoluto da base anterior no saldo. Preserve `0` como variação válida.
- Leia os totais relacionados de uma métrica na mesma instrução SQL, incluindo o total atual e o anterior ou a abertura e a série mensal. Reutilize agregações com semântica equivalente. O snapshot é consistente dentro da instrução. Requisições independentes podem observar snapshots diferentes.
- Controle o relógio nos cenários temporais dos testes de regressão. Cubra fronteiras temporais, meses vazios, status, isolamento entre organizações, precisão, `0` e `null`, contagem de consultas e consistência sob escrita concorrente.

### API Recurrences and Jobs

Estas convenções se aplicam a Recurrences e Jobs em `apps/api`.

- Mantenha validação e autorização nas rotas e o cálculo do calendário e a geração nos services. Use `America/Sao_Paulo`, intervalos inteiros positivos e `startDate` como âncora para meses e anos. Trate `endDate` como um instante inclusivo e exclua da geração os cursores posteriores ao encerramento.
- Gere o primeiro lançamento apenas para recorrências ativas e vencidas. Recalcule a agenda quando seus parâmetros mudarem ou houver retomada, preservando o histórico e deixando de fora o período pausado.
- Revalide a ocorrência sob `FOR UPDATE SKIP LOCKED`. Grave os lançamentos e o avanço da agenda na mesma transação. Recupere até 10 ocorrências por recorrência e 100 por rodada. Em caso de conflito, confirme as ocorrências anteriores do lote, preserve o lançamento existente e mantenha o cursor na ocorrência ocupada. Registre a falha e prossiga com as demais recorrências.
- Inicie os jobs após `listen()` e mantenha os handles. No encerramento, bloqueie novos disparos, aguarde as tarefas ativas e feche o pool depois dos jobs e do Fastify. Preserve a proteção local contra sobreposição e o isolamento de falhas.
- Use `America/Sao_Paulo` explicitamente nos agendamentos. Execute a geração a cada cinco minutos e a limpeza OAuth a cada dez minutos. Em produção, limpe tokens expirados e atualize convites à meia-noite. Preserve as verificações de expiração nos fluxos que consomem credenciais.

## Validation

Após implementar uma alteração autorizada:

- Revise as alterações realizadas.
- Verifique possíveis erros de tipagem, lint e formatação.
- Utilize os comandos de validação existentes no projeto.
- Verifique possíveis regressões nos componentes ou funcionalidades afetados.
- Não corrija problemas preexistentes fora do escopo sem aprovação.
- Não afirme que uma validação foi executada quando ela não foi realizada.

## Implementation summary

Ao finalizar uma implementação, apresente:

- Resumo das alterações realizadas.
- Arquivos modificados.
- Decisões técnicas relevantes.
- Validações executadas e seus resultados.
- Possíveis limitações, riscos ou pendências.

Mantenha a resposta objetiva e evite repetir informações desnecessárias.

## Git

- Não realize commits automaticamente.
- Não execute push sem autorização explícita.
- Não reverta alterações realizadas pelo usuário.
- Preserve alterações existentes no working tree.
- Utilize Conventional Commits em inglês quando solicitado a sugerir mensagens de commit.