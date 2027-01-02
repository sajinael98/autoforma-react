import { Button } from "@mantine/core";
import { useState } from "react";
import hljs from "highlight.js/lib/core";
import typescript from "highlight.js/lib/languages/typescript";
import javascript from "highlight.js/lib/languages/javascript";
import bash from "highlight.js/lib/languages/bash";
import json from "highlight.js/lib/languages/json";

hljs.registerLanguage("typescript", typescript);
hljs.registerLanguage("javascript", javascript);
hljs.registerLanguage("bash", bash);
hljs.registerLanguage("json", json);

export function CopyButton({ value, label = "Copy", displayLabel }: { value: string; label?: string; displayLabel?: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }
  return (
    <Button size="compact-sm" variant="subtle" color="gray" onClick={copy} aria-label={label}>
      {status === "copied" ? "✓ Copied" : status === "failed" ? "Select code to copy" : (displayLabel ?? label)}
    </Button>
  );
}

export function CodeBlock({ source, language = "tsx", filename }: { source: string; language?: string; filename?: string }) {
  const lang = ({ tsx: "typescript", ts: "typescript", jsx: "javascript", js: "javascript", sh: "bash" } as Record<string, string>)[language] || language;
  const html = hljs.getLanguage(lang) ? hljs.highlight(source, { language: lang, ignoreIllegals: true }).value : null;
  return (
    <div className="code-block">
      <div className="code-head">
        <span>{filename ?? language.toUpperCase()}</span>
        <CopyButton value={source} label="Copy code" />
      </div>
      <pre tabIndex={0}><code className="hljs">
        {html ? <span dangerouslySetInnerHTML={{ __html: html }} /> : source}
      </code></pre>
    </div>
  );
}
