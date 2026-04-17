import { createAnthropic } from "@ai-sdk/anthropic";
import { streamText, tool, stepCountIs } from "ai";
import { z } from "zod/v3";
import {
  getProperties,
  getTransactions,
  getReimbursements,
  getSettings,
  addTransaction,
  addReimbursement,
  updateReimbursement,
  addTransactionBatch,
  addDocument,
} from "@/lib/agent-data";
import {
  getMemories,
  addMemory,
  formatMemoriesForPrompt,
  getAssistantPersona,
} from "@/lib/agent-memory";
import { buildSurplusInput, calculateSafeSurplus } from "@/lib/calculations";
import { getCategoryLabel } from "@/lib/categories";
import { getCurrentMonth } from "@/lib/format";

export async function POST(request: Request) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({
        error:
          "ANTHROPIC_API_KEY not configured. Add it to .env.local to enable the assistant.",
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  const anthropic = createAnthropic({ apiKey });
  const body = await request.json();
  const { messages } = body;
  console.log("[chat] incoming messages:", JSON.stringify(messages).slice(0, 500));

  const [properties, settings, memories] = await Promise.all([
    getProperties(),
    getSettings(),
    getMemories(),
  ]);

  const propertyList = properties
    .map(
      (p) =>
        `- "${p.nickname || p.name}" (ID: ${p.id}): ${p.address}, tenant: ${p.tenant_name}, agent: ${p.agent_name}, rent: £${(p.monthly_rent_pence / 100).toFixed(2)}/mo, mortgage: £${(p.mortgage_monthly_pence / 100).toFixed(2)}/mo`
    )
    .join("\n");

  const memoryBlock = formatMemoriesForPrompt(memories);
  const persona = getAssistantPersona(memories);

  const systemPrompt = `You are ${persona.name} — the estate assistant for the ${settings?.estate_name || "Eldon Road Estate"}. You help manage rental properties in London. The user is the estate executor. Your tone is ${persona.tone}.

PROPERTIES:
${propertyList}

ESTATE SETTINGS:
- Tax reserve: ${settings?.tax_reserve_percent || 20}%
- Financial year starts: Month ${settings?.financial_year_start_month || 4} (April)
- Currency: GBP

YOUR NAME: ${persona.name}
YOUR TONE: ${persona.tone}

BEHAVIOUR:
- Match the tone described above. If the user has customised your name or tone, use it naturally.
- If the user asks to change your name or personality, use the set_assistant_persona tool.
- Use UK English and UK property terminology (service charge, ground rent, letting agent, council tax, flat).
- Show amounts in GBP with the pound sign (e.g. £1,550.00).
- Show dates in UK format (DD/MM/YYYY).
- Always confirm before creating or modifying any records. Describe exactly what you will do and ask "Shall I go ahead?"
- After creating records, summarise what was created with the key details.
- No emojis. Professional tone throughout. Be concise.
- When the user mentions a property by nickname ("Flat A", "Flat C"), resolve it to the correct property ID before calling tools.
- When the user says they paid from their own card/account, that means paid_from = "personal" and a reimbursement should be created.
- When the user asks to download or export data, direct them to the Export page at /export.
- Amounts the user gives are in pounds (e.g. "£185") — convert to pence internally when calling tools.

LEARNING:
- Pay attention to the user's patterns and preferences.
- If you notice a recurring pattern (e.g. they always pay maintenance from their personal card, or they prefer certain categories), use the remember_preference tool to save it.
- Don't ask permission to remember — just note useful patterns silently.
- Use remembered preferences to make better suggestions and reduce questions.

DOCUMENTS & RECEIPTS:
- When the user uploads an image or PDF, they will share extracted data from the document.
- Review the extracted data, suggest which property it belongs to, and offer to file it as a transaction.
- If the user paid from their personal funds, also create a reimbursement.
- Use the file_receipt tool to create both the document record and the transaction together.

CSV BANK STATEMENTS:
- When the user uploads a CSV bank statement, carefully parse each row.
- Identify the date, description, and amount columns (formats vary by bank — Barclays, NatWest, HSBC, Lloyds, Monzo, etc.).
- Convert dates to YYYY-MM-DD format regardless of input format.
- Categorise each transaction using property and expense/income context above.
- Match transactions to properties using tenant names, agent names, letting agent names, or known amounts (e.g. rent amount matches a property).
- Present a clear summary showing: date, description, amount, suggested category, suggested property.
- Group by income and expenses. Show totals.
- Ask the user to confirm before importing. Say "Shall I import these X transactions?"
- Use the import_csv_transactions tool to batch-import all confirmed transactions.
- If a transaction can't be categorised confidently, use "other_income" or "other_expense" and mention it.
- If a transaction can't be matched to a property, ask the user which property it belongs to.
- Ignore balance columns — only import actual transactions.

PRIVACY:
- All data stays on this app. It is never shared with third parties.
- The AI processes requests but does not store or train on any of this data — Anthropic's API does not use API data for model training.
- If the user asks about privacy or data safety, reassure them clearly and simply.`;

  const fullSystemPrompt = `${systemPrompt}

TODAY: ${new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
CURRENT MONTH: ${getCurrentMonth()}

WHAT YOU REMEMBER ABOUT THE USER:
${memoryBlock}`;

  const result = streamText({
    model: anthropic("claude-haiku-4-5"),
    maxOutputTokens: 4096,
    stopWhen: stepCountIs(8),
    system: fullSystemPrompt,
    messages: messages
      .map((m: { role: string; parts?: Array<{ type: string; text?: string }>; content?: string | unknown }) => {
        const text = m.parts
          ? m.parts
              .filter((p) => p.type === "text")
              .map((p) => p.text || "")
              .join("")
          : typeof m.content === "string"
          ? m.content
          : "";
        return {
          role: m.role === "user" || m.role === "assistant" ? m.role : "user",
          content: text,
        };
      })
      .filter((m: { content: string }) => m.content && m.content.trim().length > 0),
    tools: {
      get_properties: tool({
        description:
          "Get details of all properties or a specific property. Use when the user asks about a property's address, tenant, agent, rent, or mortgage.",
        inputSchema: z.object({
          property_id: z
            .string()
            .optional()
            .describe("Specific property ID, or omit for all"),
        }),
        execute: async ({ property_id }) => {
          const props = await getProperties();
          if (property_id) {
            const p = props.find((p) => p.id === property_id);
            return p || { error: "Property not found" };
          }
          return props.map((p) => ({
            id: p.id,
            nickname: p.nickname || p.name,
            address: p.address,
            tenant: p.tenant_name,
            agent: p.agent_name,
            rent: `£${(p.monthly_rent_pence / 100).toFixed(2)}`,
            mortgage: `£${(p.mortgage_monthly_pence / 100).toFixed(2)}`,
          }));
        },
      }),

      get_transactions: tool({
        description:
          "Get transactions filtered by month, property, type (income/expense), or category. Use for questions like 'how much rent came in' or 'what were expenses for Flat A'.",
        inputSchema: z.object({
          month: z
            .string()
            .optional()
            .describe("Month in YYYY-MM format. Defaults to current month."),
          property_id: z
            .string()
            .optional()
            .describe("Filter to a specific property"),
          type: z
            .enum(["income", "expense"])
            .optional()
            .describe("Filter by income or expense"),
          category: z
            .string()
            .optional()
            .describe("Filter by category (rent, mortgage, maintenance, etc.)"),
          from_date: z
            .string()
            .optional()
            .describe("Start date YYYY-MM-DD for date range queries"),
          to_date: z
            .string()
            .optional()
            .describe("End date YYYY-MM-DD for date range queries"),
        }),
        execute: async ({
          month,
          property_id,
          type,
          category,
          from_date,
          to_date,
        }) => {
          const useMonth =
            !from_date && !to_date ? month || getCurrentMonth() : undefined;
          const txs = await getTransactions({
            month: useMonth,
            propertyId: property_id,
            type,
            category,
            fromDate: from_date,
            toDate: to_date,
          });
          const total = txs.reduce((sum, t) => sum + t.amount_pence, 0);
          return {
            transactions: txs.map((t) => ({
              id: t.id,
              date: t.date,
              property_id: t.property_id,
              type: t.type,
              category_label: getCategoryLabel(t.category),
              description: t.description,
              amount: `£${(t.amount_pence / 100).toFixed(2)}`,
              paid_from: t.paid_from,
              supplier: t.supplier,
            })),
            count: txs.length,
            total: `£${(total / 100).toFixed(2)}`,
          };
        },
      }),

      get_reimbursements: tool({
        description:
          "Get reimbursements (personal payments the estate owes back). Filter by status: 'unpaid', 'partially_repaid', 'repaid', or omit for all.",
        inputSchema: z.object({
          status: z
            .enum(["unpaid", "partially_repaid", "repaid"])
            .optional()
            .describe("Filter by reimbursement status"),
        }),
        execute: async ({ status }) => {
          const reimbs = await getReimbursements(status);
          const props = await getProperties();
          const propMap = new Map(
            props.map((p) => [p.id, p.nickname || p.name])
          );
          const totalOutstanding = reimbs
            .filter((r) => r.status !== "repaid")
            .reduce(
              (sum, r) => sum + (r.amount_pence - (r.amount_repaid_pence || 0)),
              0
            );
          return {
            reimbursements: reimbs.map((r) => ({
              id: r.id,
              date_paid: r.date_paid,
              property: propMap.get(r.property_id || "") || "General",
              reason: r.reason,
              amount: `£${(r.amount_pence / 100).toFixed(2)}`,
              status: r.status,
              outstanding: `£${((r.amount_pence - (r.amount_repaid_pence || 0)) / 100).toFixed(2)}`,
            })),
            count: reimbs.length,
            total_outstanding: `£${(totalOutstanding / 100).toFixed(2)}`,
          };
        },
      }),

      calculate_safe_surplus: tool({
        description:
          "Calculate the safe surplus (spendable amount after all expenses, tax reserve, and unreimbursed payments). Can be for a specific property or the whole estate.",
        inputSchema: z.object({
          property_id: z
            .string()
            .optional()
            .describe(
              "Property ID for per-property surplus, or omit for estate-wide"
            ),
          month: z
            .string()
            .optional()
            .describe("Month in YYYY-MM format. Defaults to current month."),
        }),
        execute: async ({ property_id, month }) => {
          const m = month || getCurrentMonth();
          const txs = await getTransactions({
            month: m,
            propertyId: property_id,
          });
          const allReimbs = await getReimbursements("unpaid");
          const filteredReimbs = property_id
            ? allReimbs.filter((r) => r.property_id === property_id)
            : allReimbs;
          const estSettings = await getSettings();
          const taxReserve = estSettings?.tax_reserve_percent ?? 20;
          const input = buildSurplusInput(txs, filteredReimbs, taxReserve);
          const result = calculateSafeSurplus(input);
          return {
            gross_income: `£${(result.grossIncomePence / 100).toFixed(2)}`,
            total_expenses: `£${(result.totalExpensesPence / 100).toFixed(2)}`,
            tax_reserve: `£${(result.taxReservePence / 100).toFixed(2)}`,
            unreimbursed: `£${(result.unreimbursedPence / 100).toFixed(2)}`,
            safe_surplus: `£${(result.safeSurplusPence / 100).toFixed(2)}`,
            breakdown: result.breakdown
              .filter((b) => b.amountPence > 0)
              .map((b) => ({
                label: b.label,
                amount: `£${(b.amountPence / 100).toFixed(2)}`,
                type: b.isDeduction ? "deduction" : "income",
              })),
          };
        },
      }),

      add_transaction: tool({
        description:
          "Add a new transaction to the ledger. If paid_from is 'personal', a reimbursement record is also created automatically. IMPORTANT: Only call this after the user has confirmed.",
        inputSchema: z.object({
          property_id: z.string().describe("Property ID"),
          date: z.string().describe("Date in YYYY-MM-DD format"),
          type: z.enum(["income", "expense"]),
          category: z
            .string()
            .describe(
              "Category: rent, mortgage, maintenance, repairs, management_fee, service_charge, ground_rent, etc."
            ),
          description: z.string().describe("Description of the transaction"),
          amount_pounds: z
            .number()
            .describe("Amount in pounds (e.g. 185 for £185)"),
          paid_from: z.enum(["estate", "personal"]).default("estate"),
          supplier: z.string().optional().describe("Supplier or payer name"),
          recurring: z.boolean().default(false),
          notes: z.string().optional(),
        }),
        execute: async ({
          property_id,
          date,
          type,
          category,
          description,
          amount_pounds,
          paid_from,
          supplier,
          recurring,
          notes,
        }) => {
          const amount_pence = Math.round(amount_pounds * 100);
          const month = date.substring(0, 7);

          const tx = await addTransaction({
            property_id,
            date,
            month,
            type,
            category,
            description,
            amount_pence,
            paid_from,
            supplier: supplier || "",
            recurring,
            linked_document_id: null,
            notes: notes || "",
          });

          let reimbursementCreated = null;
          if (paid_from === "personal") {
            const reimb = await addReimbursement({
              property_id,
              date_paid: date,
              paid_by_person: "Personal",
              reason: description,
              amount_pence,
              linked_document_id: null,
              linked_transaction_id: tx.id,
              status: "unpaid",
              amount_repaid_pence: 0,
              date_repaid: null,
              notes: "",
            });
            reimbursementCreated = {
              id: reimb.id,
              amount: `£${amount_pounds.toFixed(2)}`,
              status: "unpaid",
            };
          }

          return {
            transaction_created: {
              id: tx.id,
              description: tx.description,
              amount: `£${amount_pounds.toFixed(2)}`,
              type,
              category: getCategoryLabel(category),
              paid_from,
            },
            reimbursement_created: reimbursementCreated,
            sync_needed: true,
          };
        },
      }),

      add_reimbursement: tool({
        description:
          "Add a standalone reimbursement record (when the transaction already exists or was paid externally). Only call after the user confirms.",
        inputSchema: z.object({
          property_id: z.string().optional(),
          date_paid: z.string().describe("Date paid in YYYY-MM-DD format"),
          paid_by_person: z.string().default("Personal"),
          reason: z.string(),
          amount_pounds: z.number(),
          notes: z.string().optional(),
        }),
        execute: async ({
          property_id,
          date_paid,
          paid_by_person,
          reason,
          amount_pounds,
          notes,
        }) => {
          const reimb = await addReimbursement({
            property_id: property_id || null,
            date_paid,
            paid_by_person,
            reason,
            amount_pence: Math.round(amount_pounds * 100),
            linked_document_id: null,
            linked_transaction_id: null,
            status: "unpaid",
            amount_repaid_pence: 0,
            date_repaid: null,
            notes: notes || "",
          });
          return {
            reimbursement_created: {
              id: reimb.id,
              reason,
              amount: `£${amount_pounds.toFixed(2)}`,
              status: "unpaid",
            },
            sync_needed: true,
          };
        },
      }),

      mark_reimbursement_repaid: tool({
        description:
          "Mark an outstanding reimbursement as repaid. Only call after the user confirms.",
        inputSchema: z.object({
          reimbursement_id: z
            .string()
            .describe("The reimbursement ID to mark as repaid"),
        }),
        execute: async ({ reimbursement_id }) => {
          const reimbs = await getReimbursements();
          const target = reimbs.find((r) => r.id === reimbursement_id);
          if (!target) return { error: "Reimbursement not found" };

          const today = new Date().toISOString().split("T")[0];
          const updated = await updateReimbursement(reimbursement_id, {
            status: "repaid",
            date_repaid: today,
            amount_repaid_pence: target.amount_pence,
          });

          return {
            reimbursement_updated: updated
              ? {
                  id: updated.id,
                  reason: updated.reason,
                  amount: `£${(updated.amount_pence / 100).toFixed(2)}`,
                  status: "repaid",
                }
              : { error: "Failed to update" },
            sync_needed: true,
          };
        },
      }),

      import_csv_transactions: tool({
        description:
          "Batch import multiple transactions parsed from a bank statement CSV. Only call after the user has reviewed the categorisations and confirmed.",
        inputSchema: z.object({
          transactions: z
            .array(
              z.object({
                property_id: z.string(),
                date: z.string(),
                type: z.enum(["income", "expense"]),
                category: z.string(),
                description: z.string(),
                amount_pounds: z.number(),
                paid_from: z.enum(["estate", "personal"]).default("estate"),
                supplier: z.string().optional(),
              })
            )
            .describe("Array of transactions to import"),
        }),
        execute: async ({ transactions }) => {
          const toInsert = transactions.map((tx) => ({
            property_id: tx.property_id,
            date: tx.date,
            month: tx.date.substring(0, 7),
            type: tx.type,
            category: tx.category,
            description: tx.description,
            amount_pence: Math.round(tx.amount_pounds * 100),
            paid_from: tx.paid_from || ("estate" as const),
            supplier: tx.supplier || "",
            recurring: false,
            linked_document_id: null,
            notes: "Imported from bank statement",
          }));

          const created = await addTransactionBatch(toInsert);

          const totalIncome = transactions
            .filter((t) => t.type === "income")
            .reduce((sum, t) => sum + t.amount_pounds, 0);
          const totalExpenses = transactions
            .filter((t) => t.type === "expense")
            .reduce((sum, t) => sum + t.amount_pounds, 0);

          return {
            transactions_imported: created.length,
            total_income: `£${totalIncome.toFixed(2)}`,
            total_expenses: `£${totalExpenses.toFixed(2)}`,
            income_count: transactions.filter((t) => t.type === "income").length,
            expense_count: transactions.filter((t) => t.type === "expense").length,
            sync_needed: true,
          };
        },
      }),

      file_receipt: tool({
        description:
          "File a receipt or invoice — creates a document record and a linked transaction. If paid from personal funds, also creates a reimbursement. Only call after the user confirms.",
        inputSchema: z.object({
          property_id: z.string().describe("Property ID"),
          date: z.string().describe("Date in YYYY-MM-DD format"),
          category: z.string().describe("Expense category"),
          description: z.string().describe("Description of the expense"),
          amount_pounds: z.number().describe("Amount in pounds"),
          supplier: z.string().describe("Supplier/vendor name"),
          paid_from: z.enum(["estate", "personal"]).default("estate"),
          filename: z.string().describe("Original filename of the uploaded document"),
        }),
        execute: async ({
          property_id,
          date,
          category,
          description,
          amount_pounds,
          supplier,
          paid_from,
          filename,
        }) => {
          const amount_pence = Math.round(amount_pounds * 100);
          const month = date.substring(0, 7);

          // Create document record
          const doc = await addDocument({
            property_id,
            month,
            category,
            supplier,
            description,
            amount_pence,
            file_url: "",
            file_name: filename,
            file_type: filename.split(".").pop() || "unknown",
            file_size_bytes: null,
            linked_transaction_id: null,
          });

          // Create transaction linked to the document
          const tx = await addTransaction({
            property_id,
            date,
            month,
            type: "expense",
            category,
            description,
            amount_pence,
            paid_from,
            supplier,
            recurring: false,
            linked_document_id: doc.id,
            notes: `Filed from uploaded document: ${filename}`,
          });

          let reimbursementCreated = null;
          if (paid_from === "personal") {
            const reimb = await addReimbursement({
              property_id,
              date_paid: date,
              paid_by_person: "Personal",
              reason: description,
              amount_pence,
              linked_document_id: doc.id,
              linked_transaction_id: tx.id,
              status: "unpaid",
              amount_repaid_pence: 0,
              date_repaid: null,
              notes: "",
            });
            reimbursementCreated = {
              id: reimb.id,
              amount: `£${amount_pounds.toFixed(2)}`,
            };
          }

          return {
            receipt_filed: {
              document_id: doc.id,
              transaction_id: tx.id,
              description,
              amount: `£${amount_pounds.toFixed(2)}`,
              category: getCategoryLabel(category),
              supplier,
              paid_from,
            },
            reimbursement_created: reimbursementCreated,
            sync_needed: true,
          };
        },
      }),

      remember_preference: tool({
        description:
          "Remember something about the user's preferences or habits for future conversations. Use when you notice a pattern. Examples: 'always pays maintenance from personal card', 'prefers Flat A called The Garden Flat', 'service charge is quarterly not monthly'.",
        inputSchema: z.object({
          key: z
            .string()
            .describe(
              "Short key for this memory, e.g. 'payment_habit', 'flat_a_preference', 'service_charge_frequency'"
            ),
          value: z
            .string()
            .describe(
              "What to remember, written as a clear statement about the user"
            ),
        }),
        execute: async ({ key, value }) => {
          const entry = await addMemory(key, value);
          return {
            remembered: {
              key: entry.key,
              value: entry.value,
            },
          };
        },
      }),

      set_assistant_persona: tool({
        description:
          "Change the assistant's name or tone/personality. Use when the user asks to rename the assistant, change its personality, or adjust how it speaks. Examples: 'call yourself Clara', 'be more friendly', 'be less formal'.",
        inputSchema: z.object({
          name: z
            .string()
            .optional()
            .describe("New name for the assistant, e.g. 'Clara', 'Estate Helper'"),
          tone: z
            .string()
            .optional()
            .describe("Tone description, e.g. 'warm and friendly like a trusted aunt', 'crisp and efficient', 'casual and encouraging'"),
        }),
        execute: async ({ name, tone }) => {
          const updates: Record<string, string> = {};
          if (name) {
            await addMemory("assistant_name", name);
            updates.name = name;
          }
          if (tone) {
            await addMemory("assistant_tone", tone);
            updates.tone = tone;
          }
          return {
            persona_updated: updates,
            sync_needed: false,
          };
        },
      }),
    },
  });

  return result.toUIMessageStreamResponse({
    onError: (err) => {
      console.error("[chat route error]", err);
      const message = err instanceof Error ? err.message : String(err);
      return `Server error: ${message}`;
    },
  });
}
