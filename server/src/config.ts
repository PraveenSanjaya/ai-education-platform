import { config as loadEnv } from 'dotenv';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

// Load the repo-root .env (works from src/ and dist/), then fall back to a .env in the cwd.
loadEnv({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });
loadEnv();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  MONGODB_URI: z
    .string({ required_error: 'is required' })
    .regex(/^mongodb(\+srv)?:\/\//, 'must start with mongodb:// or mongodb+srv://'),
  JWT_SECRET: z
    .string({ required_error: 'is required' })
    .min(32, 'must be at least 32 characters (try: openssl rand -hex 32)'),
  CLIENT_ORIGIN: z
    .string({ required_error: 'is required' })
    .transform((s) =>
      s
        .split(',')
        .map((o) => o.trim().replace(/\/+$/, ''))
        .filter(Boolean),
    )
    .refine((l) => l.length > 0 && l.every((o) => /^https?:\/\/[^\s/]+$/.test(o)), {
      message: 'must be one or more http(s) origins, comma separated, e.g. https://app.vercel.app',
    }),
  GOOGLE_TRANSLATE_API_KEY: z.string().trim().default(''),
  ADMIN_EMAIL: z.string({ required_error: 'is required' }).email('must be an email address'),
  ADMIN_PASSWORD: z
    .string({ required_error: 'is required' })
    .min(8, 'must be at least 8 characters'),
});

export type Config = ReturnType<typeof parseEnv>;

export class EnvError extends Error {}

/** Validate an environment object. Throws EnvError listing every problem at once. */
export function parseEnv(env: Record<string, string | undefined>) {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    const lines = result.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`);
    throw new EnvError(
      `Invalid environment, the server cannot start:\n${lines.join('\n')}\nSee .env.example for every variable.`,
    );
  }
  const e = result.data;
  return {
    nodeEnv: e.NODE_ENV,
    port: e.PORT,
    mongoUri: e.MONGODB_URI,
    jwtSecret: e.JWT_SECRET,
    jwtExpiresIn: '7d',
    clientOrigins: e.CLIENT_ORIGIN,
    translateKey: e.GOOGLE_TRANSLATE_API_KEY,
    adminEmail: e.ADMIN_EMAIL,
    adminPassword: e.ADMIN_PASSWORD,
  };
}

/** Defaults used only when NODE_ENV=test (jest sets it), so unit tests need no .env. */
const TEST_DEFAULTS = {
  MONGODB_URI: 'mongodb://127.0.0.1:27017/test',
  JWT_SECRET: 'test-secret-test-secret-test-secret-123',
  CLIENT_ORIGIN: 'http://localhost:5173',
  ADMIN_EMAIL: 'admin@example.com',
  ADMIN_PASSWORD: 'ChangeMe123!',
};

function loadConfig(): Config {
  const env = process.env.NODE_ENV === 'test' ? { ...TEST_DEFAULTS, ...process.env } : process.env;
  try {
    return parseEnv(env);
  } catch (err) {
    if (!(err instanceof EnvError)) throw err;
    console.error(err.message);
    process.exit(1);
  }
}

export const config = loadConfig();
