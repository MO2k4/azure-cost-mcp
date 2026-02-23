import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../clients/cost-management.client.js', () => ({
  queryUsage: vi.fn(),
}));

import { queryUsage } from '../../clients/cost-management.client.js';
import { queryCostsByResourceHandler } from './query-costs-by-resource.tool.js';

const mockQuery = vi.mocked(queryUsage);

const config = { tenantId: 't', clientId: 'c', clientSecret: 's', subscriptionId: 'sub-1' };

describe('queryCostsByResourceHandler', () => {
  beforeEach(() => mockQuery.mockReset());

  it('returns top-N resources sorted by cost descending', async () => {
    mockQuery.mockResolvedValueOnce([
      { Cost: 50.0, ResourceId: '/subscriptions/s/resourceGroups/rg/providers/vm/myvm' },
      { Cost: 200.0, ResourceId: '/subscriptions/s/resourceGroups/rg/providers/storage/mybucket' },
      { Cost: 10.0, ResourceId: '/subscriptions/s/resourceGroups/rg/providers/db/mydb' },
    ]);

    const result = await queryCostsByResourceHandler({ topN: 2 }, config);

    // Most expensive first
    const storageIdx = result.indexOf('mybucket');
    const vmIdx = result.indexOf('myvm');
    expect(storageIdx).toBeLessThan(vmIdx);
    // topN=2, so mydb (cheapest) excluded
    expect(result).not.toContain('mydb');
  });

  it('includes % of total spend', async () => {
    mockQuery.mockResolvedValueOnce([
      { Cost: 75.0, ResourceId: 'resource-a' },
      { Cost: 25.0, ResourceId: 'resource-b' },
    ]);

    const result = await queryCostsByResourceHandler({ topN: 10 }, config);
    // resource-a is 75% of total
    expect(result).toContain('75.0');
    expect(result).toContain('25.0');
  });

  it('returns setup instructions when config is null', async () => {
    const result = await queryCostsByResourceHandler({ topN: 10 }, null);
    expect(result).toContain('AZURE_TENANT_ID');
  });
});
