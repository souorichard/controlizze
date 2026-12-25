import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test, vi } from 'vitest'
import { FrequencySelect } from './frequency-select'
import { StatusSelect } from './status-select'
import { TypeSelect } from './type-select'

const { select, trigger, selectValue, item } = vi.hoisted(() => ({
  select: vi.fn(
    (props: {
      value?: string
      disabled?: boolean
      onValueChange?: (value: string) => void
      children: ReactNode
    }) => props.children,
  ),
  trigger: vi.fn(
    (props: {
      disabled?: boolean
      onClear?: () => void
      children: ReactNode
    }) => props.children,
  ),
  selectValue: vi.fn((_props: { placeholder: string }) => null),
  item: vi.fn(
    (props: { value: string; children: ReactNode }) => props.children,
  ),
}))

vi.mock('@/components/ui/select', () => ({
  Select: select,
  SelectTrigger: trigger,
  SelectValue: selectValue,
  SelectContent: ({ children }: { children: ReactNode }) => children,
  SelectGroup: ({ children }: { children: ReactNode }) => children,
  SelectItem: item,
}))

describe.each([
  {
    name: 'TypeSelect',
    Component: TypeSelect,
    domainProps: {},
    allValue: 'all-types',
    allLabel: 'All types',
    placeholder: 'Select type',
    options: ['income', 'expense'],
    selectedValue: 'expense',
  },
  {
    name: 'StatusSelect for transactions',
    Component: StatusSelect,
    domainProps: {},
    allValue: 'all-statuses',
    allLabel: 'All statuses',
    placeholder: 'Select status',
    options: ['pending', 'paid', 'canceled'],
    selectedValue: 'paid',
  },
  {
    name: 'StatusSelect for recurrences',
    Component: StatusSelect,
    domainProps: { isRecurrence: true },
    allValue: 'all-statuses',
    allLabel: 'All statuses',
    placeholder: 'Select status',
    options: ['active', 'paused', 'canceled'],
    selectedValue: 'active',
  },
  {
    name: 'FrequencySelect',
    Component: FrequencySelect,
    domainProps: {},
    allValue: 'all-frequencies',
    allLabel: 'All frequencies',
    placeholder: 'Select frequency',
    options: ['daily', 'weekly', 'monthly', 'yearly'],
    selectedValue: 'monthly',
  },
])('$name', ({
  Component,
  domainProps,
  allValue,
  allLabel,
  placeholder,
  options,
  selectedValue,
}) => {
  function render(props: {
    includeAll?: boolean
    value?: string
    disabled?: boolean
    onValueChange?: (value: string) => void
  }) {
    select.mockClear()
    trigger.mockClear()
    selectValue.mockClear()
    item.mockClear()
    renderToStaticMarkup(createElement(Component, { ...props, ...domainProps }))

    return {
      control: select.mock.calls[0][0],
      button: trigger.mock.calls[0][0],
      items: item.mock.calls.map(([option]) => option),
    }
  }

  test.each([
    undefined,
    '',
  ])('selects the default item with a filter value of %j', (value) => {
    const onValueChange = vi.fn()
    const { control, button, items } = render({
      includeAll: true,
      value,
      onValueChange,
    })

    expect(control.value).toBe(allValue)
    expect(
      items.find((option) => option.value === control.value),
    ).toMatchObject({
      value: allValue,
      children: allLabel,
    })
    expect(items.map((option) => option.value)).toEqual([allValue, ...options])
    expect(button.onClear).toBeUndefined()
    expect(onValueChange).not.toHaveBeenCalled()
  })

  test('emits a specific value and clears it through either control', () => {
    const onValueChange = vi.fn()
    const defaultSelection = render({ includeAll: true, onValueChange })
    defaultSelection.control.onValueChange?.(selectedValue)
    expect(onValueChange).toHaveBeenLastCalledWith(selectedValue)

    const selection = render({
      includeAll: true,
      value: selectedValue,
      onValueChange,
    })
    expect(selection.control.value).toBe(selectedValue)
    expect(selection.button.onClear).toBeTypeOf('function')

    selection.control.onValueChange?.(allValue)
    selection.button.onClear?.()
    expect(onValueChange.mock.calls).toEqual([[selectedValue], [''], ['']])

    const cleared = render({ includeAll: true, value: '', onValueChange })
    expect(cleared.control.value).toBe(allValue)
    expect(cleared.button.onClear).toBeUndefined()
  })

  test('hides the clear button when disabled or missing a callback', () => {
    const disabled = render({
      includeAll: true,
      value: selectedValue,
      disabled: true,
      onValueChange: vi.fn(),
    })
    expect(disabled.control.disabled).toBe(true)
    expect(disabled.button.disabled).toBe(true)
    expect(disabled.button.onClear).toBeUndefined()

    const withoutCallback = render({ includeAll: true, value: selectedValue })
    expect(withoutCallback.button.onClear).toBeUndefined()
  })

  test('preserves the placeholder, initial value and callback in forms', () => {
    const onValueChange = vi.fn()
    const empty = render({ onValueChange })
    expect(empty.control.value).toBeUndefined()
    expect(selectValue.mock.calls[0][0].placeholder).toBe(placeholder)
    expect(empty.items.map((option) => option.value)).toEqual(options)
    expect(empty.button.onClear).toBeUndefined()

    const prefilled = render({ value: selectedValue, onValueChange })
    expect(prefilled.control.value).toBe(selectedValue)
    expect(prefilled.control.onValueChange).toBe(onValueChange)
    expect(prefilled.button.onClear).toBeUndefined()
    expect(onValueChange).not.toHaveBeenCalled()
  })
})
