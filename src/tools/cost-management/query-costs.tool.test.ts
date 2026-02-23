import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../clients/cost-management.client.js', () => ({
  queryUsage: vi.fn(),
}));

import { queryUsage } from '../../clients/cost-management.client.js';
import { queryCostsHandler } from './query-costs.tool.js';

const mockQuery = vi.mocked(queryUsage);

describe('queryCostsHandler', () => {
  beforeEach(() => mockQuery.mockReset());

  it('returns formatted cost rows', async () => {
    mockQuery.mockResolvedValueOnce([
      { Cost: 120.5, ServiceName: 'Virtual Machines' },
      { Cost: 45.2, ServiceName: 'Storage' },
    ]);

    const config = { tenantId: 't', clientId: 'c', clientSecret: 's', subscriptionId: 'sub-1' };
    const result = await queryCostsHandler({ timeframe: 'MonthToDate' }, config);

    expect(result).toContain('Virtual Machines');
    expect(result).toContain('120.5');
  });

  it('returns setup instructions when config is null', async () => {
    const result = await queryCostsHandler({ timeframe: 'MonthToDate' }, null);
    expect(result).toContain('AZURE_TENANT_ID');
  });

  it('builds correct query body with groupBy', async () => {
    mockQuery.mockResolvedValueOnce([{ Cost: 50, ResourceGroup: 'rg-prod' }]);

    const config = { tenantId: 't', clientId: 'c', clientSecret: 's', subscriptionId: 'sub-1' };
    await queryCostsHandler({ timeframe: 'MonthToDate', groupBy: ['ResourceGroup'] }, config);

    expect(mockQuery).toHaveBeenCalledWith(
      config,
      expect.objectContaining({
        type: 'ActualCost',
        timeframe: 'MonthToDate',
      })
    );
  });
});
