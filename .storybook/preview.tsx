import type { Preview } from "@storybook/react-vite";
import "./preview.css";

const preview: Preview = {
  parameters: {
    options: { storySort: { order: ["Guide", ["Introduction", "Getting started", "Schema and values", "Validation and lifecycle", "Dependencies and field changes", "Plugins and custom renderers"], "API", "Performance", "Examples", ["Overview","Basic product form","Built-in fields","Nested objects and arrays","Validation and async rules","Edit forms and external save","Dependent fields and dynamic schema","Custom fields and layouts","Direct AutoForm and form context","Custom renderers and UI configuration","AutoForma 2"]] } },
    layout: "padded",
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } },
    a11y: { test: "todo" },
  },
};
export default preview;
