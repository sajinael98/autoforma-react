import { useState } from "react";
import { createAutoForma } from "autoforma-react";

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
export default function OrderExample() {
  const [values, setValues] = useState<Order | null>(null);
  return <div className="autoforma-example">
    <order.Form schema={orderSchema} onFieldChange={orderChanges} onSubmit={setValues} />
    {values && <pre aria-label="Submitted values">{JSON.stringify(values, null, 2)}</pre>}
  </div>;
}
