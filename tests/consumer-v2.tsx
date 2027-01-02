import { createRef } from "react";
import {
  AutoForm, createAutoForma, definePlugin, useAutoFormContext, Controller,
  type AnyFieldSchema, type TypedFormRef, type RulePath, type TypedSchema,
} from "autoforma-react";

interface PurchaseOrder {
  supplier: string;
  currency: "USD" | "EUR";
  submitted: boolean;
  details: { notes: string };
  lines: { quantity: number | null; sku: string; total: number }[];
  customer: { id: number; label: string } | null;
}
interface Resource extends AnyFieldSchema {
  type: "resource";
  resource: string;
}
interface Section extends AnyFieldSchema {
  type: "section";
  layout: true;
}
const factory = createAutoForma<PurchaseOrder, Resource | Section>();
const schema = factory.defineSchema([
  { type: "section", layout: true, name: "header", label: "Header", fields: [
    { type: "text", name: "supplier", label: "Supplier", required: true },
    { type: "resource", resource: "customers", name: "customer", label: "Customer", initialValue: null },
    { type: "select", name: "currency", label: "Currency", options: [{ label: "USD", value: "USD" }] },
  ] },
  { type: "checkbox", name: "submitted", label: "Submitted", initialValue: false },
  { type: "object", name: "details", label: "Details", fields: [{ type: "textarea", name: "notes", label: "Notes" }] },
  { type: "array", name: "lines", label: "Lines", fields: [
    { type: "number", name: "quantity", label: "Quantity", initialValue: 1, rules: { min: 1 } },
    { type: "text", name: "sku", label: "SKU" },
    { type: "number", name: "total", label: "Total", readonly: true },
  ] },
]);

const validators = factory.defineValidators({
  "lines.quantity": ({ value, values, path }) => {
    const typedQuantity: number | null | undefined = value;
    const typedCurrency: "USD" | "EUR" = values.currency;
    const typedPath: RulePath<PurchaseOrder> = path;
    console.log(typedCurrency,typedPath);
    return (typedQuantity ?? 0) > 0 ? undefined : "Quantity required";
  },
  "lines.0.sku": ({ value }) => value?.trim() ? undefined : "SKU required",
});
const changes=factory.defineFieldChanges({
  "lines.quantity": ({ value, getValues, setValue, setValues }) => {
    const qty: number | null | undefined = value;
    setValue("lines.0.total", (qty ?? 0) * 10);
    setValues({ "supplier": getValues("supplier") });
    // @ts-expect-error numeric data must not receive a string
    setValue("lines.0.total", "invalid");
    // @ts-expect-error unknown paths are not accepted
    setValue("unknown", 1);
  },
});

const ref = createRef<TypedFormRef<PurchaseOrder>>();
const labels = definePlugin({ name:"labels", uiConfig:{ labels:{submit:"Save"} } });
export const example=<factory.Form schema={schema} ref={ref} plugins={[labels]} validate={validators} onFieldChange={changes}
  uiConfig={{renderersByType:{resource:({fieldSchema,control})=>{
    const resource: string = fieldSchema.resource;
    return <Controller name="customer" control={control} render={({field})=><button type="button"
      onClick={()=>field.onChange({id:1,label:resource})}>Pick</button>}/>;
  }}}} onSubmit={async values=>{
    const supplier: string=values.supplier;
    console.log(supplier,values.lines[0]?.quantity);
  }} />;
export const autoForm=<AutoForm<PurchaseOrder,Resource|Section> schema={schema} onSubmit={values=>console.log(values.currency)} />;
export function FormActions() {
  const form=useAutoFormContext<PurchaseOrder>();
  return <button onClick={async()=>{
    const result=await form.submit();
    if(result.status==="submitted") console.log(result.values.lines);
  }}>Save</button>;
}

// Compile-time regression tests: invalid model keys/types must be rejected.
const badName:TypedSchema<PurchaseOrder>=[
  // @ts-expect-error no such model field
  { type:"text",name:"notAField",label:"Invalid" },
];
const badType:TypedSchema<PurchaseOrder>=[
  // @ts-expect-error supplier is a string, not a number
  { type:"number",name:"supplier",label:"Invalid" },
];
const badNested:TypedSchema<PurchaseOrder>=[
  { type:"array",name:"lines",label:"Lines",fields:[
    // @ts-expect-error quantity is numeric
    { type:"text",name:"quantity",label:"Invalid" },
  ]},
];
const badChoice:TypedSchema<PurchaseOrder>=[
  // @ts-expect-error currency options must be USD or EUR
  { type:"select",name:"currency",label:"Currency",options:[{label:"GBP",value:"GBP"}] },
];
factory.defineValidators({
  // @ts-expect-error an unknown normalized path is rejected
  "lines.unknown":()=>undefined,
});
void [badName,badType,badNested,badChoice];
