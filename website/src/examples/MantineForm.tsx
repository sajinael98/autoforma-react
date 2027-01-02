import { useState } from "react";
import { MantineProvider, TextInput, Paper, Text } from "@mantine/core";
import "@mantine/core/styles.css";
import { Controller } from "react-hook-form";
import { createAutoForma, definePlugin } from "autoforma-react";

interface Customer { name: string }

const mantine = definePlugin({
  name: "mantine",
  uiConfig: {
    renderersByType: {
      text: ({ fieldSchema, control }) => (
        <Controller
          name={fieldSchema.name}
          control={control}
          render={({ field, fieldState }) => (
            <TextInput
              {...field}
              value={field.value ?? ""}
              label={fieldSchema.label}
              placeholder={fieldSchema.placeholder}
              readOnly={fieldSchema.readonly}
              error={fieldState.error?.message}
            />
          )}
        />
      ),
    },
  },
});

const customer = createAutoForma<Customer>({ plugins: [mantine] });
const schema = customer.defineSchema([
  { name: "name", label: "Customer name", type: "text", required: "Enter a customer name" },
]);

export default function MantineExample() {
  const [saved, setSaved] = useState<Customer | null>(null);
  return (
    <MantineProvider>
      <Paper p="md" withBorder radius="md" className="autoforma-example">
        <customer.Form schema={schema} onSubmit={setSaved} />
        {saved && <Text role="status">Saved: {saved.name}</Text>}
      </Paper>
    </MantineProvider>
  );
}
