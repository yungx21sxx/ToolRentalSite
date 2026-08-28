import nodemailer from 'nodemailer'
import { prisma } from '#server/shared/prisma'

export async function sendEmailVerificationCode(email: string, code: string) {
  const smtpUser = process.env.OTP_MAIL?.trim()
  const smtpPass = process.env.OTP_MAIL_PASS?.trim()

  if (!smtpUser || !smtpPass) {
    throw new Error('SMTP credentials are not configured. Expected OTP_MAIL and OTP_MAIL_PASS environment variables.')
  }

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user: smtpUser,
      pass: smtpPass
    }
  })
  const htmlContent = `
        <div style="font-family: Arial, sans-serif; background-color: #fff5f5; padding: 32px 20px;">
          <div style="max-width: 600px; margin: auto; background-color: #ffffff; padding: 32px; border-radius: 20px; border: 1px solid #f3d4d4; box-shadow: 0 12px 32px rgba(123, 20, 20, 0.08);">
            <div style="display: inline-block; margin-bottom: 16px; padding: 6px 12px; border-radius: 999px; background-color: #fff0f0; color: #b42318; font-size: 12px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase;">
              Подтверждение email
            </div>
            <h2 style="margin: 0 0 16px; color: #7f1d1d; font-size: 28px; line-height: 1.2;">
              Подтверждение электронной почты
            </h2>
            <p style="margin: 0 0 12px; color: #5b423f; font-size: 15px; line-height: 1.7;">
              Здравствуйте!
            </p>
            <p style="margin: 0 0 12px; color: #5b423f; font-size: 15px; line-height: 1.7;">
              Вы недавно запросили подтверждение электронной почты для вашего аккаунта. Пожалуйста, введите следующий код подтверждения на сайте:
            </p>
            <div style="margin: 24px 0; padding: 20px; border-radius: 16px; background-color: #fff7f7; border: 1px solid #f1c7c7; text-align: center;">
              <span style="display: block; margin-bottom: 8px; color: #a15c5c; font-size: 12px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase;">Ваш код</span>
              <span style="font-size: 32px; letter-spacing: 0.18em; color: #d92d20; font-weight: 700;">${code}</span>
            </div>
            <p style="margin: 0 0 12px; color: #5b423f; font-size: 15px; line-height: 1.7;">
              Этот код действителен в течение 10 минут. Если вы не запрашивали этот код, пожалуйста, проигнорируйте это письмо.
            </p>
            <p style="margin: 0; color: #5b423f; font-size: 15px; line-height: 1.7;">
              С уважением,<br/>Команда Вашего Сайта
            </p>
            <hr style="border: none; border-top: 1px solid #f0dada; margin: 24px 0 16px;" />
            <p style="margin: 0; font-size: 12px; color: #b08b8b; text-align: center; line-height: 1.6;">
              © ${new Date().getFullYear()} Duck Прокат. Все права защищены.
            </p>
          </div>
        </div>
  `
  const mailOptions = {
    from: `"Duck Прокат" <${smtpUser}>`,
    to: email,
    subject: 'Код подтверждения электронной почты',
    text: `Ваш код подтверждения: ${code}`,
    html: htmlContent
  }

  // Отправка письма
  try {
    await transporter.sendMail(mailOptions)
  } catch (error) {
    console.error('[mail] Failed to send verification code email', {
      to: email,
      from: smtpUser,
      error
    })

    if (error instanceof Error) {
      throw new Error(`Не удалось отправить письмо с кодом подтверждения: ${error.message}`, {
        cause: error
      })
    }

    throw new Error('Не удалось отправить письмо с кодом подтверждения')
  }
}

export async function generateVerificationCode(userId: string): Promise<string> {
  // Генерируем код
  const code = Math.floor(100000 + Math.random() * 900000).toString()

  // Устанавливаем время истечения кода
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString()

  // Сохраняем код в базе данных
  await prisma.emailVerificationCode.create({
    data: {
      code,
      userId,
      expiresAt,
      used: false,
      attempts: 0,
      lastAttempt: new Date(0)
    }
  })

  return code
}
