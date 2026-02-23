import { ConfidentialClientApplication } from '@azure/msal-node';
import type { Configuration } from '@azure/msal-node';
import type { CostManagementConfig } from '../config/env.js';

const SCOPE = 'https://management.azure.com/.default';

let msalApp: ConfidentialClientApplication | null = null;

export async function getAccessToken(config: CostManagementConfig): Promise<string> {
  if (!msalApp) {
    const msalConfig: Configuration = {
      auth: {
        clientId: config.clientId,
        authority: `https://login.microsoftonline.com/${config.tenantId}`,
        clientSecret: config.clientSecret,
      },
    };
    msalApp = new ConfidentialClientApplication(msalConfig);
  }

  const result = await msalApp.acquireTokenByClientCredential({ scopes: [SCOPE] });
  if (!result?.accessToken) {
    throw Object.assign(new Error('Failed to acquire Azure AD token'), { status: 401 });
  }
  return result.accessToken;
}
