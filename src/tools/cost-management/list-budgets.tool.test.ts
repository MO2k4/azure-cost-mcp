import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../clients/cost-management.client.js', () => ({
  listBudgets: vi.fn(),
}));

import { listBudgets } from '../../clients/cost-management.client.js';
import { listBudgetsHandler } from './list-budgets.tool.js';

const mockList = vi.mocked(listBudgets);
const config = { tenantId: 't', clientId: 'c', clientSecret: 's', subscriptionId: 'sub-1' };

function makeBudget(name: string, amount: number, currentSpend: number) {
  return {
    name,
    properties: {
      amount,
      currentSpend: { amount: currentSpend, unit: 'USD' },
    },
  };
}

describe('listBudgetsHandler', () => {
  beforeEach(() => mockList.mockReset());

  it('marks budget as CRITICAL when spend >= 90%', async () => {
    mockList.mockResolvedValueOnce([makeBudget('prod-budget', 1000, 920)]);
    const result = await listBudgetsHandler({}, config);
    expect(result).toContain('CRITICAL');
  });

  it('marks budget as WARNING when spend >= 75%', async () => {
    mockList.mockResolvedValueOnce([makeBudget('dev-budget', 500, 400)]);
    const result = await listBudgetsHandler({}, config);
    expect(result).toContain('WARNING');
  });

  it('marks budget as OK when spend < 75%', async () => {
    mockList.mockResolvedValueOnce([makeBudget('test-budget', 200, 50)]);
    const result = await listBudgetsHandler({}, config);
    expect(result).toContain('OK');
  });

  it('returns setup instructions when config is null', async () => {
    const result = await listBudgetsHandler({}, null);
    expect(result).toContain('AZURE_TENANT_ID');
  });
});
