import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from "@nestjs/common";
import { FakeAuthGuard } from "../auth/fake-auth.guard";
import { CurrentUser } from "../auth/auth-user.decorator";
import { AuthUser } from "../auth/auth.types";
import { UploadDocumentDto } from "./dto/upload-document.dto";
import { DocumentService } from "./document.service";
import { SummaryService } from "./summary.service";

@Controller("candidates/:candidateId")
@UseGuards(FakeAuthGuard)
export class CandidatesController {
  constructor(
    private readonly documentService: DocumentService,
    private readonly summaryService: SummaryService,
  ) {}

  @Post("documents")
  async uploadDocument(
    @CurrentUser() user: AuthUser,
    @Param("candidateId") candidateId: string,
    @Body() dto: UploadDocumentDto,
  ) {
    return this.documentService.uploadDocument(user, candidateId, dto);
  }

  @Get("documents")
  async getDocuments(
    @CurrentUser() user: AuthUser,
    @Param("candidateId") candidateId: string,
  ) {
    return this.documentService.getDocumentsForCandidate(user, candidateId);
  }

  @Get("summaries/generate")
  @HttpCode(HttpStatus.ACCEPTED)
  async generateSummary(
    @CurrentUser() user: AuthUser,
    @Param("candidateId") candidateId: string,
  ) {
    return this.summaryService.requestGeneration(user, candidateId);
  }

  @Get("summaries")
  async listSummaries(
    @CurrentUser() user: AuthUser,
    @Param("candidateId") candidateId: string,
  ) {
    return this.summaryService.listSummaries(user, candidateId);
  }

  @Get("summaries/:summaryId")
  async getSummary(
    @CurrentUser() user: AuthUser,
    @Param("candidateId") candidateId: string,
    @Param("summaryId") summaryId: string,
  ) {
    return this.summaryService.getSummary(user, candidateId, summaryId);
  }
}
