import { createAutoForma, type AnyFieldSchema, type UpdateFieldSchemaHandler } from "autoforma-react";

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

export default function AddressExample() {
  return <div className="autoforma-example"><address.Form schema={addressSchema} updateFieldSchema={addressUpdates}
    onFieldChange={addressChanges} onSubmit={values => console.log(values)} /></div>;
}
