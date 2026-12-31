import { FormcoreService } from './formcore.service';

jest.mock('src/lib/prisma/prisma.service', () => ({ PrismaService: class {} }));
jest.mock('src/lib/slug/slug.service', () => ({ SlugService: class {} }));
jest.mock('src/lib/ulid/ulid.service', () => ({ UlidService: class {} }));

describe('Form publication', () => {
  const draft = {
    id: 'form1',
    userId: 'user1',
    shareId: 'share1',
    status: 'PUBLISHED',
    version: 1,
    name: 'Example',
    slug: 'example',
    title: 'Original',
    description: null,
    theme: 'DEFAULT',
    formPage: [
      {
        id: 'page1',
        formId: 'form1',
        name: 'Page',
        position: 'a',
        formField: [
          {
            id: 'field1',
            formId: 'form1',
            formPageId: 'page1',
            position: 'a',
            config: { label: 'Original' },
          },
        ],
      },
    ],
  };
  const snapshot = () =>
    JSON.parse(
      JSON.stringify({
        name: draft.name,
        slug: draft.slug,
        title: draft.title,
        description: draft.description,
        theme: draft.theme,
        formPage: draft.formPage,
      }),
    );
  let prisma: any;
  let service: FormcoreService;
  beforeEach(() => {
    prisma = {
      form: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
      },
    };
    prisma.$transaction = jest.fn((fn) => fn(prisma));
    service = new FormcoreService(prisma, {} as never, {} as never);
  });

  it('serves the published snapshot after draft edits', async () => {
    prisma.form.findUnique.mockResolvedValue({
      ...draft,
      title: 'Edited',
      publishedSnapshot: snapshot(),
    });
    expect((await service.getFullForm('share1'))?.title).toBe('Original');
    expect(
      (await service.getForm('user1', 'form1'))?.hasUnpublishedChanges,
    ).toBe(true);
  });

  it('captures the draft and increments the version on publish', async () => {
    prisma.form.findFirst.mockResolvedValue({
      ...draft,
      title: 'Edited',
      publishedSnapshot: snapshot(),
    });
    prisma.form.update.mockResolvedValue({
      ...draft,
      title: 'Edited',
      version: 2,
    });
    await service.publishForm('user1', 'form1');
    expect(prisma.form.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          publishedSnapshot: expect.objectContaining({ title: 'Edited' }),
          version: { increment: 1 },
          status: 'PUBLISHED',
        }),
      }),
    );
  });

  it('does not increment the version when the snapshot is unchanged', async () => {
    prisma.form.findFirst.mockResolvedValue({
      ...draft,
      publishedSnapshot: snapshot(),
    });
    prisma.form.update.mockResolvedValue(draft);
    await service.publishForm('user1', 'form1');
    expect(prisma.form.update.mock.calls[0][0].data.version).toBeUndefined();
  });

  it('does not serve drafts', async () => {
    prisma.form.findUnique.mockResolvedValue(null);
    expect(await service.getFullForm('share1')).toBeNull();
  });
});
