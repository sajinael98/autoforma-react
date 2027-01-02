import { Button, Paper } from "@mantine/core";
import { Suspense, useState } from "react";
import type { Example } from "../pages";

export function LiveExample({ example }: { example: Example }) {
  const [reset, setReset] = useState(0);
  const Component = example.component;
  return (
    <Paper className="live-example" radius="lg" withBorder>
      <div className="live-head"><span><span className="live-dot" /> Interactive preview</span><Button size="compact-sm" variant="subtle" color="gray" onClick={() => setReset(n => n + 1)}>Reset preview</Button></div>
      <div className="live-body"><Suspense fallback={<p role="status">Loading example…</p>}><Component key={reset} /></Suspense></div>
    </Paper>
  );
}

