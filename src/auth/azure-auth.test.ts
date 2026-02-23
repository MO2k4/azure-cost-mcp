import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockGetToken = vi.hoisted(() => vi.fn());

vi.mock('@azure/identity', () => ({
  DefaultAzureCredential: vi.fn(function () {
    return { getToken: mockGetToken };
  }),
}));

import { getAccessToken } from './azure-auth.js';

describe('getAccessToken', () => {
  beforeEach(() => {
    mockGetToken.mockReset();
  });

  it('returns the token string on success', async () => {
    mockGetToken.mockResolvedValueOnce({ token: 'test-token-abc' });

    const result = await getAccessToken();

    expect(result).toBe('test-token-abc');
    expect(mockGetToken).toHaveBeenCalledWith('https://management.azure.com/.default');
  });

  it('throws with status 401 when credential returns null', async () => {
    mockGetToken.mockResolvedValueOnce(null);

    await expect(getAccessToken()).rejects.toMatchObject({ status: 401 });
  });

  it('propagates errors from DefaultAzureCredential', async () => {
    mockGetToken.mockRejectedValueOnce(
      new Error('DefaultAzureCredential: No credentials available')
    );

    await expect(getAccessToken()).rejects.toThrow('No credentials available');
  });
});
