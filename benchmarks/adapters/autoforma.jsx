import React, { useRef, useMemo } from "react";
import { AutoForm } from "autoforma-react";

export function Adapter({ fields, report, scenario }) {
  const ref = useRef(null);
  const props = useMemo(() => scenario === "array" ? {
    schema: [{ type: "array", name: "rows", label: "Rows", fields: Array.from({length:4}, (_, i)=>({ type:"text", name:"column"+i, label:"Column "+i, required:true, initialValue:"value" })) }],
    values: { rows: fields.map(() => Object.fromEntries(Array.from({length:4}, (_,i)=>["column"+i,"value"]))) },
  } : {
    schema: fields.map(({ name, label, value }) => ({ name, label, type:"text", required:true, initialValue:value })),
  }, [fields, scenario]);
  return <>
    <AutoForm {...props} asForm={false} submitButton={false} ref={ref}
      onSubmit={values => report("submitted", values)}
      onError={errors => report("invalid", errors)} />
    <button type="button" data-bench-submit onClick={() => void ref.current.submit()}>Save</button>
  </>;
}
