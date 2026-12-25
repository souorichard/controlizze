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

- Aplique KISS e YAGNI. Escolha a solução mais simples que satisfaça o requisito atual e preserve as implementações que já atendem ao problema.
- Aplique DRY quando dois fluxos realmente compartilham a mesma regra e a extração reduz o esforço de manutenção. Reutilize componentes, tipos e funções existentes quando fizerem sentido no contexto.
- Evite abstrações prematuras, camadas de repasse e otimizações especulativas. Meça o problema antes de propor mudanças de desempenho, como novos índices.
- Mantenha as alterações proporcionais ao escopo aprovado. Reporte problemas preexistentes e melhorias não relacionadas separadamente.
- Preserve segurança, autorização, compatibilidade e integridade financeira. Respeite a aprovação exigida para novas dependências e decisões arquiteturais.
- Priorize código autoexplicativo, com nomes descritivos, responsabilidades claras e leitura natural. Registre explicações técnicas e justificativas no relatório de implementação. Não adicione comentários explicativos, JSDoc, comentários decorativos, separadores de seções, marcações de alterações ou referências à IA, ao Codex, a prompts ou ao processo de implementação. Preserve comentários existentes fora do escopo e diretivas técnicas necessárias, como as do Biome e TypeScript.
- Evite soluções temporárias que ocultem problemas estruturais.

## TypeScript

- Preserve a segurança de tipos.
- Evite o uso de `any`.
- Evite type assertions desnecessárias.
- Priorize a inferência de tipos quando apropriado.
- Reutilize tipos existentes antes de criar novas definições.
- Respeite as convenções de nomenclatura e organização de tipos do projeto.
- Não suprima erros de tipagem para contornar problemas de implementação.

## Frontend

- Use o Composition Pattern existente. Componha primitivos como `Card` e `List` com `children` e slots, mantendo o conteúdo e as decisões de domínio nas features.
- Reutilize componentes compartilhados e preserve seu comportamento padrão. Quando precisar estendê-los, prefira propriedades opcionais com uma responsabilidade clara.
- Preserve os estados de loading, error, empty e success, com o retry ou refetch associado à consulta que falhou. Trate ausência de dados e valores iguais a zero conforme o contrato.
- Mantenha mudanças de apresentação nos componentes e preserve os contratos e as Server Actions que os atendem.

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
- Use nomes de arquivos em kebab-case, componentes em PascalCase e funções em camelCase. Nomeie cada arquivo pela responsabilidade que ele concentra, como `category-view.tsx` ou `update-recurrence.ts`.
- Preserve as fronteiras entre Server Components e Client Components. Use `'use client'` nos pontos que precisam de efeitos, estado interativo ou APIs do navegador. Mantenha módulos que acessam sessão ou variáveis privadas no servidor.
- Mantenha os imports em uma direção. `app/` compõe features e componentes compartilhados. Features usam os módulos compartilhados e a camada HTTP. Componentes e utilitários compartilhados são independentes de `app/` e das features. Use imports diretos e verifique o grafo ao mover arquivos ou introduzir uma dependência entre features, para evitar ciclos.

#### Data access

- Use Route Handlers `GET` para novas consultas disparadas pelo cliente, seguindo os exemplos de Categories e Overview. Declare as operações permitidas e reutilize os clientes de `http/`. Em Server Components, chame esses clientes diretamente. Migre consultas existentes apenas quando fizer parte do escopo.
- Reserve Server Actions para mutations. Mantenha as actions específicas da feature em `features/<feature>/actions.ts`, com `'use server'`.
- Trate erros esperados nas Server Actions com o contrato existente. Nos componentes, preserve a mensagem retornada, trate rejeições inesperadas, restaure o loading manual e execute efeitos pós-sucesso separadamente da mutation. Deixe os clientes HTTP e as `queryFn` propagarem erros.
- Alinhe os tipos de resposta dos clientes HTTP aos contratos da API. Para respostas sem corpo, use `Promise<void>` e aguarde a requisição diretamente, sem chamar `.json()`.
- Defina tags de cache nas consultas. Quando aplicável, invalide essas tags nas Server Actions.
- Leia a sessão no servidor e encaminhe a autenticação pelo cliente HTTP existente. Passe o slug da organização explicitamente na URL e mantenha a autorização na API.
- Use `Cache-Control: private, no-store` nas respostas autenticadas gerenciadas pelo TanStack Query e `cache: 'no-store'` na chamada à API. Encaminhe o `AbortSignal` do cliente até a API.
- Preserve o status HTTP e os cabeçalhos relevantes, incluindo `Retry-After`. Concentre as retentativas no TanStack Query para evitar múltiplas camadas de retry.
- Inclua na query key a mesma organização e os parâmetros usados pela queryFn. Separe consultas com finalidades distintas, como as opções de categorias e a listagem filtrada. Após uma mutation, invalide somente os prefixos afetados na organização, como `['metrics', org]`, sem atrasar o fechamento do formulário. Preserve o refetch individual.
- Use React Hook Form e Zod para validação de formulários. Normalize filtros antes de atualizar a URL e reinicie a paginação quando o valor efetivo mudar. Preserve o significado de campos omitidos ao serializar, como `endDate` vazio em Recurrences.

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
- Escreva descrições de cabeçalhos de páginas e diálogos curtas, objetivas, iniciadas por verbos de ação e sem ponto final. Use o mesmo texto na página convencional e no diálogo de criação ou edição correspondente. Essa convenção não se aplica a mensagens de confirmação, validação, erro ou feedback de operações.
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

