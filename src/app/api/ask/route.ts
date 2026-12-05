import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { askVerix } from "@/lib/agent";

const requestSchema = z.object({
  question: z.string().min(3).max(500),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "question must be a string between 3 and 500 characters." },
      { status: 400 }
    );
  }

  try {
    const { result, toolCalls } = await askVerix(parsed.data.question);
    return NextResponse.json({ ...result, toolCalls });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error.";
    const status = message.includes("GEMINI_API_KEY") ? 503 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
