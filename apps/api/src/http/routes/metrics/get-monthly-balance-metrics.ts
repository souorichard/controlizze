import dayjs from 'dayjs'
import { sql } from 'drizzle-orm'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import z from 'zod'

import { db } from '../../../db/index.ts'
import { schema } from '../../../db/schema/index.ts'
import { centsToReal } from '../../../utils/amount-converter.ts'
import { auth } from '../../middlewares/auth.ts'

type MonthlyBalance = {
  month: string
  incomes: number
  expenses: number
}

type OpeningBalance = {
  balance: number
}

export const getMonthlyBalanceMetrics: FastifyPluginAsyncZod = async (app) => {
  app.register(auth).get(
    '/',
    {
      schema: {
        tags: ['Metrics'],
        summary: 'Get monthly organization balance evolution',
        security: [{ bearerAuth: [] }],
        params: z.object({
          slug: z.string(),
        }),
        querystring: z.object({
          months: z.coerce.number().int().min(1).max(12).optional().default(6),
        }),
        response: {
          200: z.object({
            balances: z.array(
              z.object({
                date: z.date(),
                amount: z.number(),
              }),
            ),
          }),
        },
      },
    },
    async (request) => {
      const { slug } = request.params
      const { months } = request.query

      const userId = await request.getCurrentUserId()
      await request.verifyEmailVerification(userId)
      const { org } = await request.getUserMembership(slug, userId)

      const currentMonth = dayjs().startOf('month')
      const nextMonth = currentMonth.add(1, 'month')
      const startDate = currentMonth.subtract(months - 1, 'months')

      const [openingResult, monthlyResult] = await Promise.all([
        db.execute<OpeningBalance>(sql`
          SELECT
            COALESCE(SUM(CASE WHEN ${schema.transactions.type} = 'INCOME' THEN ${schema.transactions.amount} ELSE -${schema.transactions.amount} END), 0) as balance
          FROM ${schema.transactions}
          WHERE ${schema.transactions.orgId} = ${org.id}
            AND ${schema.transactions.status} != 'CANCELED'
            AND ${schema.transactions.transactionDate} < ${startDate.toDate()}
        `),
        db.execute<MonthlyBalance>(sql`
          SELECT
            TO_CHAR(
              ${schema.transactions.transactionDate} AT TIME ZONE 'America/Sao_Paulo',
              'YYYY-MM'
            ) AS month,
            COALESCE(SUM(CASE WHEN ${schema.transactions.type} = 'INCOME' THEN ${schema.transactions.amount} ELSE 0 END), 0) as incomes,
            COALESCE(SUM(CASE WHEN ${schema.transactions.type} = 'EXPENSE' THEN ${schema.transactions.amount} ELSE 0 END), 0) as expenses
          FROM ${schema.transactions}
          WHERE ${schema.transactions.orgId} = ${org.id}
            AND ${schema.transactions.status} != 'CANCELED'
            AND ${schema.transactions.transactionDate} >= ${startDate.toDate()}
            AND ${schema.transactions.transactionDate} < ${nextMonth.toDate()}
          GROUP BY month
          ORDER BY month ASC
        `),
      ])

      const resultsByMonth = new Map(
        (monthlyResult.rows as MonthlyBalance[]).map((item) => [
          item.month,
          item,
        ]),
      )

      let runningBalance = Number(
        (openingResult.rows as OpeningBalance[])[0]?.balance ?? 0,
      )

      const balances = Array.from({ length: months }, (_, index) => {
        const month = startDate.add(index, 'month')

        const item = resultsByMonth.get(month.format('YYYY-MM'))

        runningBalance +=
          Number(item?.incomes ?? 0) - Number(item?.expenses ?? 0)

        return {
          date: month.toDate(),
          amount: centsToReal(runningBalance),
        }
      })

      return { balances }
    },
  )
}
