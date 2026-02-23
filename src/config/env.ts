export interface CostManagementConfig {
  tenantId: string;
  clientId: string;
  clientSecret: string;
  subscriptionId: string;
}

export interface Config {
  retailCurrency: string;
  useManagedIdentity: boolean;
  costManagement: CostManagementConfig | null;
}

export function loadConfig(): Config {
  const { AZURE_TENANT_ID, AZURE_CLIENT_ID, AZURE_CLIENT_SECRET, AZURE_SUBSCRIPTION_ID } =
    process.env;

  const costManagement =
    AZURE_TENANT_ID && AZURE_CLIENT_ID && AZURE_CLIENT_SECRET && AZURE_SUBSCRIPTION_ID
      ? {
          tenantId: AZURE_TENANT_ID,
          clientId: AZURE_CLIENT_ID,
          clientSecret: AZURE_CLIENT_SECRET,
          subscriptionId: AZURE_SUBSCRIPTION_ID,
        }
      : null;

  if (!costManagement) {
    console.error(
      '[azure-cost-mcp] Cost Management vars not set — authenticated tools will be unavailable.'
    );
  }

  return {
    retailCurrency: process.env.AZURE_RETAIL_DEFAULT_CURRENCY ?? 'USD',
    useManagedIdentity: process.env.AZURE_USE_MANAGED_IDENTITY === 'true',
    costManagement,
  };
}
