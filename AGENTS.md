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
- Preserve as fronteiras entre Server Components e Client Components. Use `'use client'` nos pontos que precisam de efeitos, estado interativo ou APIs do navegador. Mantenha módulos que acessam sessão ou variáveis privadas no servidor.
- Mantenha os imports em uma direção. `app/` compõe features e componentes compartilhados. Features usam os módulos compartilhados e a camada HTTP. Componentes e utilitários compartilhados são independentes de `app/` e das features. Use imports diretos e verifique o grafo ao mover arquivos ou introduzir uma dependência entre features, para evitar ciclos.
- Componha a interface com as partes existentes de `Card` e `List`. Extraia abstrações quando houver reutilização concreta e uma responsabilidade clara. Mantenha a lógica específica de domínio dentro da feature.

#### Data access

- Use Route Handlers `GET` para consultas disparadas pelo cliente. Declare as operações permitidas explicitamente e reutilize os clientes de `http/`. Em Server Components, chame esses clientes diretamente.
- Reserve Server Actions para mutations. Mantenha as actions específicas da feature em `features/<feature>/actions.ts`, com `'use server'`.
- Trate erros esperados nas Server Actions com o contrato existente. Nos componentes, preserve a mensagem retornada, trate rejeições inesperadas, restaure o loading manual e execute efeitos pós-sucesso separadamente da mutation. Deixe os clientes HTTP e as `queryFn` propagarem erros.
- Alinhe os tipos de resposta dos clientes HTTP aos contratos da API. Para respostas sem corpo, use `Promise<void>` e aguarde a requisição diretamente, sem chamar `.json()`.
- Defina tags de cache nas consultas. Quando aplicável, invalide essas tags nas Server Actions.
- Leia a sessão no servidor e encaminhe a autenticação pelo cliente HTTP existente. Passe o slug da organização explicitamente na URL e mantenha a autorização na API.
- Use `Cache-Control: private, no-store` nas respostas autenticadas gerenciadas pelo TanStack Query e `cache: 'no-store'` na chamada à API. Encaminhe o `AbortSignal` do cliente até a API.
- Preserve o status HTTP e os cabeçalhos relevantes, incluindo `Retry-After`. Concentre as retentativas no TanStack Query para evitar múltiplas camadas de retry.
- Inclua a organização nas query keys. Após uma mutation, invalide apenas o prefixo das consultas afetadas na organização, como `['metrics', org]`. Preserve o refetch individual.

#### Tests

- Use Vitest no ambiente Node, na mesma versão resolvida pela API. Coloque os arquivos `*.test.ts` junto aos módulos testados e importe as APIs de teste de `vitest`.
- Use o alias `@/` para `src/` conforme o tsconfig. Simule integrações externas nos testes unitários.
- Execute `pnpm --filter @controlizze/web test` para uma rodada e `pnpm --filter @controlizze/web test:watch` para acompanhar alterações.

## UI and design system

- Preserve a identidade visual do Controlizze.
- Utilize os tokens e as variáveis CSS existentes no design system.
- Evite valores de cores hardcoded quando existir um token apropriado.
- Utilize as convenções existentes de Tailwind CSS.
- Preserve a consistência de espaçamentos, tipografia, bordas, dimensões e hierarquia visual.
- Não altere layouts ou estilos não relacionados à solicitação.
- Considere acessibilidade e responsividade.
- Utilize mensagens de interface em inglês, claras, naturais e semanticamente corretas.
- Escreva mensagens de validação dos formulários em inglês natural, específicas ao campo e sem pontuação final. Diferencie campos vazios, seleções inválidas, formatos, limites e relações entre campos. Defina mensagens para os erros do Zod exibidos ao usuário.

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

Estas convenções se aplicam a `apps/api`.

### API architecture and HTTP boundary

- Mantenha a arquitetura Fastify em camadas, organizada por domínio. `http/routes/` concentra schemas de entrada e saída, autenticação, autorização e montagem das respostas. `http/middlewares/` concentra verificações transversais. Use `http/schemas.ts` para schemas HTTP reutilizados por rotas.
- Organize consultas e processamento de domínio em `services/` quando a extração tiver responsabilidade clara. Services e jobs ficam independentes dos handlers e dos schemas HTTP. `db/` mantém Drizzle, schema e migrations. `jobs/` concentra agendamento e execução, `lib/` integrações externas e `utils/` utilitários compartilhados.
- Preserve as rotas, métodos, schemas de resposta e regras do domínio. Qualquer alteração de contrato HTTP, schema de banco ou execução de migrations requer aprovação. Mantenha o CORS alinhado aos métodos registrados, incluindo `PUT`, e preserve as políticas de origem, credenciais e headers.
- Use valores em minúsculas para enums de domínio no PostgreSQL, Drizzle, API, Web e pacotes compartilhados. Derive schemas Zod dos `enumValues` do Drizzle quando aplicável e reutilize os valores de papéis definidos pelo RBAC. Mantenha os rótulos de apresentação separados dos valores do contrato. Normalize URLs antigas na entrada do Web e mantenha filtros ausentes opcionais.
- Valide entradas com Zod na fronteira HTTP. Use UUIDs para identificadores UUID e inteiros positivos na paginação. Converta valores monetários com `realToCents` antes de validar a faixa `int32`, preservando sinais e arredondamento. Mantenha os cálculos em centavos e use os conversores existentes na resposta.
- Centralize o mapeamento de erros em `http/error-handler.ts`. Use `400` para entrada inválida, `415` para mídia não suportada e `429` para rate limit global ou por rota, preservando `Retry-After`. Mantenha o envelope Zod com `statusCode`, `message` e `errors`, com caminhos em segmentos, inclusive índices de arrays. Falhas internas inesperadas retornam `500` genérico.
- Use a organização autorizada pelo middleware nas consultas e escritas. O middleware retorna `401` para ausência de autenticação e `403` para falta de vínculo com a organização. Preserve os códigos de autorização definidos em cada rota. Na criação e edição de transações, valide o pertencimento da recorrência à organização. Recorrências inexistentes e de outra organização recebem o mesmo `400`.
- Use `GET /health` para verificar a disponibilidade do processo, sem consultar o PostgreSQL.

