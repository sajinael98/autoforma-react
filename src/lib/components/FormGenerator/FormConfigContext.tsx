import { createContext, useContext, type ReactNode } from "react";
import type { AnyFieldSchema, FormGeneratorProps, FormGeneratorRef, FormValues } from "../../types/form.types.js";
import type { Control, UseFormGetFieldState } from "react-hook-form";

export type FormConfigContextType = Pick<FormGeneratorProps<AnyFieldSchema>,
  "updateFieldSchema" | "uiConfig" | "onSchemaError"> & {
  control: Control<FormValues>;
  getFieldState: UseFormGetFieldState<FormValues>;
};

const FormConfigContext = createContext<FormConfigContextType | null>(null);
export const ReadonlyContext = createContext(false);
export const RuntimeContext = createContext<FormGeneratorRef | null>(null);

export function FormConfigProvider({ value, children }: {
  value: FormConfigContextType;
  children: ReactNode;
}) {
  return <FormConfigContext.Provider value={value}>{children}</FormConfigContext.Provider>;
}

export function useFormConfig() {
  const context = useContext(FormConfigContext);
  if (!context) throw new Error("SchemaRenderer must be rendered inside FormGenerator");
  return context;
}

export function useRuntimeContext(): FormGeneratorRef {
  const context = useContext(RuntimeContext);
  if (!context) throw new Error("useAutoFormContext must be used inside AutoForm or FormGenerator");
  return context;
}
