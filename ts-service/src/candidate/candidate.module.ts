import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { SampleCandidate } from "../entities/sample-candidate.entity";
import { CandidateDocument } from "./entities/candidate-document.entity";
import { CandidateSummary } from "./entities/candidate-summary.entity";
import { QueueModule } from "../queue/queue.module";
import { LlmModule } from "../llm/llm.module";
import { CandidatesController } from "./candidates.controller";
import { DocumentService } from "./document.service";
import { SummaryService } from "./summary.service";
import { SummaryWorkerService } from "./summary-worker.service";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      SampleCandidate,
      CandidateDocument,
      CandidateSummary,
    ]),
    LlmModule,
  ],
  controllers: [CandidatesController],
  providers: [DocumentService, SummaryService, SummaryWorkerService],
})
export class CandidateModule {}
