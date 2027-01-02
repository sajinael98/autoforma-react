import { useState } from "react";
import { createAutoForma } from "autoforma-react";

interface Product {
  name: string;
  price: number | null;
  active: boolean;
}

const ProductForm = createAutoForma<Product>();
const schema = ProductForm.defineSchema([
  { name: "name", type: "text", label: "Product name", required: true },
  { name: "price", type: "number", label: "Price", required: true, rules: { min: 0 } },
  { name: "active", type: "checkbox", label: "Active", initialValue: true },
]);

export default function ProductExample() {
  const [submitted, setSubmitted] = useState<Product | null>(null);
  return (
    <div className="autoforma-example">
      <ProductForm.Form schema={schema} onSubmit={setSubmitted} />
      {submitted && <pre aria-label="Submitted values">{JSON.stringify(submitted, null, 2)}</pre>}
    </div>
  );
}
