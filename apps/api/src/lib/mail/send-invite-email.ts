import { env } from '../../env.ts'
import { escapeHtml } from './escape-html.ts'
import { sendEmail } from './resend.ts'

const LOGO_URL = escapeHtml(`${env.WEB_URL}/logo-light.png`)

interface SendInviteEmailProps {
  to: string
  code: string
  orgName: string
  authorName: string | null
  role: string
}

export async function sendInviteEmail({
  to,
  code,
  orgName,
  authorName,
  role,
}: SendInviteEmailProps) {
  const inviteUrl = escapeHtml(
    `${env.WEB_URL}/invites?code=${encodeURIComponent(code)}`,
  )
  const organization = escapeHtml(orgName)
  const author = escapeHtml(authorName ?? 'Someone')
  const roleLabel = escapeHtml(
    role.charAt(0).toUpperCase() + role.slice(1).toLowerCase(),
  )

  const html = `<!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>You've been invited to ${organization}</title>
      </head>
      <body style="margin:0;padding:0;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Oxygen,sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:40px 16px;">
          <tr>
            <td align="center">
              <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">

                <!-- Logo -->
                <tr>
                  <td align="center" style="padding-bottom:24px;">
                    <img src="${LOGO_URL}" alt="Controlizze" width="140" style="display:block;" />
                  </td>
                </tr>

                <!-- Card -->
                <tr>
                  <td style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,0.08);">

                    <!-- Header -->
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="background:#6366f1;padding:32px 40px;">
                          <p style="margin:0;font-size:13px;font-weight:500;color:rgba(255,255,255,0.7);letter-spacing:0.08em;text-transform:uppercase;">Organization invite</p>
                          <h1 style="margin:8px 0 0;font-size:24px;font-weight:700;color:#ffffff;line-height:1.3;">${organization}</h1>
                        </td>
                      </tr>
                    </table>

                    <!-- Body -->
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding:36px 40px;">

                          <p style="margin:0 0 8px;font-size:15px;color:#71717a;">Hi there,</p>
                          <p style="margin:0 0 28px;font-size:15px;color:#18181b;line-height:1.7;">
                            <strong style="color:#18181b;">${author}</strong> has invited you to join
                            <strong style="color:#18181b;">${organization}</strong> on Controlizze as
                            <strong style="color:#6366f1;">${roleLabel}</strong>.
                          </p>

                          <!-- Role badge -->
                          <table cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
                            <tr>
                              <td style="background:#f4f4f5;border-radius:8px;padding:14px 20px;">
                                <table cellpadding="0" cellspacing="0">
                                  <tr>
                                    <td style="padding-right:16px;">
                                      <p style="margin:0;font-size:11px;color:#71717a;text-transform:uppercase;letter-spacing:0.06em;">Organization</p>
                                      <p style="margin:4px 0 0;font-size:14px;font-weight:600;color:#18181b;">${organization}</p>
                                    </td>
                                    <td style="border-left:1px solid #e4e4e7;padding-left:16px;">
                                      <p style="margin:0;font-size:11px;color:#71717a;text-transform:uppercase;letter-spacing:0.06em;">Role</p>
                                      <p style="margin:4px 0 0;font-size:14px;font-weight:600;color:#6366f1;">${roleLabel}</p>
                                    </td>
                                  </tr>
                                </table>
                              </td>
                            </tr>
                          </table>

                          <!-- CTA -->
                          <table cellpadding="0" cellspacing="0">
                            <tr>
                              <td style="background:#6366f1;border-radius:10px;">
                                <a href="${inviteUrl}" style="display:inline-block;padding:14px 32px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;letter-spacing:0.01em;">
                                  Accept invitation →
                                </a>
                              </td>
                            </tr>
                          </table>

                          <p style="margin:20px 0 0;font-size:12px;color:#a1a1aa;">
                            Or copy and paste this link into your browser:<br />
                            <a href="${inviteUrl}" style="color:#6366f1;word-break:break-all;">${inviteUrl}</a>
                          </p>

                        </td>
                      </tr>
                    </table>

                    <!-- Footer -->
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="border-top:1px solid #f4f4f5;padding:20px 40px;">
                          <p style="margin:0;font-size:12px;color:#a1a1aa;line-height:1.7;">
                            This invitation expires in <strong>7 days</strong>. If you weren't expecting this invite, you can safely ignore this email.
                          </p>
                        </td>
                      </tr>
                    </table>

                  </td>
                </tr>

                <!-- Bottom -->
                <tr>
                  <td align="center" style="padding-top:24px;">
                    <p style="margin:0;font-size:12px;color:#a1a1aa;">© ${new Date().getFullYear()} Controlizze. All rights reserved.</p>
                  </td>
                </tr>

              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>`

  return sendEmail('invite', {
    to,
    subject: `You've been invited to join ${orgName}`,
    html,
  })
}
