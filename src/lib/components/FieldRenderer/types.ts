import type { Control } from "react-hook-form";
import type { AnyFieldSchema, FormValues } from "../../types/form.types.js";

export interface FieldRendererProps {
  fieldSchema: AnyFieldSchema;
  inheritedReadonly?: boolean;
}

export type FieldProps = {
  fieldSchema: AnyFieldSchema;
  control: Control<FormValues>;
};
