ALTER TABLE "Form" ADD COLUMN "publishedSnapshot" JSONB;

ALTER TABLE "SubmissionAnswer" ADD COLUMN "fieldConfig" JSONB;
UPDATE "SubmissionAnswer" a SET "fieldConfig" = f.config
FROM "FormField" f WHERE f.id = a."fieldId";

-- Preserve answers when a field is removed from the editable draft.
ALTER TABLE "SubmissionAnswer" DROP CONSTRAINT "SubmissionAnswer_fieldId_fkey";

UPDATE "Form" f SET "publishedSnapshot" = jsonb_build_object(
  'name', f.name, 'slug', f.slug, 'title', f.title, 'description', f.description,
  'theme', f.theme, 'formPage', COALESCE((
    SELECT jsonb_agg(jsonb_build_object(
      'id', p.id, 'formId', p."formId", 'name', p.name, 'position', p.position,
      'formField', COALESCE((
        SELECT jsonb_agg(jsonb_build_object('id', x.id, 'formId', x."formId",
          'formPageId', x."formPageId", 'position', x.position, 'config', x.config)
          ORDER BY x.position, x.id)
        FROM "FormField" x WHERE x."formPageId" = p.id
      ), '[]'::jsonb)
    ) ORDER BY p.position, p.id)
    FROM "FormPage" p WHERE p."formId" = f.id
  ), '[]'::jsonb)
) WHERE f.status = 'PUBLISHED';
