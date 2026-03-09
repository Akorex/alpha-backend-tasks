import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { CandidateSummary } from "./entities/candidate-summary.entity";
import { Repository } from "typeorm";
import { DocumentService } from "./document.service";
import { QueueService } from "../queue/queue.service";
import { AuthUser } from "../auth/auth.types";
import { randomUUID } from "crypto";

export interface GenerateSummaryJobPayload {
  summaryId: string;
  candidateId: string;
}

@Injectable()
export class SummaryService {
  constructor(
    @InjectRepository(CandidateSummary)
    private readonly summaryRepository: Repository<CandidateSummary>,
    private readonly documentService: DocumentService,
    private readonly queueService: QueueService,
  ) {}

  async requestGeneration(user: AuthUser, candidateId: string) {
    await this.documentService.resolveCandidate(user, candidateId);

    const summary = this.summaryRepository.create({
      id: randomUUID(),
      candidateId,
      status: "pending",
    });

    await this.summaryRepository.save(summary);

    this.queueService.enqueue<GenerateSummaryJobPayload>("generate-summary", {
      summaryId: summary.id,
      candidateId,
    });

    return summary;
  }

  async listSummaries(user: AuthUser, candidateId: string) {
    await this.documentService.resolveCandidate(user, candidateId);

    return await this.summaryRepository.find({
      where: {
        candidateId,
      },
      order: { createdAt: "DESC" },
    });
  }

  async getSummary(user: AuthUser, candidateId: string, summaryId: string) {
    await this.documentService.resolveCandidate(user, candidateId);

    const summary = await this.summaryRepository.findOne({
      where: {
        id: summaryId,
      },
    });

    if (!summary) {
      throw new NotFoundException(`Summary ${summaryId} not found`);
    }

    return summary;
  }
}
