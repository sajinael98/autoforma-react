import { createRef } from "react";
import { Controller, FormGenerator, SchemaRenderer, type FormGeneratorRef,
  type FormFieldSchema, type AnyFieldSchema, type ArrayFieldSchema,
  type FormGeneratorProps, type Validator } from "autoforma-react";

interface CurrencyField extends AnyFieldSchema {
  type: "currency";
  currency: string;
}
type Schema = FormFieldSchema | CurrencyField | ArrayFieldSchema<CurrencyField>;

const schema: Schema[] = [
  { type: "currency", name: "amount", label: "Amount", currency: "USD" },
  { type: "array", name: "rows", label: "Rows", fields: [
    { type: "currency", name: "amount", label: "Amount", currency: "USD" },
  ] },
];
const validate: Validator = async ({ path, value }) => value == null ? path + " required" : undefined;
const props: FormGeneratorProps<Schema> = {
  schema,
  valuesMode: "reset",
  validate: { amount: validate },
  uiConfig: {
    renderersByType: {
      currency: ({ fieldSchema, control }) => (
        <Controller name={fieldSchema.name} control={control}
          render={({field}) => <input {...field} value={field.value ?? ""} />} />
      ),
    },
  },
  onFieldChange: { amount: ({ setValues }) => setValues({ currency: "USD" }) },
  updateFieldSchema: { amount: async ({ signal }) => signal.aborted ? undefined : { label: "Updated" } },
  onSubmit: async values => { console.log(values); },
};
const ref = createRef<FormGeneratorRef>();
export const example = <FormGenerator<Schema> {...props} ref={ref} />;
export const nested = <SchemaRenderer schema={schema} />;
