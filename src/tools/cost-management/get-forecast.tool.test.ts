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

  it('returns no-data message when rows are empty', async () => {
    mockGet.mockResolvedValueOnce([]);
    const result = await getForecastHandler({ timeframe: 'MonthToDate' }, config);
    expect(result).toContain('No forecast data available');
  });

  it('returns JSON when response_format is json', async () => {
    mockGet.mockResolvedValueOnce([{ Cost: 100, UsageDate: '2026-02-01' }]);
    const result = await getForecastHandler(
      { timeframe: 'MonthToDate', response_format: 'json' },
      config
    );
    expect(result).toContain('"Cost"');
    expect(JSON.parse(result)).toHaveLength(1);
  });

  it('passes custom time period when timeframe is Custom', async () => {
    mockGet.mockResolvedValueOnce([{ Cost: 10, UsageDate: '2026-01-15' }]);
    await getForecastHandler(
      { timeframe: 'Custom', startDate: '2026-01-01', endDate: '2026-01-31' },
      config
    );
    expect(mockGet).toHaveBeenCalledWith(
      config,
      expect.objectContaining({ timePeriod: { from: '2026-01-01', to: '2026-01-31' } })
    );
  });

  it('handles errors by returning error message', async () => {
    mockGet.mockRejectedValueOnce(Object.assign(new Error('Unauthorized'), { status: 401 }));
    const result = await getForecastHandler({ timeframe: 'MonthToDate' }, config);
    expect(result).toContain('AZURE_TENANT_ID');
  });
});
