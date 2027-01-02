import { memo, useMemo } from "react";
import { useFormConfig } from "../FormGenerator/FormConfigContext.js";
import { lookupPath } from "../../utils/formHelpers.js";
import { DynamicField, mergeSchema } from "./DynamicField.js";
import { ResolvedField } from "./ResolvedField.js";
import type { FieldRendererProps } from "./types.js";

export { normalizeDependsOn } from "../../utils/formHelpers.js";

// Only fields with a schema update handler subscribe to dependency changes.
const FieldRenderer = memo(function FieldRenderer({ fieldSchema, inheritedReadonly = false }: FieldRendererProps) {
  const { updateFieldSchema, control } = useFormConfig();
  const handler = lookupPath(updateFieldSchema, fieldSchema.name);
  const effective = useMemo(() => mergeSchema(fieldSchema, undefined, inheritedReadonly),
    [fieldSchema, inheritedReadonly]);
  return handler
    ? <DynamicField fieldSchema={fieldSchema} control={control} handler={handler} inheritedReadonly={inheritedReadonly} />
    : <ResolvedField fieldSchema={effective} control={control} />;
});

export default FieldRenderer;
