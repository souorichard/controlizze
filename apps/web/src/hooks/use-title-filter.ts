'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { type ReadonlyURLSearchParams, useRouter } from 'next/navigation'
import { type SubmitEvent, useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { useDebouncedCallback } from 'use-debounce'
import { z } from 'zod'
import { titleFilterSchema } from '@/interfaces/title-filter'

const titleFilterFormSchema = z.object({ title: titleFilterSchema })

interface PendingTitleSearch {
  href: string
  title: string
  draft: string
}

export function useTitleFilter(
  pathname: string,
  searchParams: ReadonlyURLSearchParams,
) {
  const router = useRouter()
  const query = searchParams.toString()
  const href = query ? `${pathname}?${query}` : pathname
  const titleResult = titleFilterSchema.safeParse(
    searchParams.get('title') ?? '',
  )
  const activeTitle = titleResult.success ? titleResult.data : ''
  const pendingSearches = useRef<PendingTitleSearch[]>([])
  const submissionVersion = useRef(0)
  const {
    register,
    handleSubmit,
    getValues,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(titleFilterFormSchema, undefined, { mode: 'sync' }),
    defaultValues: { title: activeTitle },
    shouldFocusError: false,
  })

  function submit(event?: SubmitEvent<HTMLFormElement>) {
    const version = submissionVersion.current
    const draft = getValues('title')

    return handleSubmit(({ title }) => {
      if (
        version !== submissionVersion.current ||
        getValues('title') !== draft
      ) {
        return
      }

      const pending = pendingSearches.current
      if (title === (pending.at(-1)?.title ?? activeTitle)) return

      const params = new URLSearchParams(query)
      if (title) {
        params.set('title', title)
      } else {
        params.delete('title')
      }
      if (title !== activeTitle) params.delete('page')

      const nextQuery = params.toString()
      const nextHref = nextQuery ? `${pathname}?${nextQuery}` : pathname
      pending.push({ href: nextHref, title, draft })
      router.replace(nextHref, { scroll: false })
    })(event)
  }

  const submitAfterDelay = useDebouncedCallback(submit, 500)

  useEffect(() => {
    const pending = pendingSearches.current
    const lastMatch = pending.findLastIndex((search) => search.href === href)

    if (lastMatch >= 0) {
      const { draft } = pending[lastMatch]
      pending.splice(0, lastMatch + 1)
      if (
        pending.length ||
        submitAfterDelay.isPending() ||
        getValues('title') !== draft
      ) {
        return
      }
    } else {
      pending.length = 0
    }

    submissionVersion.current += 1
    submitAfterDelay.cancel()
    reset({ title: activeTitle })
  }, [activeTitle, getValues, href, reset, submitAfterDelay])

  useEffect(() => {
    function cancelOnHistoryNavigation() {
      pendingSearches.current.length = 0
      submissionVersion.current += 1
      submitAfterDelay.cancel()
    }

    window.addEventListener('popstate', cancelOnHistoryNavigation)
    return () => {
      window.removeEventListener('popstate', cancelOnHistoryNavigation)
      submissionVersion.current += 1
      submitAfterDelay.cancel()
    }
  }, [submitAfterDelay])

  function clearTitle() {
    submissionVersion.current += 1
    submitAfterDelay.cancel()
    reset({ title: '' })
  }

  function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    submitAfterDelay.cancel()
    void submit(event)
  }

  return {
    activeTitle,
    titleField: register('title', {
      onChange: () => {
        submitAfterDelay()
      },
    }),
    titleError: errors.title?.message,
    onSubmit,
    clearTitle,
  }
}
