import { memo, useContext } from "react";
import FieldRenderer from "../FieldRenderer/FieldRenderer.js";
import { ReadonlyContext } from "../FormGenerator/FormConfigContext.js";
import type { AnyFieldSchema } from "../../types/form.types.js";
import type { SchemaRendererProps } from "./types.js";

export function renderSchemaFields(
  schema: readonly AnyFieldSchema[],
  inheritedReadonly: boolean,
  keyForField: (field: AnyFieldSchema, index: number) => string = field => field.name,
) {
  return schema.map((field, index) => (
    <FieldRenderer key={keyForField(field, index)} fieldSchema={field} inheritedReadonly={inheritedReadonly} />
  ));
}

const SchemaRenderer = memo(function SchemaRenderer({ schema }: SchemaRendererProps) {
  return renderSchemaFields(schema, useContext(ReadonlyContext));
});

export default SchemaRenderer;
