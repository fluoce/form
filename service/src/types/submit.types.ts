import { Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsISO8601,
  Max,
  Min,
  MaxLength,
  IsBoolean,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
} from 'class-validator';
import { JsonValue } from '@prisma/client/runtime/client';

export class SubmissionQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000000)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;

  @IsOptional()
  @IsISO8601()
  snapshotAt?: string;
}

export class SubmitDto {
  @IsString()
  formId: string;

  @IsString()
  pageId: string;

  @IsString()
  submissionId: string;

  @IsObject()
  answers: Record<string, any>;

  @IsOptional()
  @IsBoolean()
  done?: boolean;

  @IsOptional()
  @IsBoolean()
  start?: boolean;
}

export class SubmitDeleteDto {
  @IsNotEmpty()
  @IsArray()
  submitIds: string[];
}

export type SubmissionAnswerType = {
  id: string;
  submitId: string;
  fieldId: string;
  valueText: string | null;
  valueNumber: number | null;
  valueBoolean: boolean | null;
  valueJson: JsonValue | null;
  createdAt: Date | string;
  updatedAt: Date | string;
};

export type DeviceType =
  | 'desktop'
  | 'embedded'
  | 'mobile'
  | 'smarttv'
  | 'tablet'
  | 'wearable'
  | 'xr';

export type SubmitType = {
  id: string;
  formId: string;
  status: 'COMPLETED' | 'PARTIAL';
  createdAt: Date | string;
  updatedAt: Date | string;
  completedAt: Date | string | null;
  ipAddress: string | null;
  device: string | DeviceType | null;
  os: string | null;
  browser: string | null;
  submissionAnswer: SubmissionAnswerType[];
};

export type SubmissionsType = {
  formFields: {
    id: string;
    config: JsonValue;
  }[];
  submissions: SubmitType[];
};
