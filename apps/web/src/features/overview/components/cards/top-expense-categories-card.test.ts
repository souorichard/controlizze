import {
  cloneElement,
  createElement,
  type ReactElement,
  type ReactNode,
} from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import { TopExpenseCategoriesCard } from './top-expense-categories-card'

const { pie } = vi.hoisted(() => ({
  pie: vi.fn<
    (_props: {
      data: { chartKey: string; fill: string }[]
      nameKey: string
      children: ReactNode
    }) => void
  >(),
}))

vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children: ReactNode }) => children,
  PieChart: ({ children }: { children: ReactNode }) => children,
  Pie: (props: Parameters<typeof pie>[0]) => {
    pie(props)
    return createElement('svg', null, props.children)
  },
  Label: ({
    content,
  }: {
    content: (props: { viewBox: { cx: number; cy: number } }) => ReactNode
  }) => content({ viewBox: { cx: 70, cy: 70 } }),
  Legend: () => null,
  Tooltip: ({
    content,
  }: {
    content: ReactElement<{ active: boolean; payload: object[] }>
  }) =>
    cloneElement(content, {
      active: true,
      payload: [
        {
          name: 'category-1',
          dataKey: 'amount',
          value: 60,
          payload: { chartKey: 'category-1', fill: '#6b7280' },
        },
      ],
    }),
}))

test('uses independent slices and safe colors without generating chart CSS', () => {
  const html = renderToStaticMarkup(
    createElement(TopExpenseCategoriesCard, {
      data: {
        totalAmount: 200,
        categories: [
          {
            category: 'Others',
            amount: 80,
            percentage: 40,
            color: 'var(--chart-10)',
          },
          { category: 'Others', amount: 60, percentage: 30, color: 'red' },
          {
            category: 'Uncategorized',
            amount: 40,
            percentage: 20,
            color: '#aBcD',
          },
          {
            category: 'Uncategorized',
            amount: 20,
            percentage: 10,
            color: '#6b7280',
          },
        ],
      },
      refetch: vi.fn(),
    }),
  )
  const [[{ data, nameKey }]] = pie.mock.calls

  expect(nameKey).toBe('chartKey')
  expect(data.map(({ chartKey, fill }) => [chartKey, fill])).toEqual([
    ['category-0', 'var(--chart-10)'],
    ['category-1', '#6b7280'],
    ['category-2', '#aBcD'],
    ['category-3', '#6b7280'],
  ])
  expect(html).not.toContain('<style')
  expect(html.match(/>Others<\/span>/g)).toHaveLength(2)
  expect(html.match(/>Uncategorized<\/span>/g)).toHaveLength(2)
  expect(html).toContain('Others (30%)')
  expect(html).toContain('40%')
  expect(html).toContain('20%')
  expect(html).toContain('200,00')
  expect(html).toContain('Total expenses')
})

test('keeps the neutral colors sent by the API for Others and Uncategorized', () => {
  const html = renderToStaticMarkup(
    createElement(TopExpenseCategoriesCard, {
      data: {
        totalAmount: 150,
        categories: [
          {
            category: 'Uncategorized',
            amount: 120,
            percentage: 80,
            color: '#6b7280',
          },
          { category: 'Others', amount: 30, percentage: 20, color: '#6b7280' },
        ],
      },
      refetch: vi.fn(),
    }),
  )

  for (const label of ['Others', 'Uncategorized']) {
    expect(html).toContain(
      `style="background-color:#6b7280"></span><span class="wrap-anywhere">${label}</span>`,
    )
  }
})
