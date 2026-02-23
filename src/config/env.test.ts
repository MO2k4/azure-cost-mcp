import { describe, it, expect, beforeEach, afterEach } from 'vitest';

describe('loadConfig', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('returns defaults when optional vars are absent', async () => {
    delete process.env.AZURE_RETAIL_DEFAULT_CURRENCY;
    const { loadConfig } = await import('./env.js');
    const config = loadConfig();
    expect(config.retailCurrency).toBe('USD');
    expect(config.useManagedIdentity).toBe(false);
  });

  it('reads cost management vars when present', async () => {
    process.env.AZURE_TENANT_ID = 'tenant-123';
    process.env.AZURE_CLIENT_ID = 'client-456';
    process.env.AZURE_CLIENT_SECRET = 'secret-789';
    process.env.AZURE_SUBSCRIPTION_ID = 'sub-abc';
    const { loadConfig } = await import('./env.js');
    const config = loadConfig();
    expect(config.costManagement).toEqual({
      tenantId: 'tenant-123',
      clientId: 'client-456',
      clientSecret: 'secret-789',
      subscriptionId: 'sub-abc',
    });
  });

  it('returns null costManagement when vars are absent', async () => {
    delete process.env.AZURE_TENANT_ID;
    const { loadConfig } = await import('./env.js');
    const config = loadConfig();
    expect(config.costManagement).toBeNull();
  });
});