### API authentication and email

- No login por senha, use `400` com `Invalid credentials` para conta inexistente, conta sem senha ou senha incorreta. Faça uma comparação bcrypt de custo equivalente nesses casos. Exija verificação de e-mail ao completar uma hora do cadastro no login e no middleware. No login, confirme a senha antes de informar essa exigência.
- Consuma tokens de redefinição de senha e verificação de e-mail com `DELETE ... RETURNING`, filtrando hash, tipo e expiração na mesma transação que aplica o efeito. No aceite de convite, condicione o vínculo à transição de `pending` para `accepted` de um convite ainda válido, na mesma transação.
- Identifique contas OAuth pelo par `provider` e `providerAccountId`. Novas contas exigem e-mail verificado pelo provedor e retornam `409` se já houver uma conta com esse e-mail. Preserve a verificação local e o cadastro atômico do usuário e da identidade antes de emitir o JWT. Consuma atomicamente o `state` de uso único, com validade de dez minutos, vinculado ao provedor e ao desafio PKCE `S256`.
- Concentre o envio do Resend em `lib/mail/resend.ts` e confirme a aceitação pelo ID retornado. Escape os campos dinâmicos no HTML e codifique os códigos nos links. Registre apenas o tipo da mensagem e a categoria da falha, sem credenciais, destinatários, tokens ou links. Faça uma tentativa por envio.
- Preserve o `201` sem corpo na recuperação de senha, inclusive para conta inexistente ou falha do provedor. O convite é gravado antes do envio e permanece persistido quando a aceitação do e-mail pelo Resend não pode ser confirmada.

### API Metrics

Estas convenções se aplicam ao domínio de Metrics em `apps/api`.

- Mantenha os valores padrão nos handlers e use o ID da organização autorizada em todas as consultas do service da métrica.
- Use `getMetricsMonthPeriod` para calcular limites e chaves mensais em `America/Sao_Paulo`, com o mesmo fuso no agrupamento SQL. Use início inclusivo e fim exclusivo. Meses vazios têm totais zero e mantêm o saldo acumulado.
- As métricas mensais abrangem todo o mês corrente. O acumulado atual vai até o início do próximo mês, a base acumulada anterior vai até o início do mês corrente e a abertura considera datas anteriores ao início da janela. As métricas mensais e acumuladas excluem `canceled`.
- Pendências consideram somente `pending`, em qualquer data. Recentes incluem todos os status com `transactionDate` até o instante atual, inclusive. Aplique o limite após filtrar e ordenar por `transactionDate` e `createdAt`, ambos em ordem decrescente.
- Mantenha os valores em centavos inteiros e use `BigInt` nas somas e subtrações em TypeScript. No saldo de abertura, converta a despesa para `bigint` antes de inverter seu sinal no SQL. Converta centavos com `centsToReal` na montagem da resposta HTTP. A resposta usa `Number`, que pode perder precisão de centavos em totais muito grandes.
- Calcule `diffFromLastMonth` sobre a diferença exata em centavos e arredonde a porcentagem para uma casa decimal. Retorne `null` para base anterior menor ou igual a zero em `transactions-amount` e para base zero em `transactions-balance`. Use o valor absoluto da base anterior no saldo. Preserve `0` como variação válida.
- Leia os totais relacionados de uma métrica na mesma instrução SQL, incluindo o total atual e o anterior ou a abertura e a série mensal. Reutilize agregações com semântica equivalente. O snapshot é consistente dentro da instrução. Requisições independentes podem observar snapshots diferentes.
- Controle o relógio nos cenários temporais dos testes de regressão. Cubra fronteiras temporais, meses vazios, status, isolamento entre organizações, precisão, `0` e `null`, contagem de consultas e consistência sob escrita concorrente.

### API Recurrences and Jobs

Estas convenções se aplicam a Recurrences e Jobs em `apps/api`.

