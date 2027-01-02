import { memo, useContext } from "react";
import FieldRenderer from "../FieldRenderer/FieldRenderer.js";
import { ReadonlyContext } from "../FormGenerator/FormConfigContext.js";
import type { SchemaRendererProps } from "./types.js";

const SchemaRenderer = memo(function SchemaRenderer({ schema }: SchemaRendererProps) {
  const inheritedReadonly = useContext(ReadonlyContext);
  return schema.map(field => (
    <FieldRenderer key={field.name} fieldSchema={field} inheritedReadonly={inheritedReadonly} />
  ));
});

export default SchemaRenderer;
