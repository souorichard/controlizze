import { hash } from 'bcryptjs'
import { uuidv7 } from 'uuidv7'
import { env } from '../env.ts'
import { getMetricsMonthPeriod } from '../services/metrics/get-metrics-month-period.ts'
import {
  calculateNextExecutionDate,
  parseRecurrenceDateInput,
} from '../services/recurrences/calculate-next-execution-date.ts'
import { realToCents } from '../utils/amount-converter.ts'
import { createAvatar } from '../utils/create-avatar.ts'
import { createSlug } from '../utils/create-slug.ts'
import { db } from './index.ts'
import { schema } from './schema/index.ts'

type SeedTransaction = Omit<
  typeof schema.transactions.$inferInsert,
  'id' | 'orgId' | 'ownerId'
> & { ownerId?: string }

function dateInMonth(month: string, day: number) {
  const date = parseRecurrenceDateInput(
    `${month}-${String(day).padStart(2, '0')}T09:00:00`,
  )

  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) {
    throw new Error('Invalid demo transaction date.')
  }

  return date
}

async function seed() {
  const databaseUrl = new URL(env.DATABASE_URL)
  if (
    env.NODE_ENV === 'production' ||
    !['localhost', '127.0.0.1', '[::1]'].includes(databaseUrl.hostname) ||
    databaseUrl.searchParams.has('host')
  ) {
    throw new Error(
      'The demo seed requires a local database outside production.',
    )
  }

  const now = new Date()
  const {
    months: [
      fiveMonthsAgo,
      fourMonthsAgo,
      threeMonthsAgo,
      twoMonthsAgo,
      previousMonth,
      currentMonth,
    ],
  } = getMetricsMonthPeriod(6, now)

  const recordedThisMonth = (day: number) =>
    new Date(
      Math.min(dateInMonth(currentMonth.key, day).getTime(), now.getTime()),
    )

  const marina = {
    id: uuidv7(),
    name: 'John Doe',
    email: 'john@example.com',
    role: 'admin',
    emailVerifiedAt: now,
  } as const
  const rafael = {
    id: uuidv7(),
    name: 'Rafael Nunes',
    email: 'rafael@example.com',
    role: 'admin',
    emailVerifiedAt: now,
  } as const
  const luiza = {
    id: uuidv7(),
    name: 'Luiza Prado',
    email: 'luiza@example.com',
    role: 'member',
    emailVerifiedAt: now,
  } as const
  const users = [marina, rafael, luiza]
  const passwordHash = await hash('password_123', 8)

  const organization = {
    id: uuidv7(),
    name: 'Oficina Ipê Móveis',
    description:
      'Marcenaria de Campinas (SP) que fabrica e instala móveis sob medida para residências e comércios locais.',
    ownerId: marina.id,
  }
  const orgId = organization.id

  const categories = {
    projects: {
      id: uuidv7(),
      name: 'Projetos sob medida',
      color: 'var(--chart-14)',
    },
    maintenance: {
      id: uuidv7(),
      name: 'Reparos e ajustes',
      color: 'var(--chart-9)',
    },
    materials: {
      id: uuidv7(),
      name: 'Madeira e ferragens',
      color: 'var(--chart-4)',
    },
    equipment: {
      id: uuidv7(),
      name: 'Máquinas e ferramentas',
      color: 'var(--chart-2)',
    },
    rent: {
      id: uuidv7(),
      name: 'Aluguel da oficina',
      color: 'var(--chart-17)',
    },
    labor: {
      id: uuidv7(),
      name: 'Montagem terceirizada',
      color: 'var(--chart-20)',
    },
    accounting: {
      id: uuidv7(),
      name: 'Contabilidade',
      color: 'var(--chart-15)',
    },
    freight: {
      id: uuidv7(),
      name: 'Fretes e entregas',
      color: 'var(--chart-12)',
    },
    electricity: {
      id: uuidv7(),
      name: 'Energia elétrica',
      color: 'var(--chart-6)',
    },
  }

  const schedule = {
    startDate: previousMonth.start,
    frequency: 'monthly',
    interval: 1,
  } as const
  const recurrenceFields = {
    ...schedule,
    type: 'expense',
    status: 'active',
    orgId,
    ownerId: rafael.id,
    lastGeneratedAt: currentMonth.start,
    nextExecutionDate: calculateNextExecutionDate({
      ...schedule,
      date: currentMonth.start,
    }),
  } as const

  const rentId = uuidv7()
  const rent = {
    title: 'Aluguel da oficina no Jardim do Trevo',
    description: 'Mensalidade do galpão usado para produção e estoque.',
    categoryId: categories.rent.id,
    amount: 1800,
  }
  const accountingId = uuidv7()
  const accounting = {
    title: 'Honorários contábeis mensais',
    description:
      'Escrituração, folha de pagamento e emissão das guias fiscais.',
    categoryId: categories.accounting.id,
    amount: 480,
  }

  const transactions: SeedTransaction[] = [
    {
      title: 'Entrada do armário do apartamento no Cambuí',
      description: 'PIX de 50% para iniciar o corte e reservar a montagem.',
      type: 'income',
      categoryId: categories.projects.id,
      amount: 5500,
      status: 'paid',
      transactionDate: dateInMonth(fiveMonthsAgo.key, 9),
    },
    {
      title: 'MDF e ferragens para o apartamento no Cambuí',
      description: 'Chapas de MDF carvalho e corrediças para o armário.',
      type: 'expense',
      categoryId: categories.materials.id,
      amount: 2380,
      status: 'paid',
      transactionDate: dateInMonth(fiveMonthsAgo.key, 12),
      ownerId: luiza.id,
    },
    {
      title: 'Montagem do armário no Cambuí',
      description: 'Duas diárias de montagem e ajuste das portas no local.',
      type: 'expense',
      categoryId: categories.labor.id,
      amount: 1675,
      status: 'paid',
      transactionDate: dateInMonth(fourMonthsAgo.key, 11),
    },
    {
      title: 'Saldo do armário do apartamento no Cambuí',
      description: 'Parcela final de R$ 5.500 após a vistoria da instalação.',
      type: 'income',
      categoryId: categories.projects.id,
      amount: 5500,
      status: 'paid',
      transactionDate: dateInMonth(fourMonthsAgo.key, 14),
    },
    {
      title: 'Compra de seccionadora seminova',
      description: 'Compra à vista da máquina para ampliar o corte interno.',
      type: 'expense',
      categoryId: categories.equipment.id,
      amount: 8450,
      status: 'paid',
      transactionDate: dateInMonth(threeMonthsAgo.key, 8),
      ownerId: luiza.id,
    },
    {
      title: 'Ajuste dos expositores da Livraria Manacá',
      description: 'Troca de corrediças e reforço das prateleiras do balcão.',
      type: 'income',
      categoryId: categories.maintenance.id,
      amount: 2200,
      status: 'paid',
      transactionDate: dateInMonth(threeMonthsAgo.key, 21),
    },
    {
      title: 'Laminados e perfis para o balcão da Padaria Girassol',
      description: 'Compra de revestimento e perfis de acabamento do balcão.',
      type: 'expense',
      categoryId: categories.materials.id,
      amount: 3160,
      status: 'paid',
      transactionDate: dateInMonth(twoMonthsAgo.key, 6),
      ownerId: luiza.id,
    },
    {
      title: 'Entrega do balcão da Padaria Girassol',
      description:
        'Pagamento do pedido após a entrega e a conferência no salão.',
      type: 'income',
      categoryId: categories.projects.id,
      amount: 7700,
      status: 'paid',
      transactionDate: dateInMonth(twoMonthsAgo.key, 24),
    },
    {
      ...rent,
      type: 'expense',
      status: 'paid',
      recurrenceId: rentId,
      transactionDate: previousMonth.start,
      ownerId: rafael.id,
    },
    {
      ...accounting,
      type: 'expense',
      status: 'paid',
      recurrenceId: accountingId,
      transactionDate: previousMonth.start,
      ownerId: rafael.id,
    },
    {
      title: 'Sinal dos armários da Clínica Horizonte',
      description: 'Entrada de 50% para os armários da recepção e das salas.',
      type: 'income',
      categoryId: categories.projects.id,
      amount: 8400,
      status: 'paid',
      transactionDate: dateInMonth(previousMonth.key, 16),
    },
    {
      ...rent,
      type: 'expense',
      status: 'paid',
      recurrenceId: rentId,
      transactionDate: currentMonth.start,
      ownerId: rafael.id,
    },
    {
      ...accounting,
      type: 'expense',
      status: 'pending',
      recurrenceId: accountingId,
      transactionDate: currentMonth.start,
      ownerId: rafael.id,
    },
    {
      title: 'Chapas e dobradiças para a Clínica Horizonte',
      description: 'Lote final de MDF branco e dobradiças com amortecimento.',
      type: 'expense',
      categoryId: categories.materials.id,
      amount: 2350,
      status: 'paid',
      transactionDate: recordedThisMonth(3),
      ownerId: luiza.id,
    },
    {
      title: 'Pedido duplicado de puxadores',
      description: 'Fornecedor cancelou o segundo pedido antes da cobrança.',
      type: 'expense',
      categoryId: categories.materials.id,
      amount: 690,
      status: 'canceled',
      transactionDate: recordedThisMonth(4),
      ownerId: luiza.id,
    },
    {
      title: 'Frete dos armários até a Clínica Horizonte',
      description:
        'Veículo com motorista para transportar os módulos embalados.',
      type: 'expense',
      categoryId: categories.freight.id,
      amount: 320,
      status: 'paid',
      transactionDate: recordedThisMonth(9),
      ownerId: luiza.id,
    },
    {
      title: 'Montagem dos armários da Clínica Horizonte',
      description: 'Serviço de dois montadores para fixação e alinhamento.',
      type: 'expense',
      categoryId: categories.labor.id,
      amount: 1250,
      status: 'paid',
      transactionDate: recordedThisMonth(10),
    },
    {
      title: 'Energia elétrica da marcenaria',
      description: 'Fatura das máquinas de corte, aspiração e iluminação.',
      type: 'expense',
      categoryId: categories.electricity.id,
      amount: 265.4,
      status: 'pending',
      transactionDate: dateInMonth(currentMonth.key, 12),
      ownerId: rafael.id,
    },
    {
      title: 'Saldo dos armários da Clínica Horizonte',
      description: 'Quitação dos 50% restantes após o aceite da instalação.',
      type: 'income',
      categoryId: categories.projects.id,
      amount: 8400,
      status: 'paid',
      transactionDate: recordedThisMonth(14),
    },
    {
      title: 'Entrada do gabinete do apartamento no Taquaral',
      description: 'Sinal de 40% para iniciar a fabricação do gabinete.',
      type: 'income',
      categoryId: categories.projects.id,
      amount: 2100,
      status: 'pending',
      transactionDate: dateInMonth(currentMonth.key, 22),
    },
  ]

  await db.transaction(async (tx) => {
    await tx.delete(schema.transactions)
    await tx.delete(schema.recurrences)
    await tx.delete(schema.members)
    await tx.delete(schema.categories)
    await tx.delete(schema.organizations)
    await tx.delete(schema.authAccounts)
    await tx.delete(schema.tokens)
    await tx.delete(schema.users)

    await tx.insert(schema.users).values(
      users.map(({ id, name, email }) => ({
        id,
        name,
        email,
        passwordHash,
        emailVerifiedAt: now,
        avatarUrl: createAvatar(name, 'bottts-neutral'),
      })),
    )
    await tx.insert(schema.organizations).values({
      ...organization,
      slug: createSlug(organization.name),
      avatarUrl: createAvatar(organization.name, 'glass'),
    })
    await tx
      .insert(schema.members)
      .values(users.map(({ id, role }) => ({ userId: id, orgId, role })))
    await tx.insert(schema.categories).values(
      Object.values(categories).map((category) => ({
        ...category,
        slug: createSlug(category.name),
        orgId,
        ownerId: marina.id,
      })),
    )
    await tx.insert(schema.recurrences).values(
      [
        { id: rentId, ...rent },
        { id: accountingId, ...accounting },
      ].map((recurrence) => ({
        ...recurrence,
        ...recurrenceFields,
        amount: realToCents(recurrence.amount),
      })),
    )
    await tx.insert(schema.transactions).values(
      transactions.map(({ ownerId = marina.id, amount, ...transaction }) => ({
        ...transaction,
        orgId,
        ownerId,
        amount: realToCents(amount),
      })),
    )
  })

  console.log(`Demo seed completed with ${transactions.length} transactions.`)
}

try {
  await seed()
} catch (error) {
  console.error('Database seed failed:', error)
  process.exitCode = 1
} finally {
  await db.$client.end()
}
