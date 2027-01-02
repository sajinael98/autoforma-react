import React, {useMemo} from "react";
import { createForm } from "@formily/core";
import { createSchemaField, FormProvider } from "@formily/react";

function Input({ value, onChange, onBlur, title, ...rest }) {
  return <input type="text" {...rest} aria-label={title} value={value ?? ""} onChange={event=>onChange(event.target.value)} onBlur={onBlur}/>;
}
const SchemaField = createSchemaField({components:{Input}});

export function Adapter({fields, report}) {
  const model = useMemo(() => {
    const form = createForm({ initialValues: Object.fromEntries(fields.map(field=>[field.name,field.value])) });
    const schema = {
      type:"object",
      properties:Object.fromEntries(fields.map(field=>[field.name, {
        type:"string", title:field.label, required:true,
        "x-component":"Input", "x-component-props":{"aria-label":field.label},
        // Formily supports submit validation; avoid unrelated per-keystroke rules.
        "x-validator":[{required:true, triggerType:"onSubmit"}],
      }])),
    };
    return {form,schema};
  },[fields]);
  return <>
    <FormProvider form={model.form}>
      <SchemaField schema={model.schema}/>
    </FormProvider>
    <button type="button" data-bench-submit onClick={async()=>{
      try { const values=await model.form.submit(); report("submitted",values); }
      catch(error) { report("invalid",String(error)); }
    }}>Save</button>
  </>;
}
