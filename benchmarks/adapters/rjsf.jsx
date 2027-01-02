import React, {useMemo, useRef} from "react";
import Form from "@rjsf/core";
import validator from "@rjsf/validator-ajv8";

export function Adapter({fields, report}) {
  const ref = useRef(null);
  const schema = useMemo(() => ({
    type:"object",
    required: fields.map(field=>field.name),
    properties: Object.fromEntries(fields.map(field => [field.name,{type:"string", title:field.label, default:field.value, minLength:1}])),
  }), [fields]);
  const formData = useMemo(() => Object.fromEntries(fields.map(field => [field.name,field.value])), [fields]);
  return <>
    <Form schema={schema} validator={validator} formData={formData} ref={ref}
      noHtml5Validate liveValidate={false}
      onSubmit={({formData})=>report("submitted",formData)}
      onError={errors=>report("invalid",errors)}>
      <></>
    </Form>
    <button type="button" data-bench-submit onClick={()=>ref.current.submit()}>Save</button>
  </>;
}
