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