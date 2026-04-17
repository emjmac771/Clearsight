import { createAnthropic } from "@ai-sdk/anthropic";
import { generateText } from "ai";

export async function POST(request: Request) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "ANTHROPIC_API_KEY not configured." },
      { status: 500 }
    );
  }

  const { file, filename, mimeType } = await request.json();

  if (!file || !mimeType) {
    return Response.json(
      { error: "Missing file data or mimeType." },
      { status: 400 }
    );
  }

  const anthropic = createAnthropic({ apiKey });

  // Strip data URL prefix if present to get raw base64
  const base64Data = file.includes(",") ? file.split(",")[1] : file;

  const isImage = mimeType.startsWith("image/");
  const isPdf = mimeType === "application/pdf";

  if (!isImage && !isPdf) {
    return Response.json(
      { error: "Unsupported file type. Please upload an image or PDF." },
      { status: 400 }
    );
  }

  const extractionPrompt = `You are extracting data from a receipt, invoice, or financial document for a UK property estate.

Extract the following and return ONLY valid JSON, no markdown, no explanation:

{
  "amount": <number in pounds, e.g. 185.00, or null if not found>,
  "date": "<YYYY-MM-DD or null if not found>",
  "supplier": "<company or person name, or null>",
  "description": "<brief description of what was paid for>",
  "category_suggestion": "<one of: maintenance, repairs, insurance, utilities, council_tax, service_charge, ground_rent, management_fee, mortgage, legal, accounting, materials, contractor, rent, other_expense, other_income>",
  "is_expense": <true or false>,
  "confidence": "<high, medium, or low>"
}

Context: This is for managing 3 rental flats in London. Common suppliers include Foxtons (letting agent), Nationwide (mortgage), British Gas, and Eldon Road Management Co.`;

  try {
    const contentParts: Array<
      | { type: "text"; text: string }
      | { type: "image"; image: string; mediaType: string }
      | { type: "file"; data: string; mediaType: string }
    > = [{ type: "text", text: extractionPrompt }];

    if (isImage) {
      contentParts.push({
        type: "image",
        image: base64Data,
        mediaType: mimeType,
      });
    } else if (isPdf) {
      contentParts.push({
        type: "file",
        data: base64Data,
        mediaType: "application/pdf",
      });
    }

    const { text } = await generateText({
      model: anthropic("claude-haiku-4-5"),
      messages: [
        {
          role: "user",
          content: contentParts,
        },
      ],
      maxOutputTokens: 500,
    });

    // Parse the JSON response — handle potential markdown wrapping
    const jsonStr = text.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();
    const extracted = JSON.parse(jsonStr);

    return Response.json({ extracted, filename });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return Response.json(
      { error: `Could not process document: ${message}` },
      { status: 422 }
    );
  }
}
