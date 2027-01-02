import { useId, useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";
import {
  createAutoForma, definePlugin, Controller, SchemaRenderer, getChildSchema,
  type AnyFieldSchema, type TypedFormRef, type UpdateFieldSchemaHandler,
} from "../../lib";

const meta = { title: "Examples/AutoForma 2", parameters: { controls: { disable: true } } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

type Contact = { name: string; email: string; password: string; website: string; phone: string; birthday: string; appointment: string; time: string; notes: string; age: number | null; active: boolean; role: "admin" | "staff" };
const contact = createAutoForma<Contact>();
const contactSchema = contact.defineSchema([
  { type: "group", name: "identity", label: "Identity", fields: [
    { type: "text", name: "name", label: "Full name", required: true },
    { type: "email", name: "email", label: "Email", required: true, rules: { pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ } },
    { type: "password", name: "password", label: "Password", rules: { minLength: 8 } },
    { type: "url", name: "website", label: "Website" },
    { type: "tel", name: "phone", label: "Phone" },
    { type: "number", name: "age", label: "Age", rules: { integer: true, min: 18 } },
    { type: "checkbox", name: "active", label: "Active", initialValue: false },
    { type: "select", name: "role", label: "Role", initialValue: "staff", options: [{ label: "Staff", value: "staff" }, { label: "Admin", value: "admin" }] },
  ] },
  { type: "group", name: "schedule", label: "Schedule", fields: [
    { type: "date", name: "birthday", label: "Birthday" },
    { type: "datetime", name: "appointment", label: "Appointment" },
    { type: "time", name: "time", label: "Time" },
    { type: "textarea", name: "notes", label: "Notes" },
  ] },
]);

function ContactExample() {
  const [saved, setSaved] = useState(false);
  return <div className="autoforma-example">
    <contact.Form schema={contactSchema} onSubmit={() => setSaved(true)} />
    {saved && <p role="status">Contact saved</p>}
  </div>;
}
export const BuiltInFields: Story = {
  render: () => <ContactExample />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Submit" }));
    await userEvent.type(canvas.getByLabelText("Full name"), "Taylor");
    await userEvent.type(canvas.getByLabelText("Email"), "taylor@example.com");
    await userEvent.click(canvas.getByRole("button", { name: "Submit" }));
    await expect(await canvas.findByText("Contact saved")).toBeVisible();
  },
};

type Order = { supplier: { name: string }; lines: { item: string; qty: number | null; price: number | null; total: number }[] };
const order = createAutoForma<Order>();
const orderSchema = order.defineSchema([
  { type: "object", name: "supplier", label: "Supplier", fields: [
    { type: "text", name: "name", label: "Supplier name", required: true },
  ] },
  { type: "array", name: "lines", label: "Order lines", initialValue: [{}], rules: { minLength: 1 }, fields: [
    { type: "text", name: "item", label: "Item", required: true },
    { type: "number", name: "qty", label: "Quantity", initialValue: 1, required: true, rules: { min: 1, integer: true } },
    { type: "number", name: "price", label: "Price", initialValue: 12, required: true, rules: { min: 0 } },
    { type: "number", name: "total", label: "Total", initialValue: 12, readonly: true },
  ] },
]);
const orderChanges = order.defineFieldChanges({
  "lines.qty": ({ path, getValues, setValue }) => {
    const i = Number(path.split(".")[1]);
    setValue(`lines.${i}.total`, (getValues(`lines.${i}.qty`) ?? 0) * (getValues(`lines.${i}.price`) ?? 0), { shouldDirty: true });
  },
  "lines.price": ({ path, getValues, setValue }) => {
    const i = Number(path.split(".")[1]);
    setValue(`lines.${i}.total`, (getValues(`lines.${i}.qty`) ?? 0) * (getValues(`lines.${i}.price`) ?? 0), { shouldDirty: true });
  },
});
function OrderExample() {
  const [values, setValues] = useState<Order | null>(null);
  return <div className="autoforma-example">
    <order.Form schema={orderSchema} onFieldChange={orderChanges} onSubmit={setValues} />
    {values && <pre aria-label="Submitted values">{JSON.stringify(values, null, 2)}</pre>}
  </div>;
}
export const NestedCollections: Story = {
  render: () => <OrderExample />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.clear(canvas.getByLabelText("Quantity"));
    await userEvent.type(canvas.getByLabelText("Quantity"), "3");
    await waitFor(() => expect(canvas.getByLabelText("Total")).toHaveValue(36));
    await userEvent.click(canvas.getByRole("button", { name: /^Add$/ }));
    await expect(canvas.getAllByLabelText("Quantity")).toHaveLength(2);
    await userEvent.click(canvas.getAllByRole("button", { name: /^Remove$/ })[1]);
    await expect(canvas.getAllByLabelText("Quantity")).toHaveLength(1);
  },
};