- Organize a API Fastify por domínio. Handlers em `http/routes/` validam os contratos HTTP, autenticam a requisição, identificam a organização e montam a resposta. `http/middlewares/` concentra verificações transversais. Use `http/schemas.ts` para schemas reutilizados na fronteira HTTP.
- Use o sufixo `Route` nas funções exportadas que registram rotas Fastify. Use nomes descritivos para services e helpers, sem os sufixos `Service` ou `Helper`. Mantenha nomes de arquivos em kebab-case, sem os sufixos `-route` ou `-service`. Importe os services pelo nome original quando o sufixo `Route` resolver a colisão.
- Coloque em `services/<domínio>/` as consultas, regras de domínio e operações transacionais com responsabilidade própria. Derive tipos do Drizzle quando representam dados persistidos. Mantenha services e jobs independentes dos handlers e schemas HTTP.
- Quando agrupar múltiplas entradas de um service melhorar a clareza, use uma interface local com o nome da operação seguido de `Options`. Mantenha argumentos simples quando forem autoexplicativos e preserve tipos de domínio e tipos compartilhados que representem o mesmo conceito. Em auxiliares transacionais, mantenha o contexto de banco explícito. Use aliases de tipo para composições e tipos derivados e exporte definições usadas por outros módulos.
- Use `db/` para Drizzle, schema e migrations, `jobs/` para agendamento e execução, `lib/` para integrações externas e `utils/` para utilitários compartilhados.
- Preserve rotas, métodos, schemas de resposta e regras do domínio. Alterações de contrato HTTP, schema de banco ou execução de migrations requerem aprovação. Mantenha o OpenAPI e os consumidores alinhados ao contrato. Preserve o CORS, incluindo `PUT`, as políticas de origem, credenciais e headers.
- Use valores em minúsculas para enums de domínio no PostgreSQL, Drizzle, API, Web e pacotes compartilhados. Derive schemas Zod dos `enumValues` do Drizzle quando aplicável e reutilize os valores de papéis definidos pelo RBAC. Mantenha os rótulos de apresentação separados dos valores do contrato. Normalize URLs antigas na entrada do Web e mantenha filtros ausentes opcionais.
- Valide entradas com Zod na fronteira HTTP. Use UUIDs para identificadores UUID e inteiros positivos na paginação. Valide o tipo antes da coerção e diferencie campos omitidos, valores nulos e inválidos. Preserve os formatos de data e o fuso de cada contrato. `transactionDate` é opcional nos corpos de Transactions. Omitir `endDate` no `PUT` de Recurrences limpa o encerramento.
- Centralize erros em `http/error-handler.ts`. Use `400` para entrada inválida, `401` para autenticação ausente ou inválida, `403` para falta de permissão ou vínculo, `415` para mídia não suportada e `429` para rate limit, preservando `Retry-After`. Preserve os `404` que protegem o isolamento. Mantenha o envelope Zod com `statusCode`, `message` e `errors`, com caminhos em segmentos, inclusive índices de arrays. Respostas `204` são sem corpo. Falhas internas inesperadas retornam `500` genérico.
- Use `GET /health` para verificar a disponibilidade do processo, sem consultar o PostgreSQL.

### RBAC, organization ownership and isolation

