import { useState } from "react";
import { AutoForm, useAutoFormContext, useWatch, type TypedSchema } from "autoforma-react";

interface Profile {
  name: string;
}

const schema: TypedSchema<Profile> = [
  { name: "name", type: "text", label: "Name", required: true },
];

function FormActions() {
  const { control, setValue } = useAutoFormContext<Profile>();
  const name = useWatch({ control, name: "name" });
  return (
    <>
      <p role="status">Hello, {name || "guest"}!</p>
      <button type="button" onClick={() => setValue("name", "", { shouldDirty: true })}>
        Clear
      </button>
    </>
  );
}

export default function DirectFormExample() {
  const [submitted, setSubmitted] = useState<Profile | null>(null);
  return (
    <div className="autoforma-example">
      <AutoForm<Profile> schema={schema} onSubmit={setSubmitted}>
        <FormActions />
      </AutoForm>
      {submitted && <pre aria-label="Submitted values">{JSON.stringify(submitted, null, 2)}</pre>}
    </div>
  );
}