const account = createAutoForma<{ username: string; accepted: boolean }>();
const accountSchema = account.defineSchema([
  { type: "text", name: "username", label: "Username", required: "Enter a username", rules: { minLength: 3 } },
  { type: "checkbox", name: "accepted", label: "Accept terms", initialValue: false },
]);
const validators = account.defineValidators({
  username: async ({ value }) => {
    await new Promise(resolve => setTimeout(resolve, 30));
    return value?.toLowerCase() === "taken" ? "Username is unavailable" : undefined;
  },
  accepted: ({ value }) => value ? undefined : "Accept the terms",
});
function ValidationExample() {
  const [saved, setSaved] = useState(false);
  return <div className="autoforma-example">
    <account.Form schema={accountSchema} validate={validators} onSubmit={() => setSaved(true)} />
    {saved && <p role="status">Account saved</p>}
  </div>;
}
export const AsyncValidation: Story = {
  render: () => <ValidationExample />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText("Username"), "taken");
    await userEvent.click(canvas.getByLabelText("Accept terms"));
    await userEvent.click(canvas.getByRole("button", { name: "Submit" }));
    await expect(await canvas.findByText("Username is unavailable")).toBeVisible();
    await userEvent.clear(canvas.getByLabelText("Username"));
    await userEvent.type(canvas.getByLabelText("Username"), "available");
    await userEvent.click(canvas.getByRole("button", { name: "Submit" }));
    await expect(await canvas.findByText("Account saved")).toBeVisible();
  },
};

const record = createAutoForma<{ name: string; enabled: boolean }>();
const recordSchema = record.defineSchema([
  { type: "text", name: "name", label: "Record name", required: true },
  { type: "checkbox", name: "enabled", label: "Enabled" },
]);
function RecordExample() {
  const ref = useRef<TypedFormRef<{ name: string; enabled: boolean }>>(null);
  const [values, setValues] = useState({ name: "First record", enabled: true });
  const [readonly, setReadonly] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [result, setResult] = useState("");
  return <div className="autoforma-example">
    <p role="status">{dirty ? "Unsaved changes" : "Clean"}</p>
    <record.Form ref={ref} values={values} valuesMode="reset" readonly={readonly} schema={recordSchema}
      asForm={false} submitButton={false} onDirty={setDirty} onSubmit={() => {}} />
    <button type="button" onClick={async () => {
      try { setResult((await ref.current?.submit())?.status ?? "Not ready"); }
      catch { setResult("Save failed"); }
    }}>Save externally</button>
    <button type="button" onClick={() => ref.current?.reset()}>Reset</button>
    <button type="button" onClick={() => setValues({ name: "Second record", enabled: false })}>Load another record</button>
    <button type="button" onClick={() => setReadonly(v => !v)}>{readonly ? "Enable editing" : "Make readonly"}</button>
    {result && <p>Result: {result}</p>}
  </div>;
}
export const ExternalActionsAndReadonly: Story = {
  render: () => <RecordExample />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText("Record name"), " edited");
    await expect(await canvas.findByText("Unsaved changes")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Load another record" }));
    await waitFor(() => expect(canvas.getByLabelText("Record name")).toHaveValue("Second record"));
    await userEvent.click(canvas.getByRole("button", { name: "Make readonly" }));
    await expect(canvas.getByLabelText("Enabled")).toBeDisabled();
    await userEvent.click(canvas.getByRole("button", { name: "Save externally" }));
    await expect(await canvas.findByText("Result: submitted")).toBeVisible();
  },
};

const address = createAutoForma<{ country: string; city: string }>();
const addressSchema = address.defineSchema([
  { type: "select", name: "country", label: "Country", initialValue: "US", options: [{ label: "United States", value: "US" }, { label: "Jordan", value: "JO" }] },
  { type: "select", name: "city", label: "City", dependsOn: ["country"], options: [] },
]);
const updateCity: UpdateFieldSchemaHandler<AnyFieldSchema> = async ({ values, signal }) => {
  await new Promise(resolve => setTimeout(resolve, values.country === "US" ? 160 : 30));
  if (signal.aborted) return;
  return { label: values.country === "JO" ? "City in Jordan" : "City in the US", options:
    values.country === "JO" ? [{ label: "Amman", value: "AMM" }] : [{ label: "Chicago", value: "CHI" }] };
};
const addressChanges = address.defineFieldChanges({ country: ({ setValue }) => setValue("city", "") });
const addressUpdates = { city: updateCity };
export const DependentFields: Story = {
  render: () => <div className="autoforma-example"><address.Form schema={addressSchema} updateFieldSchema={addressUpdates}
    onFieldChange={addressChanges} onSubmit={() => {}} /></div>,
  play: async ({ canvas, userEvent }) => {
    await userEvent.selectOptions(canvas.getByLabelText("Country"), "JO");
    const city = await canvas.findByLabelText("City in Jordan");
    await userEvent.selectOptions(city, "AMM");
    await expect(city).toHaveValue("AMM");
    await expect(canvas.queryByRole("option", { name: "Chicago" })).not.toBeInTheDocument();
  },
};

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
function PluginExample() {
  const [saved, setSaved] = useState("");
  return <div className="autoforma-example">
    <custom.Form schema={customSchema} onSubmit={v => setSaved(v.warehouse)} />
    {saved && <p role="status">Saved: {saved}</p>}
  </div>;
}
export const CustomPlugin: Story = {
  render: () => <PluginExample />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText("Transfer title"), "Restock");
    await userEvent.selectOptions(canvas.getByLabelText("Warehouse"), "central");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(await canvas.findByText("Saved: central")).toBeVisible();
  },
};
