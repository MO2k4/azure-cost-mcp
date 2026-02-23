import { DefaultAzureCredential } from '@azure/identity';

const SCOPE = 'https://management.azure.com/.default';

let credential: DefaultAzureCredential | null = null;

export async function getAccessToken(): Promise<string> {
  if (!credential) {
    credential = new DefaultAzureCredential();
  }
  const token = await credential.getToken(SCOPE);
  if (!token?.token) {
    throw Object.assign(new Error('Failed to acquire Azure AD token'), { status: 401 });
  }
  return token.token;
}
