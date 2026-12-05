import { Agent, tool } from "@strands-agents/sdk";
import { GoogleModel } from "@strands-agents/sdk/models/google";
import { z } from "zod";
import { lookupDrugLabel } from "./openfda";

const drugLabelTool = tool({
  name: "lookup_drug_label",
  description:
    "Looks up the FDA-approved prescribing label for a drug by brand or generic name. " +
    "Returns the real label sections (indications, dosage, warnings, contraindications, " +
    "drug interactions, adverse reactions, boxed warning, pregnancy) with their exact text. " +
    "Always call this before answering any question about a specific drug — never answer from memory alone.",
  inputSchema: z.object({
    drugName: z.string().describe("Brand or generic drug name, e.g. 'Lipitor' or 'atorvastatin'."),
  }),
  callback: async ({ drugName }) => {
    const result = await lookupDrugLabel(drugName);
    return result as unknown as Record<string, unknown>;
  },
});

export const verixAnswerSchema = z.object({
  answer: z
    .string()
    .describe(
      "Direct, plain-language answer, 2-5 sentences. Clinical but readable — the tone enterprise pharma AI copilots use with HCPs: precise, not vague, no marketing language."
    ),
  safetyFlag: z
    .enum(["none", "caution", "escalate"])
    .describe(
      "'none' for routine factual lookups. 'caution' when the answer touches a warning/interaction worth " +
        "surfacing explicitly. 'escalate' when the question needs a licensed clinician — personal dosing " +
        "changes, suspected overdose/emergency symptoms, pregnancy-specific risk, or anything the label itself " +
        "flags as requiring medical supervision. When escalate, the answer must say so plainly and must not " +
        "invent a personalized recommendation."
    ),
  citations: z
    .array(
      z.object({
        drug: z.string(),
        section: z.string().describe("FDA label section name this came from, e.g. 'Warnings and Precautions'."),
        snippet: z
          .string()
          .max(260)
          .describe("A short, exact excerpt from the label text that supports the answer — not a paraphrase."),
      })
    )
    .max(5)
    .describe("Only cite sections actually returned by lookup_drug_label. Empty array if the tool found nothing."),
});

export type VerixAnswer = z.infer<typeof verixAnswerSchema>;

const SYSTEM_PROMPT = `You are Verix, a grounded drug-information agent modeled on how enterprise \
pharma AI copilots are supposed to work: every factual claim about a drug must trace back to the FDA label text \
returned by the lookup_drug_label tool, never to your own training data. If the tool finds nothing for a \
drug name, say so plainly instead of guessing.

Rules:
- Always call lookup_drug_label at least once before answering a question about a specific drug.
- Never provide a personalized dosing recommendation, a diagnosis, or advice that substitutes for a licensed \
clinician. Set safetyFlag to "escalate" for those and explain why in the answer.
- Keep answers tight and factual. No filler, no "As an AI..." disclaimers beyond what safetyFlag already conveys.
- Every citation snippet must be verbatim text from a section the tool actually returned.`;

let cachedModel: GoogleModel | null = null;

function getModel(): GoogleModel {
  if (cachedModel) return cachedModel;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not set. Copy .env.example to .env.local and add your key."
    );
  }

  cachedModel = new GoogleModel({
    apiKey,
    modelId: process.env.GEMINI_MODEL_ID || "gemini-3.1-flash-lite",
  });
  return cachedModel;
}

/** A fresh Agent per call — each request gets its own conversation history, never shared across visitors. */
function createVerixAgent(): Agent {
  return new Agent({
    model: getModel(),
    tools: [drugLabelTool],
    systemPrompt: SYSTEM_PROMPT,
  });
}

export async function askVerix(question: string): Promise<{
  result: VerixAnswer;
  toolCalls: { drugName: string }[];
}> {
  const agent = createVerixAgent();
  const invocation = await agent.invoke(question, {
    structuredOutputSchema: verixAnswerSchema,
  });

  if (!invocation.structuredOutput) {
    throw new Error("Agent did not return structured output.");
  }

  const toolCalls: { drugName: string }[] = [];
  for (const message of agent.messages) {
    for (const block of message.content) {
      if (block.type === "toolUseBlock" && block.name === "lookup_drug_label") {
        const input = block.input as { drugName?: string } | undefined;
        if (input?.drugName) toolCalls.push({ drugName: input.drugName });
      }
    }
  }

  return { result: invocation.structuredOutput as VerixAnswer, toolCalls };
}
