// Platform values are read at use time. See the Webdev service/authentication skills.
export const ENV = {
  get appId() { return process.env.MANUS_PROJECT_ID ?? ""; },
  get cookieSecret() { return process.env.MANUS_JWT_SECRET ?? ""; },
  get databaseUrl() { return process.env.DATABASE_URL ?? ""; },
  get oAuthServerUrl() { return process.env.MANUS_OAUTH_API_URL ?? ""; },
  // Preserve the legacy hint when supplied; otherwise roles remain application data.
  get ownerOpenId() { return process.env.OWNER_OPEN_ID ?? ""; },
  get isProduction() { return process.env.NODE_ENV === "production"; },
  get forgeApiUrl() { return process.env.MANUS_API_URL ?? ""; },
  get forgeApiKey() { return process.env.MANUS_API_KEY ?? ""; },
  get telegramWebhookSecret() { return process.env.TELEGRAM_WEBHOOK_SECRET ?? ""; },
  get telegramUserId() { return process.env.TELEGRAM_USER_ID ?? ""; },
  get browserUseEndpoint() { return process.env.BROWSER_USE_ENDPOINT ?? ""; },
  get browserUseToken() { return process.env.BROWSER_USE_TOKEN ?? ""; },
  get browserUseAllowedDomains() { return process.env.BROWSER_USE_ALLOWED_DOMAINS ?? ""; },
  get modelGatewayProvider() { return process.env.MODEL_GATEWAY_PROVIDER ?? ""; },
  get modelGatewayEndpoint() { return process.env.MODEL_GATEWAY_ENDPOINT ?? ""; },
  get modelGatewayApiKey() { return process.env.MODEL_GATEWAY_API_KEY ?? ""; },
  get modelGatewayModel() { return process.env.MODEL_GATEWAY_MODEL ?? ""; },
  get githubToken() { return process.env.GITHUB_TOKEN ?? ""; },
  get githubAllowedRepositories() { return process.env.GITHUB_ALLOWED_REPOSITORIES ?? ""; },
};
