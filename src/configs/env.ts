import "dotenv/config";
import { z } from "zod";

const envSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    APP_ENV: z.enum(["local", "staging", "production"]).default("local"),
    APP_URL: z.url().default("http://localhost:3000"),
    PORT: z.coerce.number().int().positive().default(3000),
    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
    DIRECT_URL: z.string().min(1, "DIRECT_URL is required"),
    JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
    JWT_EXPIRE: z.string().min(1).default("1h"),
    CORS_ORIGIN: z.string().optional(),
    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.coerce.number().int().optional(),
    // z.coerce.boolean() would turn the string "false" into true and break port 587 (STARTTLS).
    SMTP_SECURE: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional(),
    SMTP_USER: z.string().optional(),
    SMTP_PASS: z.string().optional(),
    SMTP_FROM: z.string().optional(),
    // Optional second sender. Mails alternate between the accounts and fail over if one is refused.
    SMTP_USER_2: z.string().optional(),
    SMTP_PASS_2: z.string().optional(),
    SMTP_FROM_2: z.string().optional(),
    /** Soft cap per sender per 24h before rotating (e.g. Gmail ~500, Brevo free 300). */
    SMTP_DAILY_LIMIT: z.coerce.number().int().positive().optional(),
    // Bounce watcher: reads each sender's inbox over IMAP (same login as SMTP) and resends mails Gmail
    // bounced as blocked through the other account. Runs only with two accounts; "false" turns it off.
    MAIL_BOUNCE_WATCH: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .default(true),
    IMAP_HOST: z.string().default("imap.gmail.com"),
    IMAP_PORT: z.coerce.number().int().positive().default(993),
    /** Seconds between batch mails such as reminders (plus up to 50% jitter). OTP mails never wait. */
    MAIL_BULK_GAP_SECONDS: z.coerce.number().int().nonnegative().optional(),
    EMAIL_LOGO_URL: z
      .url()
      .default(
        "https://lh3.googleusercontent.com/d/1OXwQyeaZm5IA3xApxh2DJcVmJ8XfcFzT",
      ),
    EMAIL_BANNER_URL: z.url().optional(),
    EMAIL_HEADER_BANNER_URL: z.url().optional(),
    GOOGLE_CLIENT_ID: z.string().min(1, "GOOGLE_CLIENT_ID is required"),
    GOOGLE_CLIENT_SECRET: z.string().min(1, "GOOGLE_CLIENT_SECRET is required"),
    GOOGLE_REDIRECT_URI: z.url("GOOGLE_REDIRECT_URI must be a valid URL"),
    GOOGLE_DRIVE_REFRESH_TOKEN: z.string().optional(),
    GOOGLE_DRIVE_CLIENT_ID: z.string().optional(),
    GOOGLE_DRIVE_CLIENT_SECRET: z.string().optional(),
    GOOGLE_DRIVE_REDIRECT_URI: z.string().optional(),
    GOOGLE_DRIVE_FOLDER_UPLOADS_ROOT_ID: z.string().optional(),
    GOOGLE_DRIVE_FOLDER_IBCC_ID: z.string().optional(),
    GOOGLE_DRIVE_FOLDER_ID: z.string().optional(),
    GOOGLE_DRIVE_FOLDER_REGISTRATION_ID: z.string().optional(),
    GOOGLE_DRIVE_FOLDER_PRELIMINARY_ID: z.string().optional(),
    GOOGLE_DRIVE_FOLDER_PAYMENT_ID: z.string().optional(),
    GOOGLE_DRIVE_FOLDER_SEMIFINAL_SLIDES_ID: z.string().optional(),
    // Optional second Drive account (failover when the first is full or its token is dead).
    // It reuses the same OAuth client; it needs its own token and its own folders.
    GOOGLE_DRIVE_REFRESH_TOKEN_2: z.string().optional(),
    GOOGLE_DRIVE_FOLDER_UPLOADS_ROOT_ID_2: z.string().optional(),
    GOOGLE_DRIVE_FOLDER_IBCC_ID_2: z.string().optional(),
    GOOGLE_DRIVE_FOLDER_ID_2: z.string().optional(),
    GOOGLE_DRIVE_FOLDER_REGISTRATION_ID_2: z.string().optional(),
    GOOGLE_DRIVE_FOLDER_PRELIMINARY_ID_2: z.string().optional(),
    GOOGLE_DRIVE_FOLDER_PAYMENT_ID_2: z.string().optional(),
    GOOGLE_DRIVE_FOLDER_SEMIFINAL_SLIDES_ID_2: z.string().optional(),
    // Optional: committee address that gets an email for every new Contact page enquiry.
    CONTACT_NOTIFY_EMAIL: z.email().optional(),
    CRON_SECRET: z.string().optional(),
    // Named GROUP_2 so servers that still set the old IBCC_WA_GROUP_LINK (full group) do not override it.
    // Full chat.whatsapp.com link on purpose: link shorteners (bit.ly, ...) in a mail are a strong spam signal.
    IBCC_WA_GROUP_2_LINK: z.url().default("https://chat.whatsapp.com/JpqEkX2llR12p2IdMlYudq"),
    REGISTRATION_DEADLINE: z
      .string()
      .default("2026-12-19T23:59:59+07:00"),
    REGISTRATION_EXTENDED_DEADLINE: z
      .string()
      .default("2026-12-29T23:59:59+07:00"),
    EXTENDED_REGISTRATION_ENABLED: z
      .enum(["true", "false"])
      .default("true")
      .transform((value) => value === "true"),
    MAX_SLIDE_PAGES: z.coerce.number().int().positive().default(5),
    MAX_SLIDE_SIZE_MB: z.coerce.number().int().positive().default(20),
    DEADLINE_REMINDER_DAYS: z.coerce.number().int().positive().default(3),
    PAYMENT_REMINDER_DAYS: z.coerce.number().int().positive().default(3),
  })
  .superRefine((value, ctx) => {
    if (value.NODE_ENV === "production" && !value.CORS_ORIGIN) {
      ctx.addIssue({
        code: "custom",
        path: ["CORS_ORIGIN"],
        message: "CORS_ORIGIN is required in production",
      });
    }
  });

