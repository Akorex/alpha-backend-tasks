import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { GoogleGenerativeAI } from "@google/generative-ai";

import {
  CandidateSummaryInput,
  CandidateSummaryResult,
  SummarizationProvider,
} from "./summarization-provider.interface";

@Injectable()
export class GeminiSummarizationProvider implements SummarizationProvider {
  private readonly logger = new Logger(GeminiSummarizationProvider.name);
  private readonly model;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>("GEMINI_API_KEY");

    const client = new GoogleGenerativeAI(apiKey ?? "placeholder");
    this.model = client.getGenerativeModel({ model: "gemini-3-flash-preview" });
  }

  async generateCandidateSummary(
    input: CandidateSummaryInput,
  ): Promise<CandidateSummaryResult> {
    const prompt = this.buildPrompt(input);

    this.logger.log(`Generating summary for candidate ${input.candidateId}`);

    const response = await this.model.generateContent(prompt);
    const text = response.response.text();

    return this.parseAndValidate(text);
  }

  private buildPrompt(input: CandidateSummaryInput): string {
    const documentsText = input.documents
      .map((doc, i) => `--- Document ${i + 1} ---\n${doc}`)
      .join("\n\n");

    return `
You are a professional recruiter assistant. Analyze the following candidate documents and return a structured JSON assessment.

${documentsText}

Respond with ONLY a valid JSON object — no markdown, no backticks, no explanation. The object must have exactly these fields:
{
  "score": <integer between 0 and 100>,
  "strengths": <array of strings, at least one>,
  "concerns": <array of strings, at least one>,
  "summary": <string, 2-4 sentences>,
  "recommendedDecision": <one of: "advance", "hold", "reject">
}
    `.trim();
  }

  private parseAndValidate(text: string): CandidateSummaryResult {
    let parsed: unknown;

    try {
      const cleaned = text.replace(/```json|```/g, "").trim();
      parsed = JSON.parse(cleaned);
    } catch {
      throw new Error(
        `Gemini returned non-JSON response: ${text.slice(0, 200)}`,
      );
    }

    if (
      typeof parsed !== "object" ||
      parsed === null ||
      typeof (parsed as Record<string, unknown>).score !== "number" ||
      !Array.isArray((parsed as Record<string, unknown>).strengths) ||
      !Array.isArray((parsed as Record<string, unknown>).concerns) ||
      typeof (parsed as Record<string, unknown>).summary !== "string" ||
      !["advance", "hold", "reject"].includes(
        (parsed as Record<string, unknown>).recommendedDecision as string,
      )
    ) {
      throw new Error(
        `Gemini returned invalid structure: ${JSON.stringify(parsed)}`,
      );
    }

    const result = parsed as Record<string, unknown>;

    return {
      score: result.score as number,
      strengths: result.strengths as string[],
      concerns: result.concerns as string[],
      summary: result.summary as string,
      recommendedDecision:
        result.recommendedDecision as CandidateSummaryResult["recommendedDecision"],
    };
  }
}
