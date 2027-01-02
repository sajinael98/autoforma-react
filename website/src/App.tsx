import { ActionIcon, Badge, Button, Drawer, Group, Modal, TextInput, useMantineColorScheme } from "@mantine/core";
import { lazy, Suspense, useEffect, useState } from "react";

import { Home } from "./components/Home";
import { asset, repository, version } from "./constants";
import { byId, groups, pages, slug } from "./pages";
import aliases from "./legacyRoutes.json";

const Article = lazy(() => import("./components/Article"));

function currentRoute() {
  const legacy = new URLSearchParams(location.search).get("path")?.split("/").pop();
  if (!location.hash && legacy) {
    const id = (aliases as Record<string, string>)[legacy];
    if (id) history.replaceState(null, "", location.pathname + "#/" + id);
  }
  const [id = "", section = ""] = location.hash.replace(/^#\/?/, "").split("/");
  return { id, section };
}

function Brand() {
  return <a className="brand" href="#/" aria-label="AutoForma home"><img src={asset("brand/mark.svg")} width="34" height="34" alt="" /><span>Auto<span>Forma</span></span></a>;
}

function Sidebar({ active, close }: { active: string; close?: () => void }) {
  return <nav className="side-nav" aria-label="Documentation navigation">
    {groups.map(group => <div className="nav-group" key={group.title}><h2>{group.title}</h2>{group.pages.map(page => <a key={page.id} href={`#/${page.id}`} aria-current={active === page.id ? "page" : undefined} className={active === page.id ? "active" : ""} onClick={close}>{page.title}</a>)}</div>)}
  </nav>;
}

function Search({ opened, close }: { opened: boolean; close: () => void }) {
  const [term, setTerm] = useState("");
  const query = term.trim().toLowerCase();
  const results = query ? pages.map(page => ({ page, score: page.title.toLowerCase().includes(query) ? 3 : page.description.toLowerCase().includes(query) ? 2 : page.body.toLowerCase().includes(query) ? 1 : 0 })).filter(result => result.score).sort((a,b)=>b.score-a.score).map(result => result.page) : pages.slice(0, 7);
  return <Modal opened={opened} onClose={close} title="Search documentation" size="lg" centered>
    <TextInput data-autofocus type="search" aria-label="Search documentation" placeholder="Try validation, custom renderer, arrays…" value={term} onChange={event => setTerm(event.currentTarget.value)} />
    <div className="search-results">{results.length ? results.slice(0, 16).map(page => <a href={`#/${page.id}`} key={page.id} onClick={close}><strong>{page.title}</strong><span>{page.description}</span></a>) : <p role="status">No matching pages.</p>}</div>
  </Modal>;
}

export default function App() {
  const [route, setRoute] = useState(currentRoute);
  const [mobileNav, setMobileNav] = useState(false);
  const [search, setSearch] = useState(false);
  const { colorScheme, toggleColorScheme } = useMantineColorScheme();
  const page = byId[route.id];
  const home = !route.id;

  useEffect(() => {
    function onHash() { setRoute(currentRoute()); }
    function onKey(event: KeyboardEvent) { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setSearch(true); } }
    window.addEventListener("hashchange", onHash);
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("hashchange", onHash); window.removeEventListener("keydown", onKey); };
  }, []);

  useEffect(() => {
    document.title = page ? `${page.title} · AutoForma` : "AutoForma — Build forms from your models";
    if (route.section) requestAnimationFrame(() => document.getElementById(route.section)?.scrollIntoView());
    else window.scrollTo(0, 0);
  }, [page, route.section]);

  const group = groups.find(group => group.pages.some(p => p.id === page?.id));
  const pageIndex = pages.findIndex(p => p.id === page?.id);
  const headings = page?.id === "examples" ? ["Run in your own app"] : [...(page?.body.matchAll(/^## (.+)$/gm) ?? [])].map(match => match[1]);
  return <>
    <a className="skip-link" href="#main-content" onClick={event => {event.preventDefault(); document.getElementById("main-content")?.focus();}}>Skip to content</a>
    <header className="header">
      <div className="header-inner">
        <Group gap={10} wrap="nowrap">
          <ActionIcon className="mobile-menu" variant="subtle" color="gray" size="lg" aria-label="Open navigation" onClick={() => setMobileNav(true)}>☰</ActionIcon>
          <Brand />
          <Badge className="header-version" variant="outline" color="gray" size="sm" radius="sm">v{version}</Badge>
        </Group>
        <nav className="top-nav" aria-label="Main navigation">
          <a href="#/getting-started" className={!home && group?.title !== "Examples" && group?.title !== "API reference" ? "selected" : ""}>Docs</a>
          <a href="#/examples" className={group?.title === "Examples" ? "selected" : ""}>Examples</a>
          <a href="#/form-api" className={group?.title === "API reference" ? "selected" : ""}>API</a>
        </nav>
        <Group gap="xs" wrap="nowrap">
          <button className="search-trigger" onClick={() => setSearch(true)} aria-label="Open search"><span>⌕</span><span className="search-label">Search docs</span><kbd>Ctrl K</kbd></button>
          <ActionIcon variant="subtle" color="gray" size="lg" onClick={() => toggleColorScheme()} aria-label="Toggle color scheme">{colorScheme === "dark" ? "☀" : "☾"}</ActionIcon>
          <a className="github-link" href={repository}>GitHub ↗</a>
        </Group>
      </div>
    </header>
    <Drawer opened={mobileNav} onClose={() => setMobileNav(false)} title="AutoForma documentation" size="xs"><Sidebar active={route.id} close={() => setMobileNav(false)} /></Drawer>
    <Search opened={search} close={() => setSearch(false)} />
    {home ? <Home /> : page ? <div className="docs-layout">
      <aside className="desktop-sidebar"><Sidebar active={page.id} /></aside>
      <main className="docs-main" id="main-content" tabIndex={-1}>
        <div className="breadcrumb"><a href="#/">Home</a><span>/</span><span>{group?.title}</span><span>/</span><span>{page.title}</span></div>
        <Suspense fallback={<p role="status">Loading documentation…</p>}><Article key={page.id} page={page} /></Suspense>
        <div className="article-footer">
          <a href={repository + "/tree/master/website"}>Improve this documentation ↗</a>
          <div className="page-navigation">
            {pageIndex > 0 ? <a href={`#/${pages[pageIndex-1].id}`}><small>Previous</small>← {pages[pageIndex-1].title}</a> : <span />}
            {pageIndex < pages.length-1 && <a href={`#/${pages[pageIndex+1].id}`}><small>Next</small>{pages[pageIndex+1].title} →</a>}
          </div>
        </div>
      </main>
      <aside className="toc"><h2>On this page</h2>{headings.map((heading,index)=><a key={index} href={`#/${page.id}/${slug(heading)}`}>{heading}</a>)}<div className="toc-note"><strong>Release {version}</strong><p>v2 is a release candidate. See the migration and performance notes before production adoption.</p><a href="#/changelog">Release notes →</a></div></aside>
    </div> : <main className="not-found" id="main-content" tabIndex={-1}><h1>Page not found</h1><p>This documentation page may have moved.</p><Button component="a" href="#/getting-started">Getting started</Button></main>}
  </>;
}
