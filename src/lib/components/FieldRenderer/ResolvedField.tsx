import { memo } from "react";
import { ReadonlyContext, useFormConfig } from "../FormGenerator/FormConfigContext.js";
import { lookupPath } from "../../utils/formHelpers.js";
import { NativeField } from "./NativeField.js";
import type { AnyFieldSchema, UiConfig } from "../../types/form.types.js";
import type { FieldProps } from "./types.js";

export function findCustomRenderer(fieldSchema: AnyFieldSchema, uiConfig?: UiConfig<AnyFieldSchema>) {
  return lookupPath(uiConfig?.renderersByName, fieldSchema.name) ??
    (uiConfig?.renderersByType && Object.hasOwn(uiConfig.renderersByType, fieldSchema.type)
      ? uiConfig.renderersByType[fieldSchema.type] : undefined);
}

export const ResolvedField = memo(function ResolvedField({ fieldSchema, control }: FieldProps) {
  const { uiConfig } = useFormConfig();
  if (fieldSchema.visible === false) return null;
  const CustomRenderer = findCustomRenderer(fieldSchema, uiConfig);
  const Wrapper = uiConfig?.fieldWrapper;
  const content = CustomRenderer
    ? <CustomRenderer control={control} fieldSchema={fieldSchema} />
    : <NativeField fieldSchema={fieldSchema} control={control} />;
  return (
    <ReadonlyContext.Provider value={Boolean(fieldSchema.readonly)}>
      {Wrapper ? <Wrapper control={control} fieldSchema={fieldSchema}>{content}</Wrapper> : content}
    </ReadonlyContext.Provider>
  );
});

