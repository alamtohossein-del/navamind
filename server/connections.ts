import { ENV } from "./_core/env";

export function getConnectionStatus() {
  return {
    database: Boolean(ENV.databaseUrl),
    telegram: Boolean(ENV.telegramWebhookSecret && ENV.telegramUserId),
    browserUse: Boolean(ENV.browserUseEndpoint && ENV.browserUseToken && ENV.browserUseAllowedDomains),
    modelGateway: Boolean(ENV.modelGatewayProvider && ENV.modelGatewayEndpoint && ENV.modelGatewayModel),
    github: Boolean(ENV.githubToken && ENV.githubAllowedRepositories),
  } as const;
}
