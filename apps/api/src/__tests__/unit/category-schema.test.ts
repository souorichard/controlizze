import { expect, test } from 'vitest'
import { categorySchema } from '../../http/routes/categories/category-schema.ts'

const validName = 'Office'
const validColor = 'var(--chart-1)'

test.each([
  ['  Café  e chá  ', 'Café  e chá'],
  [' A ', 'A'],
  [' 7 ', '7'],
  ['!Food?', '!Food?'],
  ['All', 'All'],
  ['A'.repeat(300), 'A'.repeat(300)],
])('normalizes the category name %j', (name, expected) => {
  expect(categorySchema.parse({ name, color: validColor }).name).toBe(expected)
})

test.each([
  '',
  '  \t ',
  '...!?',
  '_',
  '東京',
  undefined,
  42,
])('rejects a category name without a supported letter or digit: %j', (name) => {
  const result = categorySchema.safeParse({ name, color: validColor })
  expect(result.error?.issues[0]?.path).toEqual(['name'])
})

test.each([
  ...Array.from({ length: 20 }, (_, index) => `var(--chart-${index + 1})`),
  '#Ab0',
  '#Ab01',
  '#aB120f',
  '#aB120fEE',
])('accepts the category color %j', (color) => {
  expect(categorySchema.parse({ name: validName, color }).color).toBe(color)
})

test.each([
  '',
  'var(--chart-0)',
  'var(--chart-21)',
  'var(--chart-01)',
  'var(--CHART-1)',
  'var(--chart-1, red)',
  'var(--other)',
  'red',
  'rgb(20 40 60)',
  'url(example.png)',
  '#12',
  '#12345',
  '#1234567',
  '#123456789',
  '#xyz',
  '#123 ',
  '#123\n',
  undefined,
  42,
])('rejects the category color %j', (color) => {
  const result = categorySchema.safeParse({ name: validName, color })
  expect(result.error?.issues[0]?.path).toEqual(['color'])
})
