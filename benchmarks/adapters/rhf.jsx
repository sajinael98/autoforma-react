import React from "react";
import { useForm } from "react-hook-form";

export function Adapter({ fields, report }) {
  const { register, handleSubmit, formState: {errors} } = useForm({
    defaultValues: Object.fromEntries(fields.map(field => [field.name, field.value])),
    mode: "onSubmit",
  });
  return <>
    {fields.map(field => <div key={field.name}>
      <label htmlFor={field.name}>{field.label}</label>
      <input type="text" id={field.name} {...register(field.name, {required: true})} />
      {errors[field.name] && <span role="alert">Required</span>}
    </div>)}
    <button type="button" data-bench-submit onClick={() => void handleSubmit(v=>report("submitted",v),e=>report("invalid",Object.keys(e)))()}>Save</button>
  </>;
}
