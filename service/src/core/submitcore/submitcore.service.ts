import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/lib/prisma/prisma.service';
import { UlidService } from 'src/lib/ulid/ulid.service';
import {
  SubmissionQueryDto,
  SubmitDeleteDto,
  SubmitDto,
} from 'src/types/submit.types';
import { UserAgentType } from 'src/types/types';

@Injectable()
export class SubmitcoreService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ulidService: UlidService,
  ) {}

  async addSubmissionAnswer(
    data: SubmitDto,
    meta: {
      ipAddress: string;
      userAgent: UserAgentType;
    },
    fieldConfigs: Record<string, Prisma.JsonValue>,
  ): Promise<Boolean> {
    return await this.prisma.$transaction(async (prisma) => {
      const submit = await prisma.submit.upsert({
        where: {
          id: data.submissionId,
        },
        create: {
          id: data.submissionId,
          formId: data.formId,
          status: data?.done ? 'COMPLETED' : undefined,
          ipAddress: meta.ipAddress,
          device: meta.userAgent.device,
          os: meta.userAgent.os,
          browser: meta.userAgent.browser,
          completedAt: data?.done ? new Date() : undefined,
        },
        update: {
          updatedAt: new Date(),
          status: data?.done ? 'COMPLETED' : undefined,
          completedAt: data?.done ? new Date() : undefined,
        },
      });
      if (!submit) {
        return false;
      }
      const answers = Object.entries(data.answers);
      if (!answers.length) {
        return false;
      }
      await Promise.all(
        answers.map(([fieldId, value]) =>
          prisma.submissionAnswer.upsert({
            where: {
              submitId_fieldId: {
                submitId: submit.id,
                fieldId,
              },
            },
            create: {
              id: this.ulidService.generateSubmissionAnswerId('ans'),
              submitId: submit.id,
              fieldId,
              fieldConfig:
                fieldConfigs[fieldId] === null
                  ? Prisma.JsonNull
                  : (fieldConfigs[fieldId] as Prisma.InputJsonValue),
              valueText: typeof value === 'string' ? value : null,
              valueNumber: typeof value === 'number' ? value : null,
              valueBoolean: typeof value === 'boolean' ? value : null,
              valueJson:
                value !== null &&
                (Array.isArray(value) || typeof value === 'object')
                  ? value
                  : null,
            },
            update: {
              valueText: typeof value === 'string' ? value : null,
              valueNumber: typeof value === 'number' ? value : null,
              valueBoolean: typeof value === 'boolean' ? value : null,
              valueJson:
                value !== null &&
                (Array.isArray(value) || typeof value === 'object')
                  ? value
                  : null,
            },
          }),
        ),
      );
      return true;
    });
  }

  async getSubmitOverview(formId: string) {
    const [total, completed, desktop, mobile, tablet] = await Promise.all([
      this.prisma.submit.count({
        where: {
          formId,
        },
      }),
      this.prisma.submit.count({
        where: {
          formId,
          status: 'COMPLETED',
        },
      }),
      this.prisma.submit.count({
        where: {
          formId,
          device: 'desktop',
        },
      }),
      this.prisma.submit.count({
        where: {
          formId,
          device: 'mobile',
        },
      }),
      this.prisma.submit.count({
        where: {
          formId,
          device: 'tablet',
        },
      }),
    ]);
    return {
      submissionCounts: {
        total,
        completed,
        partial: total - completed,
      },
      deviceCounts: {
        desktop,
        mobile,
        tablet,
        other: total - desktop - mobile - tablet,
      },
    };
  }

  async getSubmissions(formId: string, query: SubmissionQueryDto) {
    const { page = 1, limit = 20 } = query;
    const search = query.search?.trim();
    const numeric =
      search && Number.isFinite(Number(search)) ? Number(search) : undefined;
    const snapshotAt = query.snapshotAt ?? new Date().toISOString();
    const where: Prisma.SubmitWhereInput = { formId, createdAt: { lte: new Date(snapshotAt) } };
    if (search) {
      const contains = { contains: search, mode: 'insensitive' as const };
      where.OR = [
        { id: contains },
        { device: contains },
        { browser: contains },
        { os: contains },
        ...('COMPLETED'.includes(search.toUpperCase())
          ? [{ status: 'COMPLETED' as const }]
          : []),
        ...('PARTIAL'.includes(search.toUpperCase())
          ? [{ status: 'PARTIAL' as const }]
          : []),
        { submissionAnswer: { some: { valueText: contains } } },
        ...(numeric !== undefined
          ? [{ submissionAnswer: { some: { valueNumber: numeric } } }]
          : []),
        ...(search.toLowerCase() === 'true' || search.toLowerCase() === 'false'
          ? [
              {
                submissionAnswer: {
                  some: { valueBoolean: search.toLowerCase() === 'true' },
                },
              },
            ]
          : []),
      ];
    }
    const [total, formFields, submissions] = await this.prisma.$transaction(
      [
        this.prisma.submit.count({ where }),
        this.prisma.formField.findMany({
          where: { formId },
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          select: { id: true, config: true },
        }),
        this.prisma.submit.findMany({
          where,
          skip: (page - 1) * limit,
          take: limit,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          include: { submissionAnswer: true },
        }),
      ],
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
    const fieldsById = new Map(formFields.map((field) => [field.id, field]));
    for (const submission of submissions) {
      for (const answer of submission.submissionAnswer) {
        if (answer.fieldConfig !== null) {
          fieldsById.set(answer.fieldId, {
            id: answer.fieldId,
            config: answer.fieldConfig,
          });
        }
      }
    }
    return {
      formFields: [...fieldsById.values()],
      submissions,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit), snapshotAt },
    };
  }

  async deleteSubmits(formId: string, data: SubmitDeleteDto): Promise<boolean> {
    const { count } = await this.prisma.submit.deleteMany({
      where: {
        formId,
        id: {
          in: data.submitIds,
        },
      },
    });

    return count > 0;
  }
}
