import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { signup } from '@/schemas/auth.schema'
import { createAccount } from '@/services/auth/auth.service'
import { ApiError } from '@/services/api/ApiError'
import type { SignupValues } from '@/types/auth.types'

export function useSignup(player: boolean) {
  const [created, setCreated] = useState<Awaited<ReturnType<typeof createAccount>>>()
  const form = useForm<SignupValues>({ resolver: zodResolver(signup), defaultValues: { role: player ? 'USER' : 'OPERATOR' } })
  const client = useQueryClient()
  const submit = form.handleSubmit(async values => {
    try {
      if (player !== (values.role === 'USER')) throw new Error('Unexpected account type')
      setCreated(await createAccount(values))
      form.reset()
      void client.invalidateQueries({ queryKey: ['admin'] })
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 0
      const message = player && status === 409 ? 'The registration request could not be confirmed.'
        : status === 429 && error instanceof ApiError ? error.message
        : status === 409 ? 'Account conflict. Check whether this email is already registered.'
        : status === 403 ? 'Staff creation requires additional access.'
        : status === 400 ? 'The server rejected these account details. Check all fields.'
        : 'Could not confirm account creation. Check the directory before retrying.'
      form.setError('root', { message })
    }
  })
  return { ...form, submit, created }
}
