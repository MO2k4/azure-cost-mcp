import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { getForecast } from '../../clients/cost-management.client.js';
import { formatAsMarkdown, formatAsJSON } from '../../utils/formatters.js';
import { handleAuthError } from '../../utils/error-handler.js';
import type { CostManagementConfig } from '../../config/env.js';

const Schema = z.strictObject({
  timeframe: z
    .enum(['MonthToDate', 'BillingMonthToDate', 'Custom'])
    .optional()
    .default('MonthToDate'),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  granularity: z.enum(['Daily', 'Monthly']).optional().default('Daily'),
  response_format: z.enum(['markdown', 'json']).optional().default('markdown'),
});

type Params = z.infer<typeof Schema>;

const AUTH_MISSING =
  `Cost Management credentials not configured. Set these environment variables:\n` +
  `  AZURE_TENANT_ID, AZURE_CLIENT_ID, AZURE_CLIENT_SECRET, AZURE_SUBSCRIPTION_ID\n` +
  `The service principal needs the "Cost Management Reader" role.`;

export async function getForecastHandler(
  params: Params,
  config: CostManagementConfig | null
): Promise<string> {
  if (!config) return AUTH_MISSING;

  try {
    const timePeriod =
      params.timeframe === 'Custom' && params.startDate && params.endDate
        ? { from: params.startDate, to: params.endDate }
        : undefined;

    const body = {
      type: 'ActualCost',
      timeframe: params.timeframe ?? 'MonthToDate',
      ...(timePeriod && { timePeriod }),
      dataset: {
        granularity: params.granularity ?? 'Daily',
        aggregation: { totalCost: { name: 'Cost', function: 'Sum' } },
      },
    };

    const rows = await getForecast(config, body);
    if (rows.length === 0) return '_No forecast data available for the specified period._';

    if (params.response_format === 'json') return formatAsJSON(rows);
    return formatAsMarkdown(rows as Record<string, unknown>[], {
      summary: `${rows.length} data points · ${params.timeframe ?? 'MonthToDate'} forecast`,
    });
  } catch (err) {
    return handleAuthError(err);
  }
}

export function register(server: McpServer, config: CostManagementConfig | null): void {
  server.tool(
    'azure_get_cost_forecast',
    'Retrieve Azure cost forecast for a period. Requires Cost Management credentials.',
    Schema.shape,
    async (params) => ({
      content: [{ type: 'text', text: await getForecastHandler(params, config) }],
    })
  );
}
