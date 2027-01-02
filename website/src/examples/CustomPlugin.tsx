import { useId, useState } from "react";
import { createAutoForma, definePlugin, Controller, SchemaRenderer, getChildSchema, type AnyFieldSchema } from "autoforma-react";

interface Resource extends AnyFieldSchema { type: "resource"; resource: "warehouses" }
interface Section extends AnyFieldSchema { type: "section"; layout: true }
const plugin = definePlugin({
  name: "resource-ui",
  uiConfig: { labels: { submit: "Save" } },
  fieldTypes: [{
    type: "section", kind: "layout", renderer: ({ fieldSchema }) => (
      <section><h3>{fieldSchema.label}</h3><SchemaRenderer schema={getChildSchema(fieldSchema)} /></section>
    ),
  }, {
    type: "resource", kind: "data",
    defaultValue: () => "",
    validateSchema: field => (field as Resource).resource === "warehouses" ? undefined : "Unsupported resource",
    renderer: function Warehouse({ fieldSchema, control }) {
      const id = useId();
      return <Controller name={fieldSchema.name} control={control} render={({ field, fieldState }) => (
        <div><label htmlFor={id}>{fieldSchema.label}</label>
          <select {...field} id={id} value={field.value ?? ""} disabled={fieldSchema.readonly}
            aria-invalid={!!fieldState.error}>
            <option value="">Choose a warehouse</option>
            <option value="central">Central warehouse</option>
            <option value="north">North warehouse</option>
          </select>
          {fieldState.error && <span role="alert">{fieldState.error.message}</span>}
        </div>
      )} />;
    },
  }],
});
const custom = createAutoForma<{ title: string; warehouse: string }, Resource | Section>({ plugins: [plugin] });
const customSchema = custom.defineSchema([
  { type: "section", layout: true, name: "general", label: "Stock transfer", fields: [
    { type: "text", name: "title", label: "Transfer title", required: true },
    { type: "resource", resource: "warehouses", name: "warehouse", label: "Warehouse", required: true },
  ] },
]);
export default function PluginExample() {
  const [saved, setSaved] = useState("");
  return <div className="autoforma-example">
    <custom.Form schema={customSchema} onSubmit={v => setSaved(v.warehouse)} />
    {saved && <p role="status">Saved: {saved}</p>}
  </div>;
}
