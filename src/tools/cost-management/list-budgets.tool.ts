import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { listBudgets } from '../../clients/cost-management.client.js';
import { formatAsMarkdown, formatAsJSON } from '../../utils/formatters.js';
import { handleAuthError } from '../../utils/error-handler.js';
import type { CostManagementConfig } from '../../config/env.js';

const Schema = z.strictObject({
  resourceGroup: z.string().optional(),
  response_format: z.enum(['markdown', 'json']).optional().default('markdown'),
});

type Params = z.infer<typeof Schema>;

type BudgetStatus = 'CRITICAL' | 'WARNING' | 'OK';

interface BudgetProperties {
  amount?: number;
  currentSpend?: { amount?: number; unit?: string };
  [key: string]: unknown;
}

interface BudgetEntry {
  name?: string;
  properties?: BudgetProperties;
  [key: string]: unknown;
}

const AUTH_MISSING =
  `Cost Management credentials not configured. Set these environment variables:\n` +
  `  AZURE_TENANT_ID, AZURE_CLIENT_ID, AZURE_CLIENT_SECRET, AZURE_SUBSCRIPTION_ID\n` +
  `The service principal needs the "Cost Management Reader" role.`;

function getBudgetStatus(currentSpend: number, amount: number): BudgetStatus {
  const pct = currentSpend / amount;
  if (pct >= 0.9) return 'CRITICAL';
  if (pct >= 0.75) return 'WARNING';
  return 'OK';
}

export async function listBudgetsHandler(
  params: Params,
  config: CostManagementConfig | null
): Promise<string> {
  if (!config) return AUTH_MISSING;

  try {
    const raw = await listBudgets(config, params.resourceGroup);
    if (raw.length === 0) return '_No budgets found._';

    const rows = raw.map((b) => {
      const budget = b as BudgetEntry;
      const name = budget.name ?? 'unknown';
      const amount = budget.properties?.amount ?? 0;
      const currentSpend = budget.properties?.currentSpend?.amount ?? 0;
      const pct = amount > 0 ? ((currentSpend / amount) * 100).toFixed(1) : 'N/A';
      const status: BudgetStatus = amount > 0 ? getBudgetStatus(currentSpend, amount) : 'OK';

      return {
        name,
        budget: `$${amount.toFixed(2)}`,
        spent: `$${currentSpend.toFixed(2)}`,
        pctUsed: `${pct}%`,
        status,
      };
    });

    if (params.response_format === 'json') return formatAsJSON(rows);
    return formatAsMarkdown(rows, {
      summary: `${rows.filter((r) => r.status === 'CRITICAL').length} CRITICAL · ${rows.filter((r) => r.status === 'WARNING').length} WARNING · ${rows.filter((r) => r.status === 'OK').length} OK`,
    });
  } catch (err) {
    return handleAuthError(err);
  }
}

export function register(server: McpServer, config: CostManagementConfig | null): void {
  server.tool(
    'azure_list_budgets',
    'List Azure budgets with current spend status (CRITICAL/WARNING/OK). Requires Cost Management credentials.',
    Schema.shape,
    async (params) => ({
      content: [{ type: 'text', text: await listBudgetsHandler(params, config) }],
    })
  );
}
