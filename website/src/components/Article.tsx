import { Children, isValidElement, useEffect, type ReactNode } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { LiveExample } from "./LiveExample";
import { CodeBlock } from "./CodeBlock";
import { byId, examples, slug, type DocPage } from "../pages";
import { repository } from "../constants";

function nodeText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (isValidElement<{ children?: ReactNode }>(node)) return nodeText(node.props.children);
  return Children.toArray(node).map(child => typeof child === "object" && !isValidElement(child) ? "" : nodeText(child)).join("");
}

function RenderMarkdown({ body, page }: { body: string; page: DocPage }) {
  return (
    <Markdown remarkPlugins={[remarkGfm]} components={{
      h1: ({ children }) => <h1>{children}</h1>,
      h2: ({ children }) => <h2 id={slug(nodeText(children))}>{children}<a className="heading-link" href={`#/${page.id}/${slug(nodeText(children))}`} aria-label={`Link to ${nodeText(children)}`}>#</a></h2>,
      h3: ({ children }) => <h3 id={slug(nodeText(children))}>{children}</h3>,
      a: ({ href, children }) => {
        const rootPath = page.id === "usage" ? "docs/" : "";
        const target = !href ? undefined : href.startsWith("#/") || /^https?:\/\//.test(href) ? href
          : href.startsWith("#") ? `#/${page.id}/${href.slice(1)}`
          : new URL(rootPath + href, repository + "/blob/master/").href;
        return <a href={target}>{children}</a>;
      },
      table: ({ children }) => <div className="table-scroll"><table>{children}</table></div>,
      pre: ({ children }) => {
        const child = Children.toArray(children)[0];
        if (isValidElement<{ children?: ReactNode; className?: string }>(child)) {
          return <CodeBlock source={nodeText(child.props.children).trimEnd()} language={child.props.className?.replace("language-", "") ?? "text"} />;
        }
        return <pre>{children}</pre>;
      },
    }}>{body}</Markdown>
  );
}

export function ExampleCards() {
  return <div className="example-grid">{examples.map((page, index) => <a key={page.id} href={`#/${page.id}`} className="example-card">
    <span className="example-icon">{["Aa", "⊞", "[]", "✓", "↻", "⇄", "+", "{}", "◈", "M"][index]}</span>
    <h3>{page.title}</h3><p>{page.description}</p><span className="card-link">Open example →</span>
  </a>)}</div>;
}

export default function Article({ page }: { page: DocPage }) {
  useEffect(() => {
    const section = location.hash.replace(/^#\/?/, "").split("/")[1];
    if (section) document.getElementById(section)?.scrollIntoView();
  }, [page.id]);
  const parts = page.body.split(/(<!-- live-example -->|<!-- example-source -->)/);
  return <article className="article" data-page={page.id}>
    {page.id === "examples" ? <><h1>Examples</h1><p>Run the forms, inspect their results, and copy the complete TypeScript source.</p><ExampleCards /><h2>Run in your own app</h2><CodeBlock source="npm install autoforma-react@next react-hook-form" language="bash" /><p>Copy an example into a React + TypeScript application with the required peers installed.</p></> :
      parts.map((part, index) => {
        if (part === "<!-- live-example -->") return page.example && <LiveExample key={index} example={page.example} />;
        if (part === "<!-- example-source -->") return page.example && <CodeBlock key={index} source={page.example.source} filename="App.tsx" />;
        return <RenderMarkdown key={index} body={part} page={page} />;
      })}
    {page.id === "getting-started" && <p><a href={`#/${byId.mantine.id}`}>Use Mantine with AutoForma →</a></p>}
  </article>;
}