type Env = Omit<z.infer<typeof envSchema>, "EMAIL_BANNER_URL"> & {
  EMAIL_BANNER_URL: string;
};

const testEnvDefaults = {
  DATABASE_URL: "postgresql://postgres:test@localhost:5432/sxc_test",
  DIRECT_URL: "postgresql://postgres:test@localhost:5432/sxc_test",
  JWT_SECRET: "test_jwt_secret_with_at_least_32_characters_long",
  JWT_EXPIRE: "1h",
  GOOGLE_CLIENT_ID: "test_google_client_id",
  GOOGLE_CLIENT_SECRET: "test_google_client_secret",
  GOOGLE_REDIRECT_URI: "http://localhost:3000/api/auth/google/callback",
};

export function parseEnv(source: Record<string, string | undefined>): Env {
  const withoutBlanks = Object.fromEntries(
    Object.entries(source).filter(([, value]) => typeof value === "string" && value.trim() !== ""),
  );

  const rawEnv =
    withoutBlanks.NODE_ENV === "test"
      ? {
          ...testEnvDefaults,
          ...withoutBlanks,
        }
      : withoutBlanks;

  const parsed = envSchema.safeParse(rawEnv);

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("\n  - ");
    throw new Error(`\n Invalid environment variables:\n  - ${details}\n`);
  }

  return {
    ...parsed.data,
    EMAIL_BANNER_URL:
      parsed.data.EMAIL_BANNER_URL ??
      `${parsed.data.APP_URL.replace(/\/$/, "")}/public/images/email-banner.jpg`,
  };
}

export const env: Env = parseEnv(process.env);
