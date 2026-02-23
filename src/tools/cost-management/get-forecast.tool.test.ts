import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../clients/cost-management.client.js', () => ({
  getForecast: vi.fn(),
}));

import { getForecast } from '../../clients/cost-management.client.js';
import { getForecastHandler } from './get-forecast.tool.js';

const mockGet = vi.mocked(getForecast);
const config = { tenantId: 't', clientId: 'c', clientSecret: 's', subscriptionId: 'sub-1' };

describe('getForecastHandler', () => {
  beforeEach(() => mockGet.mockReset());

  it('returns formatted forecast rows', async () => {
    mockGet.mockResolvedValueOnce([
      { Cost: 45.5, UsageDate: '2026-02-01' },
      { Cost: 48.2, UsageDate: '2026-02-02' },
    ]);

    const result = await getForecastHandler({ timeframe: 'MonthToDate' }, config);
    expect(result).toContain('45.5');
    expect(result).toContain('48.2');
  });

  it('returns setup instructions when config is null', async () => {
    const result = await getForecastHandler({ timeframe: 'MonthToDate' }, null);
    expect(result).toContain('AZURE_TENANT_ID');
  });
});
