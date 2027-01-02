import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";
import { sources } from "./exampleSources";
import ContactExample from "./examples/BuiltInFields";
import OrderExample from "./examples/NestedCollections";
import ValidationExample from "./examples/AsyncValidation";
import RecordExample from "./examples/ExternalActions";
import AddressExample from "./examples/DependentFields";
import PluginExample from "./examples/CustomPlugin";
import ProductExample from "./examples/ProductForm";
import UiExample from "./examples/UiOverrides";
import DirectFormExample from "./examples/DirectForm";

const meta = { title: "Examples/AutoForma 2", parameters: { controls: { disable: true } } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const BasicProduct: Story = {
  parameters: { docs: { source: { code: sources.product, language: "tsx", type: "code" } } },
  render: () => <ProductExample />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText("Product name"), "Coffee");
    await userEvent.type(canvas.getByLabelText("Price"), "15");
    await userEvent.click(canvas.getByRole("button", { name: "Submit" }));
    await expect(await canvas.findByLabelText("Submitted values")).toHaveTextContent('"price": 15');
  },
};

export const BuiltInFields: Story = {
  parameters: { docs: { source: { code: sources.builtInFields, language: "tsx", type: "code" } } },
  render: () => <ContactExample />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Submit" }));
    await userEvent.type(canvas.getByLabelText("Full name"), "Taylor");
    await userEvent.type(canvas.getByLabelText("Email"), "taylor@example.com");
    await userEvent.click(canvas.getByRole("button", { name: "Submit" }));
    await expect(await canvas.findByText("Contact saved")).toBeVisible();
  },
};

export const NestedCollections: Story = {
  parameters: { docs: { source: { code: sources.nestedCollections, language: "tsx", type: "code" } } },
  render: () => <OrderExample />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.clear(canvas.getByLabelText("Quantity"));
    await userEvent.type(canvas.getByLabelText("Quantity"), "3");
    await waitFor(() => expect(canvas.getByLabelText("Total")).toHaveValue(36));
    await userEvent.click(canvas.getByRole("button", { name: /^Add$/ }));
    await expect(canvas.getAllByLabelText("Quantity")).toHaveLength(2);
    await userEvent.click(canvas.getAllByRole("button", { name: /^Remove$/ })[1]);
    await expect(canvas.getAllByLabelText("Quantity")).toHaveLength(1);
  },
};

export const AsyncValidation: Story = {
  parameters: { docs: { source: { code: sources.asyncValidation, language: "tsx", type: "code" } } },
  render: () => <ValidationExample />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText("Username"), "taken");
    await userEvent.click(canvas.getByLabelText("Accept terms"));
    await userEvent.click(canvas.getByRole("button", { name: "Submit" }));
    await expect(await canvas.findByText("Username is unavailable")).toBeVisible();
    await userEvent.clear(canvas.getByLabelText("Username"));
    await userEvent.type(canvas.getByLabelText("Username"), "available");
    await userEvent.click(canvas.getByRole("button", { name: "Submit" }));
    await expect(await canvas.findByText("Account saved")).toBeVisible();
  },
};

export const ExternalActionsAndReadonly: Story = {
  parameters: { docs: { source: { code: sources.externalActions, language: "tsx", type: "code" } } },
  render: () => <RecordExample />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText("Record name"), " edited");
    await expect(await canvas.findByText("Unsaved changes")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Load another record" }));
    await waitFor(() => expect(canvas.getByLabelText("Record name")).toHaveValue("Second record"));
    await userEvent.click(canvas.getByRole("button", { name: "Make readonly" }));
    await expect(canvas.getByLabelText("Enabled")).toBeDisabled();
    await userEvent.click(canvas.getByRole("button", { name: "Save externally" }));
    await expect(await canvas.findByText("Result: submitted")).toBeVisible();
  },
};

export const DependentFields: Story = {
  parameters: { docs: { source: { code: sources.dependentFields, language: "tsx", type: "code" } } },
  render: () => <AddressExample />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.selectOptions(canvas.getByLabelText("Country"), "JO");
    const city = await canvas.findByLabelText("City in Jordan");
    await userEvent.selectOptions(city, "AMM");
    await expect(city).toHaveValue("AMM");
    await expect(canvas.queryByRole("option", { name: "Chicago" })).not.toBeInTheDocument();
  },
};

export const CustomPlugin: Story = {
  parameters: { docs: { source: { code: sources.customPlugin, language: "tsx", type: "code" } } },
  render: () => <PluginExample />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText("Transfer title"), "Restock");
    await userEvent.selectOptions(canvas.getByLabelText("Warehouse"), "central");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(await canvas.findByText("Saved: central")).toBeVisible();
  },
};

export const UiOverrides: Story = {
  parameters: { docs: { source: { code: sources.uiOverrides, language: "tsx", type: "code" } } },
  render: () => <UiExample />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save customer" }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent("Name is required");
    await userEvent.type(canvas.getByLabelText("Customer name"), "Acme");
    await userEvent.click(canvas.getByRole("button", { name: "Save customer" }));
    await expect(await canvas.findByLabelText("Submitted values")).toHaveTextContent("Acme");
  },
};

export const DirectFormAndContext: Story = {
  parameters: { docs: { source: { code: sources.directForm, language: "tsx", type: "code" } } },
  render: () => <DirectFormExample />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText("Name"), "Taylor");
    await expect(canvas.getByRole("status")).toHaveTextContent("Hello, Taylor!");
    await userEvent.click(canvas.getByRole("button", { name: "Clear" }));
    await expect(canvas.getByLabelText("Name")).toHaveValue("");
    await userEvent.type(canvas.getByLabelText("Name"), "Saji");
    await userEvent.click(canvas.getByRole("button", { name: "Submit" }));
    await expect(await canvas.findByLabelText("Submitted values")).toHaveTextContent("Saji");
  },
};