- Use a matriz de permissões de `packages/rbac` com os papéis `admin`, `member` e `billing`. A API autoriza as operações. A interface usa as permissões para orientar a navegação e as ações disponíveis.
- Identifique o proprietário por `organizations.ownerId`. Preserve a FK composta diferível que exige um vínculo `admin` para esse usuário. `Owner` é um rótulo de apresentação derivado da propriedade.
- Reserve ao proprietário a edição, exclusão e transferência da organização e a gestão de administradores e convites administrativos. Preserve o bloqueio de saída, remoção e rebaixamento do proprietário. A transferência promove o destinatário para `admin` e mantém o proprietário anterior como `admin`.
- Use a organização autorizada para escopar leituras, escritas e relacionamentos. Avalie o registro alvo e, nas alterações de papel, considere o papel atual e o solicitado. Revalide o vínculo na transação quando a operação puder disputar com alterações de propriedade ou de membros. Na escrita de transações, recorrências inexistentes e de outra organização recebem o mesmo `400`.
- Preserve a gestão financeira de `admin`. `member` pode ler e criar Transactions e gerenciar exclusivamente os próprios registros. Em Recurrences e Categories, `member` tem somente leitura e o gerenciamento é exclusivo dos administradores. `billing` tem acesso básico à organização e fica fora das operações financeiras e métricas.
- Em escritas de Recurrences e Categories, autorize a ação no handler e revalide a permissão com o papel vigente do vínculo após bloquear a organização.

### Financial integrity and concurrency

- Use `amountInCentsSchema` na criação e na edição de Transactions e Recurrences. Aceite números e strings numéricas não vazias, exija pelo menos `0.01` em reais antes do arredondamento e use `realToCents` antes de validar a faixa `int32`. Calcule em centavos e preserve os valores legados, inclusive zero e negativos. O corpo do PATCH de status aceita apenas `status`, sem revalidação monetária dos registros existentes.
- Os registros financeiros pertencem à organização. Preserve transações, recorrências e categorias com autoria nula após excluir a conta, bem como convites válidos que ela emitiu. Use `ON DELETE SET NULL` nas FKs de autoria e `ON DELETE CASCADE` nas FKs de organização. Mantenha o `409` ao tentar excluir a conta proprietária.
- Preserve `ownerId` e `owner` como nomes da autoria financeira. Retorne `owner: null` quando a autoria estiver indisponível e use `LEFT JOIN` para preservar esses registros na leitura. Em telas que exibam autoria, use `Author unavailable`. Mantenha os mesmos filtros da paginação na contagem e na leitura e preserve o desempate das listagens.
- Use transações para validar e gravar mudanças que precisam ser atômicas. Nos fluxos financeiros, bloqueie a organização antes dos registros e preserve a ordem por ID quando a exclusão de conta abranger várias organizações. Revalide a autorização relevante sob o bloqueio. Mantenha chamadas externas fora dessas transações.

### API authentication and email

- No login por senha, use `400` com `Invalid credentials` para conta inexistente, conta sem senha ou senha incorreta. Faça uma comparação bcrypt de custo equivalente nesses casos. Exija verificação de e-mail ao completar uma hora do cadastro no login e no middleware. No login, confirme a senha antes de informar essa exigência.
- Na substituição de tokens de redefinição de senha e verificação de e-mail, bloqueie a conta e invalide os tokens anteriores da mesma finalidade na transação que emite o novo. Consuma tokens com `DELETE ... RETURNING`, filtrando hash, tipo e expiração na mesma transação que aplica o efeito.
- Exija e-mail verificado desde o cadastro para listar, aceitar e rejeitar convites pendentes, com `403` e `Email verification required`. Filtre a listagem por estado e expiração. Faça transições condicionais de convites válidos, preservando a criação atômica do vínculo no aceite.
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
- Gere o primeiro lançamento apenas para recorrências ativas e vencidas. A geração automática de ocorrências válidas independe do papel atual do autor. Recalcule a agenda quando seus parâmetros mudarem ou houver retomada, preservando o histórico e deixando de fora o período pausado.
- Adquira `FOR SHARE SKIP LOCKED` na organização antes de revalidar a ocorrência sob `FOR UPDATE SKIP LOCKED`. Uma recorrência ativa sem autor continua gerando lançamentos pendentes com autoria nula. Grave os lançamentos e o avanço da agenda na mesma transação. Recupere até 10 ocorrências por recorrência e 100 por rodada. Em caso de conflito, confirme as ocorrências anteriores do lote, preserve o lançamento existente e mantenha o cursor na ocorrência ocupada. Registre a falha e prossiga com as demais recorrências.
- Inicie os jobs após `listen()` e mantenha os handles. No encerramento, bloqueie novos disparos, aguarde as tarefas ativas e feche o pool depois dos jobs e do Fastify. Preserve a proteção local contra sobreposição e o isolamento de falhas.
- Use `America/Sao_Paulo` explicitamente nos agendamentos. Execute a geração a cada cinco minutos e a limpeza OAuth a cada dez minutos. Em produção, limpe tokens expirados e atualize convites à meia-noite.

