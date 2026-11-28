import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseEnv } from '../src/configs/env'

const baseProdEnv = {
  NODE_ENV: 'production',
  APP_ENV: 'production',
  APP_URL: 'https://api.sxcinternationalsummit.com',
  PORT: '3000',
  DATABASE_URL: 'postgresql://postgres:secret@db.example.com:6543/postgres',
  DIRECT_URL: 'postgresql://postgres:secret@db.example.com:5432/postgres',
  JWT_SECRET: 'production_jwt_secret_at_least_32_characters_long',
  JWT_EXPIRE: '1h',
  CORS_ORIGIN: 'https://sxcinternationalsummit.com',
  GOOGLE_CLIENT_ID: 'client-id',
  GOOGLE_CLIENT_SECRET: 'client-secret',
  GOOGLE_REDIRECT_URI: 'https://api.sxcinternationalsummit.com/api/auth/google/callback',
}

test('parseEnv accepts production Brevo SMTP configuration', () => {
  const parsed = parseEnv({
    ...baseProdEnv,
    SMTP_HOST: 'smtp-relay.brevo.com',
    SMTP_PORT: '587',
    SMTP_SECURE: 'false',
    SMTP_USER: 'c58fb1001@smtp-brevo.com',
    SMTP_PASS: 'xsmtpsib-example-key',
    SMTP_FROM: 'no-reply@sxcinternationalsummit.com',
    SMTP_DAILY_LIMIT: '280',
    MAIL_BOUNCE_WATCH: 'false',
    EMAIL_LOGO_URL: 'https://lh3.googleusercontent.com/d/1OXwQyeaZm5IA3xApxh2DJcVmJ8XfcFzT',
    EMAIL_HEADER_BANNER_URL: 'https://api.sxcinternationalsummit.com/public/images/email-banner.jpg',
  })

  assert.equal(parsed.SMTP_HOST, 'smtp-relay.brevo.com')
  assert.equal(parsed.SMTP_PORT, 587)
  assert.equal(parsed.SMTP_SECURE, false)
  assert.equal(parsed.SMTP_DAILY_LIMIT, 280)
  assert.equal(parsed.MAIL_BOUNCE_WATCH, false)
})

test('parseEnv treats blank optional .env entries as unset instead of crashing startup', () => {
  const parsed = parseEnv({
    ...baseProdEnv,
    SMTP_PORT: '',
    SMTP_SECURE: '',
    SMTP_DAILY_LIMIT: '',
    MAIL_BOUNCE_WATCH: '',
    CONTACT_NOTIFY_EMAIL: '',
    EMAIL_LOGO_URL: '',
    EMAIL_HEADER_BANNER_URL: '',
  })

  assert.equal(parsed.SMTP_PORT, undefined)
  assert.equal(parsed.SMTP_SECURE, undefined)
  assert.equal(parsed.SMTP_DAILY_LIMIT, undefined)
  assert.equal(parsed.MAIL_BOUNCE_WATCH, true)
  assert.equal(parsed.CONTACT_NOTIFY_EMAIL, undefined)
})

test('parseEnv still rejects blank required production variables', () => {
  assert.throws(
    () => parseEnv({ ...baseProdEnv, CORS_ORIGIN: '   ' }),
    /CORS_ORIGIN is required in production/,
  )
  assert.throws(
    () => parseEnv({ ...baseProdEnv, DATABASE_URL: '' }),
    /DATABASE_URL/,
  )
})
