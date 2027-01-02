import type { AnyFieldSchema } from "../../types/form.types.js";

export interface FieldRendererProps {
  fieldSchema: AnyFieldSchema;
  inheritedReadonly?: boolean;
}
