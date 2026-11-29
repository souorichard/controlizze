import { Resend } from 'resend'
import { env } from '../../env.ts'

const resend = new Resend(env.RESEND_API_KEY)
const from = `Controlizze <${env.RESEND_FROM_EMAIL ?? 'onboarding@resend.dev'}>`

export async function sendEmail(
  type: 'invite' | 'password_recovery' | 'email_verification',
  message: { to: string; subject: string; html: string },
): Promise<boolean> {
  try {
    const { data, error } = await resend.emails.send({ from, ...message })

    if (!error && data?.id) {
      return true
    }

    console.error('Email delivery failed', {
      type,
      reason: error ? 'provider_rejected' : 'missing_message_id',
    })
  } catch {
    console.error('Email delivery failed', {
      type,
      reason: 'provider_exception',
    })
  }

  return false
}
