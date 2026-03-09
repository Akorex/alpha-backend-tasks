import {
  Inject,
  Injectable,
  Logger,
  OnApplicationBootstrap,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";

import {
  CandidateSummaryInput,
  SUMMARIZATION_PROVIDER,
  SummarizationProvider,
} from "../llm/summarization-provider.interface";
import { EnqueuedJob, QueueService } from "../queue/queue.service";
import { CandidateDocument } from "./entities/candidate-document.entity";
import { CandidateSummary } from "./entities/candidate-summary.entity";
import { GenerateSummaryJobPayload } from "./summary.service";

const JOB_NAME = "generate-summary";
const POLL_INTERVAL_MS = 2000;

@Injectable()
export class SummaryWorkerService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SummaryWorkerService.name);
  private readonly processedJobIds = new Set<string>();

  constructor(
    @InjectRepository(CandidateSummary)
    private readonly summaryRepository: Repository<CandidateSummary>,
    @InjectRepository(CandidateDocument)
    private readonly documentRepository: Repository<CandidateDocument>,
    private readonly queueService: QueueService,
    @Inject(SUMMARIZATION_PROVIDER)
    private readonly summarizationProvider: SummarizationProvider,
  ) {}

  onApplicationBootstrap(): void {
    setInterval(() => void this.poll(), POLL_INTERVAL_MS);
  }

  private async poll(): Promise<void> {
    const jobs = this.queueService
      .getQueuedJobs()
      .filter(
        (job) => job.name === JOB_NAME && !this.processedJobIds.has(job.id),
      ) as EnqueuedJob<GenerateSummaryJobPayload>[];

    for (const job of jobs) {
      this.processedJobIds.add(job.id);
      await this.processJob(job.payload);
    }
  }

  private async processJob(payload: GenerateSummaryJobPayload): Promise<void> {
    const { summaryId, candidateId } = payload;
    this.logger.log(`Processing summary job: ${summaryId}`);

    try {
      const documents = await this.documentRepository.find({
        where: { candidateId },
      });

      if (documents.length === 0) {
        throw new Error("No documents found for candidate");
      }

      const input: CandidateSummaryInput = {
        candidateId,
        documents: documents.map((d) => d.rawText),
      };

      const result =
        await this.summarizationProvider.generateCandidateSummary(input);

      await this.summaryRepository.update(summaryId, {
        status: "completed",
        score: result.score,
        strengths: result.strengths,
        concerns: result.concerns,
        summary: result.summary,
        recommendedDecision: result.recommendedDecision,
        provider: "gemini",
        promptVersion: "v1",
      });

      this.logger.log(`Summary ${summaryId} completed`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      this.logger.error(`Summary ${summaryId} failed: ${message}`);

      await this.summaryRepository.update(summaryId, {
        status: "failed",
        errorMessage: message,
      });
    }
  }
}
