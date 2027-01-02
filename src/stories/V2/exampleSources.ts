import product from "./examples/ProductForm.tsx?raw";
import builtInFields from "./examples/BuiltInFields.tsx?raw";
import nestedCollections from "./examples/NestedCollections.tsx?raw";
import asyncValidation from "./examples/AsyncValidation.tsx?raw";
import externalActions from "./examples/ExternalActions.tsx?raw";
import dependentFields from "./examples/DependentFields.tsx?raw";
import customPlugin from "./examples/CustomPlugin.tsx?raw";
import directForm from "./examples/DirectForm.tsx?raw";
import uiOverrides from "./examples/UiOverrides.tsx?raw";

// The examples execute against the local engine; copied code imports the published package.
const publicSource = (source: string) => source.replaceAll('"../../../lib"', '"autoforma-react"');

export const sources = {
  product: publicSource(product),
  builtInFields: publicSource(builtInFields),
  nestedCollections: publicSource(nestedCollections),
  asyncValidation: publicSource(asyncValidation),
  externalActions: publicSource(externalActions),
  dependentFields: publicSource(dependentFields),
  customPlugin: publicSource(customPlugin),
  directForm: publicSource(directForm),
  uiOverrides: publicSource(uiOverrides),
};
