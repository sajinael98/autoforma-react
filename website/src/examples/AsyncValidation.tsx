import { useState } from "react";
import { createAutoForma } from "autoforma-react";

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
export default function ValidationExample() {
  const [saved, setSaved] = useState(false);
  return <div className="autoforma-example">
    <account.Form schema={accountSchema} validate={validators} onSubmit={() => setSaved(true)} />
    {saved && <p role="status">Account saved</p>}
  </div>;
}
