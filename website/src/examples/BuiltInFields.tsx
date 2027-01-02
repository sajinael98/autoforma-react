import { useState } from "react";
import { createAutoForma } from "autoforma-react";

type Contact = { name: string; email: string; password: string; website: string; phone: string; birthday: string; appointment: string; time: string; notes: string; age: number | null; active: boolean; role: "admin" | "staff" };
const contact = createAutoForma<Contact>();
const contactSchema = contact.defineSchema([
  { type: "group", name: "identity", label: "Identity", fields: [
    { type: "text", name: "name", label: "Full name", required: true },
    { type: "email", name: "email", label: "Email", required: true, rules: { pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ } },
    { type: "password", name: "password", label: "Password", rules: { minLength: 8 } },
    { type: "url", name: "website", label: "Website" },
    { type: "tel", name: "phone", label: "Phone" },
    { type: "number", name: "age", label: "Age", rules: { integer: true, min: 18 } },
    { type: "checkbox", name: "active", label: "Active", initialValue: false },
    { type: "select", name: "role", label: "Role", initialValue: "staff", options: [{ label: "Staff", value: "staff" }, { label: "Admin", value: "admin" }] },
  ] },
  { type: "group", name: "schedule", label: "Schedule", fields: [
    { type: "date", name: "birthday", label: "Birthday" },
    { type: "datetime", name: "appointment", label: "Appointment" },
    { type: "time", name: "time", label: "Time" },
    { type: "textarea", name: "notes", label: "Notes" },
  ] },
]);

export default function ContactExample() {
  const [saved, setSaved] = useState(false);
  return <div className="autoforma-example">
    <contact.Form schema={contactSchema} onSubmit={() => setSaved(true)} />
    {saved && <p role="status">Contact saved</p>}
  </div>;
}
