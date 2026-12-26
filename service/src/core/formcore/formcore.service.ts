import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { isDeepStrictEqual } from 'node:util';
import { PrismaService } from 'src/lib/prisma/prisma.service';
import { SlugService } from 'src/lib/slug/slug.service';
import { UlidService } from 'src/lib/ulid/ulid.service';
import { CreateFormDto, FormType, UpdateFormDto } from 'src/types/form.types';

const snapshotSelect = {
  name: true,
  slug: true,
  title: true,
  description: true,
  theme: true,
  formPage: {
    orderBy: [{ position: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      formId: true,
      name: true,
      position: true,
      formField: {
        orderBy: [{ position: 'asc' }, { id: 'asc' }],
        select: {
          id: true,
          formId: true,
          formPageId: true,
          position: true,
          config: true,
        },
      },
    },
  },
} satisfies Prisma.FormSelect;

type FormSnapshot = Prisma.FormGetPayload<{ select: typeof snapshotSelect }>;

function snapshotOf(form: FormSnapshot): FormSnapshot {
  return {
    name: form.name,
    slug: form.slug,
    title: form.title,
    description: form.description,
    theme: form.theme,
    formPage: form.formPage,
  };
}

function withDraftStatus<
  T extends FormSnapshot & { publishedSnapshot: Prisma.JsonValue },
>(form: T) {
  const { publishedSnapshot, ...rest } = form;
  return {
    ...rest,
    hasUnpublishedChanges:
      !publishedSnapshot ||
      !isDeepStrictEqual(snapshotOf(form), publishedSnapshot),
  };
}

@Injectable()
export class FormcoreService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ulidService: UlidService,
    private readonly slugService: SlugService,
  ) {}

  async formSlugExist(workspaceId: string, slug: string): Promise<boolean> {
    const exist = await this.prisma.form.findUnique({
      where: {
        workspaceId_slug: {
          workspaceId,
          slug,
        },
      },
    });
    if (exist) {
      return true;
    }
    return false;
  }

  async createForm(
    userId: string,
    workspaceId: string,
    data: CreateFormDto,
  ): Promise<FormType | null> {
    let baseSlug = this.slugService.baseSlug(data.name);
    let slug = baseSlug;
    let tries = 0;
    const maxTries = 3;
    while ((await this.formSlugExist(workspaceId, slug)) && tries < maxTries) {
      slug = this.slugService.generateUniqueSlug(baseSlug);
      tries++;
    }
    if (!slug || (await this.formSlugExist(workspaceId, slug))) return null;
    return await this.prisma.form.create({
      data: {
        id: this.ulidService.generateFormId('form'),
        workspaceId,
        userId,
        name: data.name,
        slug,
        shareId: this.ulidService.generateFormShareId(),
        version: 1,
      },
    });
  }

  async updateForm(
    userId: string,
    formId: string,
    data: UpdateFormDto,
  ): Promise<FormType | null> {
    return await this.prisma.form.update({
      where: {
        id: formId,
        userId,
      },
      data: {
        ...data,
      },
    });
  }

  async deleteForm(userId: string, formId: string): Promise<FormType | null> {
    return await this.prisma.form.delete({
      where: {
        id: formId,
        userId,
      },
    });
  }

  async getForm(userId: string, formId: string) {
    const form = await this.prisma.form.findUnique({
      where: { id: formId, userId },
      include: {
        formPage: {
          orderBy: [{ position: 'asc' }, { id: 'asc' }],
          select: snapshotSelect.formPage.select,
        },
      },
    });
    return form ? withDraftStatus(form) : null;
  }

  async getTrashForm(
    userId: string,
    workspaceId: string,
  ): Promise<FormType[] | null> {
    return await this.prisma.form.findMany({
      where: {
        userId,
        workspaceId,
        status: 'ARCHIVED',
      },
    });
  }

  async getForms(userId: string, workspaceId: string) {
    const forms = await this.prisma.form.findMany({
      where: { workspaceId, userId, status: { not: 'ARCHIVED' } },
      orderBy: { createdAt: 'asc' },
      include: {
        formPage: {
          orderBy: [{ position: 'asc' }, { id: 'asc' }],
          select: snapshotSelect.formPage.select,
        },
      },
    });
    return forms.map((form) => {
      const { formPage, ...summary } = withDraftStatus(form);
      return summary;
    });
  }

  async publishForm(userId: string, formId: string) {
    return this.prisma.$transaction(
      async (tx) => {
        const form = await tx.form.findFirst({
          where: { id: formId, userId, status: { not: 'ARCHIVED' } },
          include: {
            formPage: {
              orderBy: [{ position: 'asc' }, { id: 'asc' }],
              select: snapshotSelect.formPage.select,
            },
          },
        });
        if (!form) return null;
        const snapshot = snapshotOf(form);
        const changed = !isDeepStrictEqual(snapshot, form.publishedSnapshot);
        const updated = await tx.form.update({
          where: { id: formId },
          data: {
            publishedSnapshot: JSON.parse(
              JSON.stringify(snapshot),
            ) as Prisma.InputJsonValue,
            version:
              form.publishedSnapshot && changed ? { increment: 1 } : undefined,
            status: 'PUBLISHED',
          },
        });
        const { publishedSnapshot, ...result } = updated;
        return { ...result, hasUnpublishedChanges: false };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
  }

  async getPreviewForm(shareId: string): Promise<FormType | null> {
    return await this.prisma.form.findUnique({
      where: {
        shareId,
      },
      include: {
        formPage: {
          include: {
            formField: {
              orderBy: {
                position: 'asc',
              },
            },
          },
          orderBy: {
            position: 'asc',
          },
        },
      },
    });
  }

  async getFullForm(shareId: string) {
    const form = await this.prisma.form.findUnique({
      where: { shareId, status: 'PUBLISHED' },
    });
    if (!form?.publishedSnapshot) return null;
    const snapshot = form.publishedSnapshot as unknown as FormSnapshot;
    return {
      ...snapshot,
      id: form.id,
      shareId: form.shareId,
      status: form.status,
      version: form.version,
    };
  }

  async getPublishedPage(formId: string, pageId: string) {
    const form = await this.prisma.form.findUnique({
      where: { id: formId, status: 'PUBLISHED' },
      select: { publishedSnapshot: true },
    });
    const snapshot = form?.publishedSnapshot as unknown as FormSnapshot | null;
    return snapshot?.formPage.find((page) => page.id === pageId) ?? null;
  }
}
