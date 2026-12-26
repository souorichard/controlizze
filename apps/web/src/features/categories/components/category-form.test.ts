import { QueryClient } from '@tanstack/react-query'
import { type ComponentProps, createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  createFormControl,
  type FormState,
  type SubmitHandler,
  type UseFormProps,
} from 'react-hook-form'
import { toast } from 'sonner'
import { beforeEach, expect, test, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import type { ActionResponse } from '@/interfaces/action'
import type { Category } from '@/interfaces/category'
import { invalidateCategoryData } from '@/lib/financial-cache'
import { createCategoryAction, updateCategoryAction } from '../actions'
import type { CategoryData } from '../schema'
import { CategoryForm } from './category-form'

const { back, replace, useFormMock, handleSubmit } = vi.hoisted(() => ({
  back: vi.fn(),
  replace: vi.fn(),
  useFormMock: vi.fn(),
  handleSubmit:
    vi.fn<(onValid: SubmitHandler<CategoryData>) => () => Promise<void>>(),
}))

const queryClient = new QueryClient()

vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useQueryClient: () => queryClient,
}))
vi.mock('next/navigation', () => ({ useRouter: () => ({ back, replace }) }))
vi.mock('react-hook-form', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-hook-form')>()),
  useForm: useFormMock,
}))
vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn(), warning: vi.fn() },
}))
vi.mock('@/components/intercepted-dialog-content', () => ({
  useInterceptedDialogClose: () => undefined,
}))
vi.mock('@/hooks/use-org', () => ({ useOrg: () => 'office' }))
vi.mock('@/lib/financial-cache', () => ({
  invalidateCategoryData: vi.fn(),
}))
vi.mock('../actions', () => ({
  createCategoryAction: vi.fn(),
  updateCategoryAction: vi.fn(),
}))

const conflict = 'A category with this name already exists'
const paletteColor = 'var(--chart-1)'
const legacyColor = '#aB120fEE'
const category: Category = {
  id: 'category-id',
  name: 'Original',
  slug: 'original',
  color: legacyColor,
  transactionsCount: 0,
  incomesCount: 0,
  expensesCount: 0,
  isLastUsed: false,
  owner: null,
  createdAt: '2026-12-26T12:00:00.000Z',
}

type TestForm = ReturnType<typeof createFormControl<CategoryData>>
let form: TestForm | undefined
let formState: Pick<
  FormState<CategoryData>,
  'errors' | 'isDirty' | 'isSubmitting'
>

beforeEach(() => {
  vi.resetAllMocks()
  form = undefined
  formState = { errors: {}, isDirty: false, isSubmitting: false }
  vi.mocked(invalidateCategoryData).mockResolvedValue(undefined)
  useFormMock.mockImplementation((options: UseFormProps<CategoryData>) => {
    if (!form) {
      form = createFormControl<CategoryData>(options)
      const subscribedState = {
        errors: true,
        isDirty: true,
        isSubmitting: true,
      }
      form.subscribe({
        formState: subscribedState,
        callback: (state) => {
          formState = {
            errors: state.errors ?? formState.errors,
            isDirty: state.isDirty ?? formState.isDirty,
            isSubmitting: state.isSubmitting ?? formState.isSubmitting,
          }
        },
      })
    }
    return { ...form, formState, handleSubmit }
  })
  handleSubmit.mockImplementation((callback) =>
    currentForm().handleSubmit(callback),
  )
})

function currentForm() {
  if (!form) throw new Error('Render the category form first')
  return form
}

function render(props: ComponentProps<typeof CategoryForm> = {}) {
  return renderToStaticMarkup(
    createElement(TooltipProvider, null, createElement(CategoryForm, props)),
  )
}

function submit() {
  const result = handleSubmit.mock.results.at(-1)
  if (result?.type !== 'return') throw new Error('Expected a submit handler')
  return result.value()
}

function enterName(value: string) {
  return currentForm()
    .register('name')
    .onChange({
      target: { name: 'name', value },
      type: 'change',
    })
}

function hasDescription(
  html: string,
  field: string | undefined,
  message: string,
) {
  expect(field).toContain('aria-invalid="true"')
  const ids = field?.match(/aria-describedby="([^"]+)"/)?.[1].split(' ') ?? []
  expect(
    ids.some((id) =>
      html.includes(
        `id="${id}" role="alert"><p class="text-sm text-destructive">${message}</p>`,
      ),
    ),
  ).toBe(true)
}

const nameField = /<input(?=[^>]*name="name")[^>]*>/
const colorGroup = /<div(?=[^>]*role="radiogroup")[^>]*>/
const radioButtons = /<button(?=[^>]*role="radio")[^>]*>/g