### API contracts consumed by Web

- No login por senha, o Web exibe a mensagem genérica retornada pela API. Fluxos protegidos podem receber `403` por e-mail ainda não verificado ao completar uma hora. Preserve o tratamento dos caminhos de validação como segmentos e o `Retry-After` quando consumir respostas `429`.
- Em `POST /orgs/:slug/invites`, `201` com `inviteId` sinaliza aceitação do e-mail pelo Resend. `502` com `inviteId` e `message` sinaliza que o convite foi criado e que o envio ficou sem confirmação. Ao integrar o fluxo no Web, trate esse caso como convite existente com falha de envio. Repetir a criação retorna `409` sem novo envio. A API armazena o hash do código e o fluxo atual para gerar outro link é revogar o convite e criar outro.
- No OAuth, mantenha a implantação coordenada. O Web envia `code`, `state` e `codeVerifier` à API sem retentativas automáticas. Leia o JWT no servidor e mantenha `auth-token` como cookie `HttpOnly`, `SameSite=Lax` e `Secure` em produção.

### API deployment and pending validation

- Confirme o destino de `DATABASE_URL` e aplique as migrations versionadas pendentes somente no ambiente aprovado. A migration [`0007_oauth_attempts`](apps/api/src/db/migrations/0007_oauth_attempts.sql) é pré-requisito do fluxo OAuth.
- Coordene API, Web e jobs em migrations que alteram contratos ou invariantes, como [`0008_lowercase_enum_values`](apps/api/src/db/migrations/0008_lowercase_enum_values.sql), [`0010_organization_owner_membership`](apps/api/src/db/migrations/0010_organization_owner_membership.sql) e [`0011_preserve_financial_author_history`](apps/api/src/db/migrations/0011_preserve_financial_author_history.sql). Suspenda os fluxos incompatíveis até que as versões atualizadas estejam ativas. Planeje a reversão com atenção aos dados produzidos sob o schema novo, incluindo registros sem autor.
- Em produção, configure `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `API_URL` e `WEB_URL` na API. Configure a chave em `RESEND_API_KEY` e um endereço de domínio verificado no Resend em `RESEND_FROM_EMAIL`. Fora de produção, o endereço de testes do Resend é o padrão quando a variável do remetente estiver ausente.
- Configure `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID` e `GITHUB_CLIENT_SECRET` na API. No Web, configure `NEXT_PUBLIC_GOOGLE_CLIENT_ID` e `NEXT_PUBLIC_GITHUB_CLIENT_ID` com os IDs correspondentes. Alinhe `API_URL` no Web com o endereço da API e `NEXT_PUBLIC_WEB_URL` com a origem `WEB_URL`. Siga [OAuth deployment](README.md#oauth-deployment) para HTTPS, callbacks, escopos, proteção dos logs e homologação com os provedores reais. Na homologação, valide também o rate limit com o IP de saída do Web.
- Homologue o envio real dos três templates no Resend com destinatários de teste e domínio verificado. Confira os links de recuperação, verificação e convite no Web e o tratamento de convite persistido com `502` ao integrar a interface.

## Validation

- Revise o diff e execute `git diff --check`. Para alterações de documentação, revise também os links e os comandos citados.
- Em alterações de código, execute os testes direcionados, TypeScript e Biome nos arquivos ou pacotes afetados. Adicione testes de regressão quando a cobertura existente não exercitar o comportamento corrigido.
- Amplie a validação conforme o impacto. Em mudanças transversais, use as suítes dos pacotes afetados com `pnpm --filter @controlizze/api test run` e `pnpm --filter @controlizze/web test`. Verifique o OpenAPI gerado em mudanças HTTP e execute `pnpm --filter @controlizze/web build` quando a alteração afetar a aplicação Web ou sua integração com a API.
- Use `.env.test` e confirme a conexão com `controlizze-db-test` na porta `5433` antes de executar testes de integração. Use PostgreSQL real para verificar locks, constraints e transações, e simule serviços externos.
- Em alterações de schema, use o fluxo versionado do Drizzle Kit. Preserve migrations anteriores e valide a aplicação no banco isolado, com dados preexistentes e em base vazia.
- Informe quais verificações foram executadas, seus resultados e as limitações. Reporte falhas preexistentes separadamente.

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
