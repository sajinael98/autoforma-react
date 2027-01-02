import { useRef, useState } from "react";
import { createAutoForma, type TypedFormRef } from "autoforma-react";

const record = createAutoForma<{ name: string; enabled: boolean }>();
const recordSchema = record.defineSchema([
  { type: "text", name: "name", label: "Record name", required: true },
  { type: "checkbox", name: "enabled", label: "Enabled" },
]);
export default function RecordExample() {
  const ref = useRef<TypedFormRef<{ name: string; enabled: boolean }>>(null);
  const [values, setValues] = useState({ name: "First record", enabled: true });
  const [readonly, setReadonly] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [result, setResult] = useState("");
  const [submitted, setSubmitted] = useState<{ name: string; enabled: boolean } | null>(null);
  return <div className="autoforma-example">
    <p role="status">{dirty ? "Unsaved changes" : "Clean"}</p>
    <record.Form ref={ref} values={values} valuesMode="reset" readonly={readonly} schema={recordSchema}
      asForm={false} submitButton={false} onDirty={setDirty} onSubmit={setSubmitted} />
    <button type="button" onClick={async () => {
      try { setResult((await ref.current?.submit())?.status ?? "Not ready"); }
      catch { setResult("Save failed"); }
    }}>Save externally</button>
    <button type="button" onClick={() => ref.current?.reset()}>Reset</button>
    <button type="button" onClick={() => setValues({ name: "Second record", enabled: false })}>Load another record</button>
    <button type="button" onClick={() => setReadonly(v => !v)}>{readonly ? "Enable editing" : "Make readonly"}</button>
    {result && <p>Result: {result}</p>}
    {submitted && <pre aria-label="Submitted values">{JSON.stringify(submitted, null, 2)}</pre>}
  </div>;
}
