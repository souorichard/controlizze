import type { Dialog as DialogPrimitive } from 'radix-ui'
import { type ComponentProps, createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, expect, test, vi } from 'vitest'
import {
  InterceptedDialog,
  InterceptedDialogContent,
  useInterceptedDialogClose,
} from './intercepted-dialog-content'
import type { Dialog } from './ui/dialog'

const { back, dialogRoot, content, setIsSubmitting, useState, closeFromForm } =
  vi.hoisted(() => ({
    back: vi.fn(),
    dialogRoot: vi.fn<(props: ComponentProps<typeof Dialog>) => ReactNode>(),
    content:
      vi.fn<
        (props: ComponentProps<typeof DialogPrimitive.Content>) => ReactNode
      >(),
    setIsSubmitting: vi.fn(),
    useState: vi.fn(),
    closeFromForm: vi.fn<(close: (() => void) | undefined) => void>(),
  }))

vi.mock('next/navigation', () => ({ useRouter: () => ({ back }) }))
vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  useState,
}))
vi.mock('radix-ui', async (importOriginal) => {
  const radix = await importOriginal<typeof import('radix-ui')>()
  return {
    ...radix,
    Dialog: {
      ...radix.Dialog,
      Content: content,
      Close: ({ children }: { children: ReactNode }) => children,
    },
  }
})
vi.mock('./ui/dialog', () => ({
  Dialog: dialogRoot,
  DialogOverlay: () => null,
  DialogPortal: ({ children }: { children: ReactNode }) => children,
}))

beforeEach(() => {
  vi.resetAllMocks()
  useState.mockReturnValue([false, setIsSubmitting])
  dialogRoot.mockImplementation(({ children }) => children)
  content.mockImplementation(({ children }) => children)
})

function Form() {
  closeFromForm(useInterceptedDialogClose(false))
  return createElement('input')
}

function renderDialog() {
  return renderToStaticMarkup(
    createElement(InterceptedDialog, null, createElement(Form)),
  )
}

function root() {
  const props = dialogRoot.mock.lastCall?.[0]
  if (!props?.onOpenChange) throw new Error('Expected a controlled dialog')
  return { ...props, onOpenChange: props.onOpenChange }
}

test('requests navigation once when Radix dismisses the dialog', () => {
  const html = renderDialog()
  const { open, onOpenChange } = root()

  expect(open).toBe(true)
  expect(html).toContain('>Close</span>')
  onOpenChange(true)
  expect(back).not.toHaveBeenCalled()
  onOpenChange(false)
  onOpenChange(false)
  closeFromForm.mock.lastCall?.[0]?.()
  expect(back).toHaveBeenCalledExactlyOnceWith()
})

test('keeps the intercepted dialog open on pointer events outside', () => {
  renderDialog()
  const pointerDownOutside = content.mock.lastCall?.[0].onPointerDownOutside
  if (!pointerDownOutside)
    throw new Error('Expected a pointer dismissal protection')

  const event = new CustomEvent<
    Parameters<typeof pointerDownOutside>[0]['detail']
  >('dismissableLayer.pointerDownOutside', { cancelable: true })
  pointerDownOutside(event)
  expect(event.defaultPrevented).toBe(true)
  expect(back).not.toHaveBeenCalled()
})

test('blocks dismissals while submitting and allows the success callback to return', () => {
  useState.mockReturnValue([true, setIsSubmitting])
  const html = renderDialog()
  const { onOpenChange } = root()

  expect(html).toMatch(/<button\b[^>]*disabled=""[^>]*>/)
  onOpenChange(false)
  expect(back).not.toHaveBeenCalled()

  const canClose = closeFromForm.mock.lastCall?.[0]
  expect(canClose).toBeTypeOf('function')
  canClose?.()
  onOpenChange(false)
  expect(back).toHaveBeenCalledExactlyOnceWith()
})

test('retains the explicit Close control for content used outside the financial wrapper', () => {
  const html = renderToStaticMarkup(createElement(InterceptedDialogContent))

  expect(html).toContain('>Close</span>')
  expect(html).not.toContain('disabled=')
  expect(dialogRoot).not.toHaveBeenCalled()
  expect(content.mock.lastCall?.[0].onPointerDownOutside).toBeUndefined()
})
