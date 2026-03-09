import { IsIn, IsNotEmpty, IsString } from "class-validator";

export const DOCUMENT_TYPES = ["resume", "cover-letter", "other"] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export class UploadDocumentDto {
  @IsString()
  @IsIn(DOCUMENT_TYPES)
  @IsNotEmpty()
  documentType!: DocumentType;

  @IsString()
  @IsNotEmpty()
  fileName!: string;

  @IsString()
  @IsNotEmpty()
  rawText!: string;
}
