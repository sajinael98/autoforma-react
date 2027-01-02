import type { AnyFieldSchema } from "../../types/form.types.js";

export interface SchemaRendererProps<TFieldSchema extends AnyFieldSchema = AnyFieldSchema> {
  schema: readonly TFieldSchema[];
}
