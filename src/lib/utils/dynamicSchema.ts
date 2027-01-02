import type { AnyFieldSchema, FormValues, UpdateFieldSchemaHandler } from "../types/form.types.js";

export function startSchemaUpdate(
  handler: UpdateFieldSchemaHandler<AnyFieldSchema>,
  fieldSchema: AnyFieldSchema,
  values: FormValues,
  resolve: (patch: Partial<AnyFieldSchema> | undefined) => void,
  reject: (error: unknown) => void,
): () => void {
  const controller = new AbortController();
  Promise.resolve().then(() => {
    if (controller.signal.aborted) return undefined;
    return handler({ fieldSchema, path: fieldSchema.name, values, signal: controller.signal });
  }).then(patch => {
    if (!controller.signal.aborted) resolve(patch || undefined);
  }, error => {
    if (!controller.signal.aborted) reject(error);
  });
  return () => controller.abort();
}
