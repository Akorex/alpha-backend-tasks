import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { SampleCandidate } from "../entities/sample-candidate.entity";
import { Repository } from "typeorm";
import { UploadDocumentDto } from "./dto/upload-document.dto";
import { AuthUser } from "../auth/auth.types";
import { CandidateDocument } from "./entities/candidate-document.entity";
import { randomUUID } from "crypto";

@Injectable()
export class DocumentService {
  constructor(
    @InjectRepository(SampleCandidate)
    private readonly candidateRepository: Repository<SampleCandidate>,

    @InjectRepository(CandidateDocument)
    private readonly documentRepository: Repository<CandidateDocument>,
  ) {}

  async uploadDocument(
    user: AuthUser,
    candidateId: string,
    dto: UploadDocumentDto,
  ): Promise<CandidateDocument> {
    const candidate = await this.resolveCandidate(user, candidateId);

    const storageKey = `uploads/${candidate.workspaceId}/${candidate.id}/${randomUUID()}-${dto.fileName}`;
    const document = this.documentRepository.create({
      id: randomUUID(),
      candidateId,
      documentType: dto.documentType,
      fileName: dto.fileName,
      storageKey,
      rawText: dto.rawText,
    });

    return this.documentRepository.save(document);
  }

  async getDocumentsForCandidate(
    user: AuthUser,
    candidateId: string,
  ): Promise<CandidateDocument[]> {
    await this.resolveCandidate(user, candidateId);

    return this.documentRepository.find({
      where: {
        candidateId,
      },
    });
  }

  async resolveCandidate(
    user: AuthUser,
    candidateId: string,
  ): Promise<SampleCandidate> {
    const candidate = await this.candidateRepository.findOne({
      where: {
        id: candidateId,
      },
    });

    if (!candidate) {
      throw new NotFoundException("Candidate not found");
    }

    if (candidate.workspaceId !== user.workspaceId) {
      throw new ForbiddenException("You do not have access to this candidate");
    }

    return candidate;
  }
}