- Mantenha o cálculo do calendário e a geração nos services. Use `America/Sao_Paulo`, intervalos inteiros positivos e `startDate` como âncora para meses e anos. Trate `endDate` como um instante inclusivo e exclua da geração os cursores posteriores ao encerramento.
- Gere o primeiro lançamento apenas para recorrências ativas e vencidas. Recalcule a agenda quando seus parâmetros mudarem ou houver retomada, preservando o histórico e deixando de fora o período pausado.
- Revalide a ocorrência sob `FOR UPDATE SKIP LOCKED`. Grave os lançamentos e o avanço da agenda na mesma transação. Recupere até 10 ocorrências por recorrência e 100 por rodada. Em caso de conflito, confirme as ocorrências anteriores do lote, preserve o lançamento existente e mantenha o cursor na ocorrência ocupada. Registre a falha e prossiga com as demais recorrências.
- Inicie os jobs após `listen()` e mantenha os handles. No encerramento, bloqueie novos disparos, aguarde as tarefas ativas e feche o pool depois dos jobs e do Fastify. Preserve a proteção local contra sobreposição e o isolamento de falhas.
- Use `America/Sao_Paulo` explicitamente nos agendamentos. Execute a geração a cada cinco minutos e a limpeza OAuth a cada dez minutos. Em produção, limpe tokens expirados e atualize convites à meia-noite.

### API contracts consumed by Web

- No login por senha, o Web exibe a mensagem genérica retornada pela API. Fluxos protegidos podem receber `403` por e-mail ainda não verificado ao completar uma hora. Preserve o tratamento dos caminhos de validação como segmentos e o `Retry-After` quando consumir respostas `429`.
- Em `POST /orgs/:slug/invites`, `201` com `inviteId` sinaliza aceitação do e-mail pelo Resend. `502` com `inviteId` e `message` sinaliza que o convite foi criado e que o envio ficou sem confirmação. Ao integrar o fluxo no Web, trate esse caso como convite existente com falha de envio. Repetir a criação retorna `409` sem novo envio. A API armazena o hash do código e o fluxo atual para gerar outro link é revogar o convite e criar outro.
- No OAuth, mantenha a implantação coordenada. O Web envia `code`, `state` e `codeVerifier` à API sem retentativas automáticas. Leia o JWT no servidor e mantenha `auth-token` como cookie `HttpOnly`, `SameSite=Lax` e `Secure` em produção.

### API deployment and pending validation

- Confirme o destino de `DATABASE_URL` e aplique as migrations versionadas pendentes no ambiente aprovado. A migration [`0007_oauth_attempts`](apps/api/src/db/migrations/0007_oauth_attempts.sql) deve estar aplicada antes da ativação coordenada do Web e da API. As entregas seguintes de fronteira HTTP, credenciais e e-mails usam o schema existente.
- Implante a migration [`0008_lowercase_enum_values`](apps/api/src/db/migrations/0008_lowercase_enum_values.sql), a API e o Web na mesma janela de manutenção. Interrompa as instâncias e os jobs que usam os valores antigos, aplique a migration no destino aprovado e então inicie a API e publique o Web compatíveis. Coordene a reversão do banco e das aplicações caso seja necessário voltar à versão anterior. Valide mudanças de enums em banco isolado, com dados preexistentes e em uma base vazia.
- Em produção, configure `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `API_URL` e `WEB_URL` na API. Configure a chave em `RESEND_API_KEY` e um endereço de domínio verificado no Resend em `RESEND_FROM_EMAIL`. Fora de produção, o endereço de testes do Resend é o padrão quando a variável do remetente estiver ausente.
- Configure `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID` e `GITHUB_CLIENT_SECRET` na API. No Web, configure `NEXT_PUBLIC_GOOGLE_CLIENT_ID` e `NEXT_PUBLIC_GITHUB_CLIENT_ID` com os IDs correspondentes. Alinhe `API_URL` no Web com o endereço da API e `NEXT_PUBLIC_WEB_URL` com a origem `WEB_URL`. Siga [OAuth deployment](README.md#oauth-deployment) para HTTPS, callbacks, escopos, proteção dos logs e homologação com os provedores reais. Na homologação, valide também o rate limit com o IP de saída do Web.
- Homologue o envio real dos três templates no Resend com destinatários de teste e domínio verificado. Confira os links de recuperação, verificação e convite no Web e o tratamento de convite persistido com `502` ao integrar a interface.
- Use `.env.test` e confirme a conexão com o banco isolado `controlizze-db-test` na porta `5433` antes de executar testes de integração. Simule os serviços externos. A linha de base ao encerrar a reorganização é de 428 testes aprovados, sendo 60 unitários e 368 de integração. O Biome aponta oito problemas de formatação preexistentes nos metadados de migrations.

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

## Simplicity and maintainability

- Prefer the simplest solution that satisfies the current requirements.
- Avoid premature abstractions and speculative optimizations.
- Introduce new layers only when they provide a clear benefit.
- Keep implementations proportional to the actual problem.
- Prefer small, focused changes over broad refactoring.
- Preserve security, authorization and financial integrity.
- Report unrelated improvements separately without expanding the task.
- Follow existing patterns when they remain appropriate.