test.each([
  false,
  true,
])('keeps a 409 in the Name field and accepts a correction (editing: %s)', async (editing) => {
  const props = editing ? { category, isDialog: true } : {}
  const action = editing ? updateCategoryAction : createCategoryAction
  vi.mocked(action)
    .mockResolvedValueOnce({ success: false, status: 409, message: conflict })
    .mockResolvedValueOnce({ success: true })

  render(props)
  await enterName('Existing category')
  if (!editing)
    currentForm().setValue('color', paletteColor, { shouldDirty: true })
  await submit()

  const failed = render(props)
  hasDescription(failed, failed.match(nameField)?.[0], conflict)
  expect(failed.split(conflict)).toHaveLength(2)
  expect(currentForm().getValues()).toEqual({
    name: 'Existing category',
    color: editing ? legacyColor : paletteColor,
  })
  if (!editing)
    expect(failed).toMatch(
      /<button(?=[^>]*aria-checked="true")(?=[^>]*aria-label="Red")[^>]*>/,
    )
  expect(toast.error).not.toHaveBeenCalled()
  expect(invalidateCategoryData).not.toHaveBeenCalled()
  expect(back).not.toHaveBeenCalled()
  expect(replace).not.toHaveBeenCalled()

  await enterName('Corrected category')
  expect(render(props)).not.toContain(conflict)
  await submit()

  const values = {
    name: 'Corrected category',
    color: editing ? legacyColor : paletteColor,
  }
  expect(action).toHaveBeenCalledTimes(2)
  expect(action).toHaveBeenLastCalledWith(
    ...(editing ? ['office', category.id, values] : ['office', values]),
  )
  expect(invalidateCategoryData).toHaveBeenCalledExactlyOnceWith(
    queryClient,
    'office',
    editing ? 'update' : 'create',
  )
  if (editing) expect(back).toHaveBeenCalledOnce()
  else
    expect(replace).toHaveBeenCalledExactlyOnceWith('/orgs/office/categories')
})

const nameIssue = { path: ['name'], message: 'Choose a different name' }
const colorIssue = { path: ['color'], message: 'Choose a different color' }

test.each([
  { fields: 'name', errors: [nameIssue] },
  { fields: 'color', errors: [colorIssue] },
  { fields: 'name and color', errors: [nameIssue, colorIssue] },
])('associates API errors for $fields with their fields', async ({
  errors,
}) => {
  const props = { category }
  vi.mocked(updateCategoryAction).mockResolvedValueOnce({
    success: false,
    status: 400,
    message: 'Validation error',
    errors,
  })

  render(props)
  await enterName('Draft')
  await submit()
  const html = render(props)

  const fields = { name: nameField, color: colorGroup }
  for (const [field, matcher] of Object.entries(fields)) {
    const issue = errors.find(({ path }) => path[0] === field)
    const tag = html.match(matcher)?.[0]
    if (issue) hasDescription(html, tag, issue.message)
    else expect(tag).toContain('aria-invalid="false"')
  }
  expect(toast.error).not.toHaveBeenCalled()
  expect(invalidateCategoryData).not.toHaveBeenCalled()
  const colorDescription = html
    .match(colorGroup)?.[0]
    .match(/aria-describedby="([^"]+)"/)?.[1]
  const legacyId = colorDescription?.split(' ')[0]
  expect(html).toMatch(
    new RegExp(`id="${legacyId}"[^>]*>.*?Current color ${legacyColor}`),
  )
  expect(html.match(radioButtons)).toHaveLength(20)
  expect(
    html
      .match(radioButtons)
      ?.every((radio) => radio.includes('aria-checked="false"')),
  ).toBe(true)

  await enterName('Corrected name')
  const corrected = render(props)
  expect(corrected).not.toContain(nameIssue.message)
  if (errors.includes(colorIssue)) {
    expect(corrected).toContain(colorIssue.message)
    currentForm().setValue('color', paletteColor, {
      shouldDirty: true,
    })
    await currentForm().trigger('color')
    expect(render(props)).not.toContain(colorIssue.message)
  }
})

test('keeps general failures in a single toast and clears prior field feedback on a new submission', async () => {
  vi.mocked(createCategoryAction)
    .mockResolvedValueOnce({ success: false, status: 409, message: conflict })
    .mockResolvedValueOnce({
      success: false,
      status: 403,
      message: 'Permission denied',
    })
    .mockRejectedValueOnce(new Error('Server Action unavailable'))

  render()
  await enterName('Draft')
  currentForm().setValue('color', paletteColor, { shouldDirty: true })
  await submit()
  expect(render()).toContain(conflict)

  await submit()
  expect(render()).not.toContain(conflict)
  expect(toast.error).toHaveBeenCalledExactlyOnceWith('Permission denied')

  await submit()
  expect(toast.error).toHaveBeenCalledTimes(2)
  expect(toast.error).toHaveBeenLastCalledWith('Something went wrong')
  expect(currentForm().getValues()).toEqual({
    name: 'Draft',
    color: paletteColor,
  })
  expect(invalidateCategoryData).not.toHaveBeenCalled()
  expect(replace).not.toHaveBeenCalled()
})

test('disables the name, color options and dialog controls while submitting', async () => {
  const { promise, resolve } = Promise.withResolvers<ActionResponse>()
  vi.mocked(createCategoryAction).mockReturnValueOnce(promise)
  const props = { isDialog: true }
  render(props)
  await enterName('Draft')
  currentForm().setValue('color', paletteColor, { shouldDirty: true })

  const pending = submit()
  await vi.waitFor(() => expect(createCategoryAction).toHaveBeenCalledOnce())
  const html = render(props)
  expect(html.match(nameField)?.[0]).toContain('disabled=""')
  const radios = html.match(radioButtons)
  expect(radios).toHaveLength(20)
  expect(radios?.every((radio) => radio.includes('disabled=""'))).toBe(true)
  expect(html).toMatch(/<button(?=[^>]*type="submit")[^>]*disabled=""/)
  expect(html).toMatch(/<button[^>]*disabled=""[^>]*>Cancel<\/button>/)

  resolve({ success: false, status: 409, message: conflict })
  await pending
  const returned = render(props)
  expect(returned.match(nameField)?.[0]).not.toContain('disabled=""')
  expect(returned).toContain(conflict)
  expect(back).not.toHaveBeenCalled()
})
