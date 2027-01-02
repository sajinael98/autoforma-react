import { Badge, Button, Group } from "@mantine/core";
import { CodeBlock, CopyButton } from "./CodeBlock";
import { LiveExample } from "./LiveExample";
import { byId } from "../pages";
import { installCommand, repository, version } from "../constants";

const capabilities = [
  ["01", "Typed from the start", "Describe your business data with TypeScript, then define the runtime schema.", "schema"],
  ["02", "Forms that adapt", "Nested records, repeatable rows, calculated values and async dependent fields.", "dependencies"],
  ["03", "Your design system", "Native rendering or your own Mantine, custom components, layouts and plugins.", "mantine"],
  ["04", "Validation you control", "Declarative rules, async checks, readonly behavior and typed submit outcomes.", "validation"],
];

export function Home() {
  return (
    <main id="main-content" className="home" tabIndex={-1}>
      <section className="hero">
        <div className="hero-copy">
          <Badge variant="light" size="lg" radius="sm" color="indigo">v{version} · Release candidate</Badge>
          <h1>Build forms.<br /><span>Not boilerplate.</span></h1>
          <p>A type-safe, schema-driven React form engine. Declare your model, compose your fields, and use any design system.</p>
          <Group gap="sm" mt="xl">
            <Button component="a" href="#/getting-started" size="lg" radius="md">Get started →</Button>
            <Button component="a" href="#/examples" variant="default" size="lg" radius="md">Explore examples</Button>
          </Group>
          <div className="install"><span className="prompt">$</span><code>{installCommand}</code><CopyButton value={installCommand} label="Copy install command" displayLabel="Copy" /></div>
          <div className="compat"><span>React 18 & 19</span><span>TypeScript</span><span>React Hook Form</span></div>
        </div>
        <div className="hero-visual">
          <div className="hero-code"><CodeBlock source={byId.product.example!.source} filename="ProductForm.tsx" /></div>
          <div className="hero-preview"><div className="preview-title"><span>PRODUCT FORM</span><span className="preview-ready"><span className="live-dot" /> Live</span></div><LiveExample example={byId.product.example!} /></div>
        </div>
      </section>
      <section className="feature-section">
        <div className="section-title"><h2>One engine. Your application.</h2><p>Everything you need for business forms, without giving up control of the UI.</p></div>
        <div className="feature-grid">
          {capabilities.map(([symbol, title, desc, id]) => <a className="feature" key={id} href={`#/${id}`}><span className="feature-icon">{({ "01": "{ }", "02": "⇄", "03": "◈", "04": "✓" })[symbol]}</span><h3>{title}</h3><p>{desc}</p><span className="card-link">Learn more →</span></a>)}
        </div>
      </section>
      <section className="bottom-cta"><div><h2>Start with a real form.</h2><p>Ten runnable examples, complete code, and a detailed API reference.</p></div><Button component="a" href="#/examples" size="md">Browse examples →</Button></section>
      <footer><strong>AutoForma</strong><span>Built by Saji Nael · <a href={repository}>GitHub</a> · <a href="https://www.npmjs.com/package/autoforma-react">npm</a></span></footer>
    </main>
  );
}
