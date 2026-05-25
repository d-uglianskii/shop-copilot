export const ENV = {
  ANTHROPIC_API_KEY: import.meta.env.VITE_ANTHROPIC_API_KEY as string,
} as const

if (!ENV.ANTHROPIC_API_KEY) {
  console.warn('[ShopCopilot] VITE_ANTHROPIC_API_KEY not set. Copy .env.example to .env and fill in your key.')
}
