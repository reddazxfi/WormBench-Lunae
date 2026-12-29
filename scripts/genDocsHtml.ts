import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BUILTIN_CLASSES,
  BUILTIN_ENUMERATIONS,
  BUILTIN_FUNCTIONS,
  BUILTIN_VARIABLES,
} from '../src/data/wormbenchDefinitions';
import { TABLE_DOCS, type TableDoc, type TableField } from '../src/data/tableDocs';
import { TOML_SECTIONS, type TomlField, type TomlSection } from '../src/data/tomlDocs';
import { docSnippetFor } from '../src/data/docSnippets';
import {
  DIAGNOSTICS_FUNCTIONS,
  groupFunctionsBySection,
  resolveRunContextInfo,
  RUN_CONTEXT_META,
} from '../src/data/apiContexts';
import { crossReferencesForFunction } from '../src/services/apiCrossRefs';
import type { ClassDef, EnumDef, FunctionDef, MemberDef, ParameterDef, RunContext } from '../src/types/wormbench';

const RECEIVER_BY_CLASS: Record<string, string> = {
  WormEntity: 'worm',
  LuaActor: 'a',
  WorldHandle: 'object',
  MissileEntity: 'm',
  InventoryStore: 'inv',
  LightHandle: 'light',
  MagneticField: 'field',
  WindowHandle: 'window',
  HudTrayEntry: 'tray',
  HudUtilityEntry: 'utility_entry',
  TrailHandle: 'trail',
  BrushHandle: 'brush',
  RippleHandle: 'ripple',
  AmbientHandle: 'ambient',
};

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function slug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function renderContextBadges(contexts: RunContext[], note?: string): string {
  const pills = contexts
    .map((c) => {
      const meta = RUN_CONTEXT_META[c];
      return `<span class="ctx-badge ctx-${esc(c)}" title="${esc(meta.summary)}">${esc(meta.shortLabel)}</span>`;
    })
    .join('');
  const noteHtml = note ? `<span class="ctx-note">${esc(note)}</span>` : '';
  return `<div class="ctx-row">${pills}${noteHtml}</div>`;
}

function renderParamsTable(params?: ParameterDef[], returnType?: string): string {
  if ((!params || params.length === 0) && !returnType) return '';
  const rows = (params ?? [])
    .map((p) => {
      const opt = p.optional ? `<span class="tag-opt">optional</span>` : '';
      const def = p.defaultValue !== undefined ? ` <span class="tag-def">= ${esc(p.defaultValue)}</span>` : '';
      return `<tr>
        <td><code>${esc(p.name)}</code> ${opt}${def}</td>
        <td><code class="type-pill">${esc(p.type)}</code></td>
        <td>${esc(p.description ?? '')}</td>
      </tr>`;
    })
    .join('');
  const tableHtml = rows
    ? `<table class="param-table">
        <thead><tr><th>Parameter</th><th>Type</th><th>Description</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>`
    : '';
  const retHtml = returnType
    ? `<div class="return-row"><span class="meta-label">Returns:</span> <code class="type-pill">${esc(returnType)}</code></div>`
    : '';
  return tableHtml + retHtml;
}

function renderCodeBlock(code: string, source?: string): string {
  if (!code.trim()) return '';
  const srcHtml = source ? `<span class="code-src">${esc(source)}</span>` : '';
  return `<div class="code-box">
    <div class="code-bar">
      <span>Lua</span>
      <div class="code-actions">${srcHtml}<button type="button" class="copy-btn" data-copy>Copy</button></div>
    </div>
    <pre><code>${esc(code)}</code></pre>
  </div>`;
}

function formatFuncSig(fn: FunctionDef): string {
  const params = fn.parameters.map((p) => (p.optional ? `${p.name}?` : p.name)).join(', ');
  return `${fn.name}(${params})`;
}

function renderSeeAlso(fn: FunctionDef): string {
  const refs = crossReferencesForFunction(fn);
  if (refs.length === 0) return '';
  const links = refs
    .map((ref) => {
      const key = ref.kind === 'table'
        ? (ref.item as TableDoc).id
        : (ref.item as { name: string }).name;
      const href = ref.kind === 'table' ? `#table-${slug(key)}` : ref.kind === 'class' ? `#class-${slug(key)}` : `#enum-${slug(key)}`;
      return `<a class="see-link" href="${esc(href)}"><span>${esc(ref.label)}</span>${esc(ref.title)}</a>`;
    })
    .join('');
  return `<div class="see-row"><span class="meta-label">See also:</span>${links}</div>`;
}

function renderFunctionCard(fn: FunctionDef, sectionId: string): string {
  const ctxInfo = resolveRunContextInfo(fn.name, fn.runContext, fn.runContextNote);
  const snippet = docSnippetFor(fn.name);
  const code = snippet?.code ?? fn.example ?? '';
  const id = `fn-${slug(fn.name)}`;
  const searchText = `${fn.name} ${fn.description} ${fn.parameters.map((p) => p.name).join(' ')}`.toLowerCase();

  return `<article class="api-card" id="${esc(id)}" data-section="${esc(sectionId)}" data-contexts="${esc(ctxInfo.contexts.join(','))}" data-search="${esc(searchText)}">
    <div class="card-head">
      <code class="sig">${esc(formatFuncSig(fn))}</code>
      <a class="anchor-link" href="#${esc(id)}" title="Direct link">#</a>
    </div>
    ${renderContextBadges(ctxInfo.contexts, ctxInfo.note)}
    ${DIAGNOSTICS_FUNCTIONS.has(fn.name) ? '<div class="diag-note">Diagnostics builds only. Not available in release builds.</div>' : ''}
    <p class="desc">${esc(fn.description)}</p>
    ${renderSeeAlso(fn)}
    ${renderParamsTable(fn.parameters, fn.returnType)}
    ${renderCodeBlock(code, snippet?.source)}
  </article>`;
}

function formatMemberSig(className: string, m: MemberDef): string {
  const recv = RECEIVER_BY_CLASS[className] ?? className;
  if (m.kind === 'method') {
    const params = (m.parameters ?? []).map((p) => (p.optional ? `${p.name}?` : p.name)).join(', ');
    return `${recv}:${m.name}(${params})`;
  }
  return `${recv}.${m.name}`;
}

function renderClassSection(cls: ClassDef): string {
  const clsId = `class-${slug(cls.name)}`;
  const clsCtx = resolveRunContextInfo(cls.name, cls.runContext, cls.runContextNote);
  const clsSnippet = docSnippetFor(cls.name);

  const membersHtml = cls.members
    .map((m) => {
      const mId = `member-${slug(cls.name)}-${slug(m.name)}`;
      const mCtx = resolveRunContextInfo(`${cls.name}.${m.name}`, m.runContext ?? cls.runContext, m.runContextNote);
      const snippet = docSnippetFor(`${cls.name}:${m.name}`);
      const code = snippet?.code ?? m.example ?? '';
      const searchText = `${cls.name} ${m.name} ${m.description}`.toLowerCase();
      return `<article class="api-card member-card" id="${esc(mId)}" data-contexts="${esc(mCtx.contexts.join(','))}" data-search="${esc(searchText)}">
        <div class="card-head">
          <div class="member-title">
            <span class="kind-pill kind-${esc(m.kind)}">${esc(m.kind)}</span>
            <code class="sig">${esc(formatMemberSig(cls.name, m))}</code>
          </div>
          <a class="anchor-link" href="#${esc(mId)}" title="Direct link">#</a>
        </div>
        ${renderContextBadges(mCtx.contexts, mCtx.note)}
        <p class="desc">${esc(m.description)}</p>
        ${renderParamsTable(m.parameters, m.returnType)}
        ${renderCodeBlock(code, snippet?.source)}
      </article>`;
    })
    .join('\n');

  return `<section class="doc-section class-section" id="${esc(clsId)}">
    <div class="section-header">
      <h2><code>${esc(cls.name)}</code> <span class="count-pill">${cls.members.length} members</span></h2>
      ${renderContextBadges(clsCtx.contexts, clsCtx.note)}
      <p class="section-desc">${esc(cls.description)}</p>
      ${cls.syntaxExample ? renderCodeBlock(clsSnippet?.code ?? cls.syntaxExample, clsSnippet?.source) : ''}
    </div>
    <div class="cards-grid">${membersHtml}</div>
  </section>`;
}

function renderTableFieldsRows(fields: TableField[], prefix = ''): string {
  return fields
    .map((f) => {
      const full = prefix ? `${prefix}.${f.name}` : f.name;
      const badges = [
        f.required ? `<span class="tag-req">required</span>` : '',
        f.gone ? `<span class="tag-gone">removed: ${esc(f.gone)}</span>` : '',
        f.action ? `<span class="tag-opt">action=${esc(f.action)}</span>` : '',
        f.munition ? `<span class="tag-opt">munition=${esc(f.munition)}</span>` : '',
      ]
        .filter(Boolean)
        .join(' ');
      const vals = f.values?.length
        ? `<div class="field-vals">Values: ${f.values.map(([k]) => `<code>${esc(k)}</code>`).join(', ')}</div>`
        : '';
      const row = `<tr>
        <td><code>${esc(full)}</code> ${badges}</td>
        <td><code class="type-pill">${esc(f.type ?? f.kind)}</code></td>
        <td>${esc(f.description ?? '')}${vals}</td>
      </tr>`;
      const children = f.children?.length ? renderTableFieldsRows(f.children, full) : '';
      return row + children;
    })
    .join('');
}

function renderTableDocCard(doc: TableDoc): string {
  const id = `table-${slug(doc.id)}`;
  const snippet = docSnippetFor(`table:${doc.id}`);
  const searchText = `${doc.id} ${doc.title} ${doc.summary} ${doc.usedBy.join(' ')}`.toLowerCase();
  return `<article class="api-card" id="${esc(id)}" data-contexts="any" data-search="${esc(searchText)}">
    <div class="card-head">
      <div>
        <code class="sig">${esc(doc.title)}</code>
        <span class="meta-muted">(${esc(doc.id)})</span>
      </div>
      <a class="anchor-link" href="#${esc(id)}" title="Direct link">#</a>
    </div>
    <p class="desc">${esc(doc.summary)}</p>
    <div class="meta-line"><span class="meta-label">Used by:</span> ${doc.usedBy.map((u) => `<code>${esc(u)}</code>`).join(', ')}</div>
    <div class="meta-line"><span class="meta-label">Source:</span> <code>${esc(doc.source)}</code></div>
    <table class="param-table">
      <thead><tr><th>Key</th><th>Type</th><th>Description</th></tr></thead>
      <tbody>${renderTableFieldsRows(doc.fields)}</tbody>
    </table>
    ${snippet ? renderCodeBlock(snippet.code, snippet.source) : ''}
  </article>`;
}

/**
 * One `mod.toml` key. Shaped like a table card, so the page needs no new CSS:
 * the anchor is `toml-<section>-<key>`, matching the field's place in the
 * manifest, and `ctx-any` becomes the Required marker here.
 */
function renderTomlCard(section: TomlSection, field: TomlField): string {
  const id = `toml-${slug(section.id)}-${slug(field.name)}`;
  const title = field.title ?? field.name;
  const searchText =
    `${field.name} ${title} ${section.title} ${section.heading} ${field.type ?? ''} ${field.description}`.toLowerCase();
  const badges = [
    field.required ? '<span class="ctx-badge ctx-any">Required</span>' : '',
    field.fallback ? `<span class="tag-opt">defaults to ${esc(field.fallback)}</span>` : '',
  ]
    .filter(Boolean)
    .join(' ');
  const values = field.values?.length
    ? `<div class="meta-line"><span class="meta-label">Values:</span> ${field.values
        .map(([k, meaning]) => `<code>${esc(k)}</code> &mdash; ${esc(meaning)}`)
        .join('; ')}</div>`
    : '';
  const example = field.example
    ? renderCodeBlock(field.example, `mod.toml: ${section.heading}`)
    : '';
  const children = field.children?.length
    ? `<table class="param-table">
      <thead><tr><th>Key</th><th>Type</th><th>Description</th></tr></thead>
      <tbody>${renderTableFieldsRows(
        field.children.map((c) => ({
          name: c.name,
          kind: (c.kind === 'array' || c.kind === 'inline' ? 'table' : c.kind) as TableField['kind'],
          type: c.type,
          required: c.required,
          description: c.description,
        })),
      )}</tbody>
    </table>`
    : '';
  return `<article class="api-card" id="${esc(id)}" data-section="toml" data-contexts="any" data-search="${esc(searchText)}">
    <div class="card-head">
      <div>
        <code class="sig">${esc(field.name)}</code>
        <span class="meta-muted">${esc(title)} &middot; ${esc(section.heading)}</span>
        ${badges}
      </div>
      <a class="anchor-link" href="#${esc(id)}" title="Direct link">#</a>
    </div>
    <p class="desc">${esc(field.description)}</p>
    ${field.type ? `<div class="meta-line"><span class="meta-label">Type:</span> <code>${esc(field.type)}</code></div>` : ''}
    <div class="meta-line"><span class="meta-label">Source:</span> <code>${esc(field.source)}</code></div>
    ${values}
    ${children}
    ${example}
  </article>`;
}

function renderEnumCard(en: EnumDef): string {
  const id = `enum-${slug(en.name)}`;  const rows = en.values
    .map(
      (v) => `<tr>
        <td><code>${esc(v.name)}</code></td>
        <td><code>${esc(v.value)}</code></td>
        <td>${esc(v.description ?? '')}</td>
      </tr>`
    )
    .join('');
  const searchText = `${en.name} ${en.description} ${en.values.map((v) => v.name).join(' ')}`.toLowerCase();
  return `<article class="api-card" id="${esc(id)}" data-contexts="any" data-search="${esc(searchText)}">
    <div class="card-head">
      <code class="sig">${esc(en.name)}</code>
      <span class="count-pill">${en.values.length} values</span>
    </div>
    <p class="desc">${esc(en.description)}</p>
    <table class="param-table">
      <thead><tr><th>Name</th><th>Value</th><th>Description</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </article>`;
}

export function buildDocsHtml(): string {
  const groupedFuncs = groupFunctionsBySection(BUILTIN_FUNCTIONS);
  const namespacesCount = BUILTIN_VARIABLES.filter((v) => v.name.startsWith('wa.') && !v.name.startsWith('wa.msg.')).length;

  const sidebarFuncGroups = groupedFuncs
    .map(({ section, functions }) => {
      const links = functions
        .map((fn) => `<a class="nav-leaf" href="#fn-${esc(slug(fn.name))}" data-nav-item="${esc(fn.name.toLowerCase())}">${esc(fn.name)}()</a>`)
        .join('');
      return `<details class="nav-group" data-nav-group>
        <summary><span>${esc(section.title)}</span><span class="nav-count">${functions.length}</span></summary>
        <div class="nav-leaves">${links}</div>
      </details>`;
    })
    .join('\n');

  const sidebarClasses = `<details class="nav-group" data-nav-group>
    <summary><span>Classes &amp; Handles</span><span class="nav-count">${BUILTIN_CLASSES.length}</span></summary>
    <div class="nav-leaves">
      ${BUILTIN_CLASSES.map((c) => `<a class="nav-leaf" href="#class-${esc(slug(c.name))}" data-nav-item="${esc(c.name.toLowerCase())}">${esc(c.name)} (${c.members.length})</a>`).join('')}
    </div>
  </details>`;

  const sidebarTables = `<details class="nav-group" data-nav-group>
    <summary><span>Spec Tables</span><span class="nav-count">${TABLE_DOCS.length}</span></summary>
    <div class="nav-leaves">
      ${TABLE_DOCS.map((t) => `<a class="nav-leaf" href="#table-${esc(slug(t.id))}" data-nav-item="${esc(t.id.toLowerCase())}">${esc(t.id)}</a>`).join('')}
    </div>
  </details>`;

  const sidebarEnums = `<details class="nav-group" data-nav-group>
    <summary><span>Enumerations</span><span class="nav-count">${BUILTIN_ENUMERATIONS.length}</span></summary>
    <div class="nav-leaves">
      ${BUILTIN_ENUMERATIONS.map((e) => `<a class="nav-leaf" href="#enum-${esc(slug(e.name))}" data-nav-item="${esc(e.name.toLowerCase())}">${esc(e.name)}</a>`).join('')}
    </div>
  </details>`;

  // mod.toml keys. Anchors are `toml-<section>` and `toml-<section>-<key>`,
  // the same shape the older published docs used, so existing deep links keep
  // working. Profiles are the ModLoader UI kit's business and are not here.
  const tomlCount = TOML_SECTIONS.reduce((n, s) => n + s.fields.length, 0);
  const sidebarToml = `<details class="nav-group" data-nav-group>
    <summary><span>mod.toml</span><span class="nav-count">${tomlCount}</span></summary>
    <div class="nav-leaves">
      ${TOML_SECTIONS.map(
        (s) =>
          `<a class="nav-leaf" href="#toml-${esc(slug(s.id))}" data-nav-item="${esc(`mod.toml ${s.title}`.toLowerCase())}">${esc(s.title)} (${s.fields.length})</a>`,
      ).join('')}
    </div>
  </details>`;

  const tomlSectionsHtml = TOML_SECTIONS.map(
    (s) => `<section class="doc-section toml-section" id="toml-${esc(slug(s.id))}">
      <div class="section-header">
        <h2>${esc(s.title)} <span class="count-pill">${s.fields.length}</span></h2>
        <p class="section-desc">${esc(s.lead)}</p>
        <p class="section-desc"><code>${esc(s.heading)}</code></p>
      </div>
      ${s.fields.map((f) => renderTomlCard(s, f)).join('\n')}
    </section>`,
  ).join('\n');

  const contextCardsHtml = (Object.keys(RUN_CONTEXT_META) as RunContext[])
    .map((key) => {
      const m = RUN_CONTEXT_META[key];
      return `<div class="ctx-guide-card">
        <div class="ctx-guide-head">
          <span class="ctx-badge ctx-${esc(key)}">${esc(m.shortLabel)}</span>
          <strong>${esc(m.label)}</strong>
        </div>
        <p>${esc(m.summary)}</p>
        <div class="ctx-guide-meta"><strong>Runs in:</strong> ${esc(m.where)}</div>
        <div class="ctx-guide-meta"><strong>Watch out:</strong> ${esc(m.avoid)}</div>
      </div>`;
    })
    .join('\n');

  const funcSectionsHtml = groupedFuncs
    .map(({ section, functions }) => {
      const cards = functions.map((fn) => renderFunctionCard(fn, section.id)).join('\n');
      return `<section class="doc-section" id="sec-${esc(section.id)}">
        <div class="section-header">
          <h2>${esc(section.title)} <span class="count-pill">${functions.length}</span></h2>
          <p class="section-desc">${esc(section.description)}</p>
        </div>
        <div class="cards-grid">${cards}</div>
      </section>`;
    })
    .join('\n');

  const classesHtml = BUILTIN_CLASSES.map(renderClassSection).join('\n');
  const tablesHtml = TABLE_DOCS.map(renderTableDocCard).join('\n');
  const enumsHtml = BUILTIN_ENUMERATIONS.map(renderEnumCard).join('\n');

  const contextFilterButtons = (['all', 'setup', 'simulation', 'draw', 'hud', 'local', 'any'] as const)
    .map((key) => {
      const label = key === 'all' ? 'All Contexts' : RUN_CONTEXT_META[key].shortLabel;
      return `<button type="button" class="filter-pill${key === 'all' ? ' active' : ''}" data-filter="${esc(key)}">${esc(label)}</button>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>WormBench Lua API Documentation (API 5)</title>
  <style>
    :root {
      --bg: #0f1217;
      --bg-elev: #161b22;
      --bg-card: #191f28;
      --bg-code: #11151c;
      --border: #28313e;
      --text: #dce5f0;
      --muted: #8a9bb0;
      --accent: #f59e0b;
      --link: #38bdf8;
    }
    html.light {
      --bg: #f8fafc;
      --bg-elev: #ffffff;
      --bg-card: #ffffff;
      --bg-code: #f1f5f9;
      --border: #cbd5e1;
      --text: #0f172a;
      --muted: #475569;
      --accent: #d97706;
      --link: #0284c7;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.55;
    }
    code, pre {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    }
    a { color: var(--link); text-decoration: none; }
    a:hover { text-decoration: underline; }

    .topbar {
      position: sticky;
      top: 0;
      z-index: 40;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 20px;
      background: var(--bg-elev);
      border-bottom: 1px solid var(--border);
    }
    .brand { display: flex; align-items: center; gap: 10px; font-weight: 700; font-size: 15px; }
    .api-pill {
      font-size: 11px;
      padding: 2px 7px;
      border-radius: 999px;
      background: rgba(245, 158, 11, 0.16);
      color: var(--accent);
      border: 1px solid rgba(245, 158, 11, 0.35);
      font-family: ui-monospace, monospace;
    }
    .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; flex: 1; justify-content: flex-end; }
    .search-input {
      min-width: 220px;
      max-width: 340px;
      width: 100%;
      padding: 6px 10px;
      border-radius: 6px;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text);
      font-size: 13px;
    }
    .filter-pills { display: flex; flex-wrap: wrap; gap: 4px; }
    .filter-pill, .btn-ghost {
      padding: 5px 10px;
      border-radius: 6px;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--muted);
      font-size: 12px;
      cursor: pointer;
    }
    .filter-pill.active {
      background: rgba(245, 158, 11, 0.18);
      color: var(--accent);
      border-color: rgba(245, 158, 11, 0.45);
      font-weight: 600;
    }

    .layout {
      display: grid;
      grid-template-columns: 280px minmax(0, 1fr);
      max-width: 1520px;
      margin: 0 auto;
    }
    .sidebar {
      position: sticky;
      top: 56px;
      height: calc(100vh - 56px);
      overflow-y: auto;
      padding: 14px 12px 28px;
      border-right: 1px solid var(--border);
      background: var(--bg-elev);
    }
    .nav-heading {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--muted);
      margin: 14px 6px 6px;
      font-weight: 700;
    }
    .nav-link-top {
      display: block;
      padding: 5px 8px;
      border-radius: 5px;
      color: var(--text);
      font-size: 13px;
      font-weight: 500;
    }
    .nav-link-top:hover { background: rgba(148, 163, 184, 0.12); text-decoration: none; }
    .nav-group { margin-bottom: 4px; }
    .nav-group summary {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 5px 8px;
      border-radius: 5px;
      cursor: pointer;
      font-size: 12.5px;
      font-weight: 600;
      color: var(--text);
      list-style: none;
    }
    .nav-group summary:hover { background: rgba(148, 163, 184, 0.12); }
    .nav-count { font-size: 11px; color: var(--muted); font-weight: 500; }
    .nav-leaves { padding-left: 10px; border-left: 1px solid var(--border); margin: 2px 0 6px 8px; }
    .nav-leaf {
      display: block;
      padding: 3px 7px;
      border-radius: 4px;
      font-size: 12px;
      color: var(--muted);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      font-family: ui-monospace, monospace;
    }
    .nav-leaf:hover { color: var(--text); background: rgba(148, 163, 184, 0.1); text-decoration: none; }

    .main { padding: 24px 32px 64px; min-width: 0; }
    .hero {
      padding: 20px 24px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: var(--bg-elev);
      margin-bottom: 24px;
    }
    .hero h1 { margin: 0 0 8px; font-size: 24px; }
    .hero p { margin: 0 0 12px; color: var(--muted); max-width: 78ch; }
    .stats-row { display: flex; flex-wrap: wrap; gap: 10px; font-size: 12px; color: var(--muted); }
    .stat-chip { padding: 3px 9px; border-radius: 6px; border: 1px solid var(--border); background: var(--bg); }

    .ctx-guide-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 12px;
      margin-top: 12px;
    }
    .ctx-guide-card {
      padding: 14px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--bg-card);
      font-size: 13px;
    }
    .ctx-guide-head { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
    .ctx-guide-card p { margin: 0 0 8px; color: var(--muted); font-size: 12.5px; }
    .ctx-guide-meta { font-size: 12px; margin-top: 4px; }

    .doc-section { margin-top: 36px; }
    .section-header h2 { margin: 0 0 4px; font-size: 19px; display: flex; align-items: center; gap: 8px; }
    .section-desc { margin: 0 0 14px; color: var(--muted); font-size: 13.5px; }
    .count-pill {
      font-size: 11px;
      padding: 1px 7px;
      border-radius: 999px;
      border: 1px solid var(--border);
      color: var(--muted);
      font-weight: 500;
    }

    .cards-grid { display: flex; flex-direction: column; gap: 14px; }
    .api-card {
      padding: 16px 18px;
      border-radius: 9px;
      border: 1px solid var(--border);
      background: var(--bg-card);
    }
    .card-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 8px; }
    .sig { font-size: 14px; font-weight: 700; color: var(--accent); word-break: break-word; }
    .anchor-link { color: var(--muted); font-size: 13px; }
    .member-title { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .kind-pill {
      font-size: 10px;
      text-transform: uppercase;
      padding: 1px 6px;
      border-radius: 4px;
      border: 1px solid var(--border);
      color: var(--muted);
    }

    .ctx-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-bottom: 8px; }
    .ctx-badge {
      font-size: 11px;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 5px;
      border: 1px solid transparent;
    }
    .ctx-setup { background: rgba(167, 139, 250, 0.16); color: #a78bfa; border-color: rgba(167, 139, 250, 0.35); }
    .ctx-simulation { background: rgba(52, 211, 153, 0.15); color: #34d399; border-color: rgba(52, 211, 153, 0.35); }
    .ctx-draw { background: rgba(56, 189, 248, 0.15); color: #38bdf8; border-color: rgba(56, 189, 248, 0.35); }
    .ctx-hud { background: rgba(232, 121, 249, 0.15); color: #e879f9; border-color: rgba(232, 121, 249, 0.35); }
    .ctx-local { background: rgba(251, 191, 36, 0.15); color: #fbbf24; border-color: rgba(251, 191, 36, 0.35); }
    .ctx-any { background: rgba(148, 163, 184, 0.15); color: #94a3b8; border-color: rgba(148, 163, 184, 0.35); }
    html.light .ctx-setup { color: #6d28d9; }
    html.light .ctx-simulation { color: #047857; }
    html.light .ctx-draw { color: #0369a1; }
    html.light .ctx-hud { color: #a21caf; }
    html.light .ctx-local { color: #b45309; }
    html.light .ctx-any { color: #475569; }
    .ctx-note { font-size: 12px; color: var(--muted); }
    .see-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 2px 0 8px; }
    .see-link {
      display: inline-flex; align-items: center; gap: 5px; padding: 2px 7px;
      border: 1px solid rgba(45, 212, 191, 0.3); border-radius: 999px;
      background: rgba(45, 212, 191, 0.1); color: #5eead4; font-size: 11.5px;
      text-decoration: none;
    }
    .see-link span { opacity: 0.65; text-transform: uppercase; font-size: 9.5px; letter-spacing: 0.04em; }
    html.light .see-link { background: #f0fdfa; border-color: #99f6e4; color: #0f766e; }
    .diag-note {
      margin: 0 0 8px; padding: 5px 8px; border-radius: 6px;
      border: 1px solid rgba(251, 191, 36, 0.35); background: rgba(251, 191, 36, 0.1);
      color: #fbbf24; font-size: 11.5px;
    }
    html.light .diag-note { background: #fffbeb; border-color: #fcd34d; color: #92400e; }

    .desc { margin: 0 0 10px; font-size: 13.5px; }
    .meta-line { font-size: 12.5px; margin-bottom: 6px; color: var(--muted); }
    .meta-label { font-weight: 600; color: var(--text); }
    .meta-muted { font-size: 12px; color: var(--muted); margin-left: 6px; }

    .param-table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 12.5px; }
    .param-table th, .param-table td {
      text-align: left;
      padding: 6px 8px;
      border-bottom: 1px solid var(--border);
      vertical-align: top;
    }
    .param-table th { font-size: 11px; text-transform: uppercase; color: var(--muted); }
    .type-pill {
      font-size: 11.5px;
      padding: 1px 5px;
      border-radius: 4px;
      background: var(--bg-code);
      border: 1px solid var(--border);
    }
    .tag-opt, .tag-req, .tag-gone, .tag-def {
      font-size: 10px;
      padding: 1px 5px;
      border-radius: 4px;
      margin-left: 4px;
    }
    .tag-opt { background: rgba(148, 163, 184, 0.15); color: var(--muted); }
    .tag-req { background: rgba(244, 63, 94, 0.15); color: #fb7185; }
    .tag-gone { background: rgba(245, 158, 11, 0.15); color: var(--accent); }
    .field-vals { font-size: 11.5px; color: var(--muted); margin-top: 3px; }
    .return-row { font-size: 12.5px; margin: 6px 0; }

    .code-box {
      margin-top: 10px;
      border: 1px solid var(--border);
      border-radius: 7px;
      overflow: hidden;
      background: var(--bg-code);
    }
    .code-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 4px 10px;
      font-size: 11px;
      color: var(--muted);
      border-bottom: 1px solid var(--border);
    }
    .code-actions { display: flex; align-items: center; gap: 8px; }
    .code-src { font-family: ui-monospace, monospace; font-size: 10.5px; opacity: 0.85; }
    .copy-btn {
      padding: 2px 8px;
      border-radius: 4px;
      border: 1px solid var(--border);
      background: var(--bg-elev);
      color: var(--text);
      font-size: 11px;
      cursor: pointer;
    }
    .code-box pre { margin: 0; padding: 10px 12px; overflow-x: auto; font-size: 12.5px; }
    .hidden { display: none !important; }

    @media (max-width: 900px) {
      .layout { grid-template-columns: 1fr; }
      .sidebar { position: static; height: auto; border-right: none; border-bottom: 1px solid var(--border); }
      .main { padding: 18px 16px 48px; }
    }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="brand">
      <span>WormBench Lua API</span>
      <span class="api-pill">API 5</span>
    </div>
    <div class="controls">
      <input id="searchBox" class="search-input" type="search" placeholder="Search functions, classes, tables... (press /)" />
      <div class="filter-pills">${contextFilterButtons}</div>
      <button id="themeBtn" type="button" class="btn-ghost">Theme</button>
      <a class="btn-ghost" href="./">Editor</a>
    </div>
  </header>

  <div class="layout">
    <aside class="sidebar">
      <div class="nav-heading">Guide</div>
      <a class="nav-link-top" href="#overview">Overview &amp; Mod Structure</a>
      <a class="nav-link-top" href="#contexts">Where Can Code Run?</a>

      <div class="nav-heading">API Functions</div>
      ${sidebarFuncGroups}

      <div class="nav-heading">Types &amp; Schemas</div>
      ${sidebarClasses}
      ${sidebarTables}
      ${sidebarEnums}
      ${sidebarToml}
    </aside>

    <main class="main">
      <section class="hero" id="overview">
        <h1>WormBench Modding Reference</h1>
        <p>
          WormBench runs Lua 5.x mods loaded via <code>mod.toml</code> and enabled by a profile.
          Each selected component exposes <code>install(ctx)</code>, registers hooks on <code>wa.on.*</code>,
          and interacts with the match through the <code>wa.*</code> namespaces below.
        </p>
        <div class="stats-row">
          <span class="stat-chip">${BUILTIN_FUNCTIONS.length} Functions</span>
          <span class="stat-chip">${namespacesCount} Namespaces</span>
          <span class="stat-chip">${BUILTIN_CLASSES.length} Classes</span>
          <span class="stat-chip">${TABLE_DOCS.length} Spec Tables</span>
          <span class="stat-chip">${BUILTIN_ENUMERATIONS.length} Enums</span>
        </div>
      </section>

      <section class="doc-section" id="contexts">
        <div class="section-header">
          <h2>Where Can Code Run? (Execution Contexts)</h2>
          <p class="section-desc">
            Worms Armageddon is lockstep-deterministic. Every API call belongs to an execution phase —
            use the filter pills above or check the badge on each card.
          </p>
        </div>
        <div class="ctx-guide-grid">${contextCardsHtml}</div>
      </section>

      ${funcSectionsHtml}

      ${tomlSectionsHtml}

      <section class="doc-section" id="classes">
        <div class="section-header">
          <h2>Classes &amp; Handles</h2>
          <p class="section-desc">Object handles returned by spawns, queries, and event payloads.</p>
        </div>
        ${classesHtml}
      </section>

      <section class="doc-section" id="tables">
        <div class="section-header">
          <h2>Spec Tables</h2>
          <p class="section-desc">Structured Lua tables passed to spawns, weapon launches, and weapon overrides.</p>
        </div>
        <div class="cards-grid">${tablesHtml}</div>
      </section>

      <section class="doc-section" id="enums">
        <div class="section-header">
          <h2>Enumerations</h2>
          <p class="section-desc">Named constants and debug label tables.</p>
        </div>
        <div class="cards-grid">${enumsHtml}</div>
      </section>
    </main>
  </div>

  <script>
    (function () {
      const root = document.documentElement;
      const savedTheme = localStorage.getItem('wb_docs_theme');
      if (savedTheme === 'light') root.classList.add('light');

      document.getElementById('themeBtn').addEventListener('click', function () {
        root.classList.toggle('light');
        localStorage.setItem('wb_docs_theme', root.classList.contains('light') ? 'light' : 'dark');
      });

      const searchBox = document.getElementById('searchBox');
      let activeFilter = 'all';

      function applyFilters() {
        const q = searchBox.value.trim().toLowerCase();
        document.querySelectorAll('.api-card').forEach(function (card) {
          const text = card.getAttribute('data-search') || '';
          const ctxs = (card.getAttribute('data-contexts') || '').split(',');
          const matchText = !q || text.includes(q);
          const matchCtx = activeFilter === 'all' || ctxs.includes(activeFilter);
          card.classList.toggle('hidden', !(matchText && matchCtx));
        });

        document.querySelectorAll('.doc-section').forEach(function (sec) {
          const cards = sec.querySelectorAll('.api-card');
          if (!cards.length) return;
          const anyVisible = Array.from(cards).some(function (c) { return !c.classList.contains('hidden'); });
          sec.classList.toggle('hidden', !anyVisible);
        });

        document.querySelectorAll('[data-nav-group]').forEach(function (grp) {
          if (q) grp.open = true;
          grp.querySelectorAll('[data-nav-item]').forEach(function (leaf) {
            const name = leaf.getAttribute('data-nav-item') || '';
            leaf.classList.toggle('hidden', Boolean(q && !name.includes(q)));
          });
        });
      }

      searchBox.addEventListener('input', applyFilters);
      document.querySelectorAll('[data-filter]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeFilter = btn.getAttribute('data-filter') || 'all';
          document.querySelectorAll('[data-filter]').forEach(function (b) {
            b.classList.toggle('active', b === btn);
          });
          applyFilters();
        });
      });

      document.addEventListener('keydown', function (e) {
        if (e.key === '/' && document.activeElement !== searchBox) {
          e.preventDefault();
          searchBox.focus();
        } else if (e.key === 'Escape' && document.activeElement === searchBox) {
          searchBox.value = '';
          applyFilters();
          searchBox.blur();
        }
      });

      document.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-copy]');
        if (!btn) return;
        const pre = btn.closest('.code-box')?.querySelector('pre');
        if (!pre) return;
        navigator.clipboard.writeText(pre.textContent || '').then(function () {
          const prev = btn.textContent;
          btn.textContent = 'Copied!';
          setTimeout(function () { btn.textContent = prev; }, 1400);
        });
      });
    })();
  </script>
</body>
</html>`;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const outPath = path.resolve(process.cwd(), 'public', 'docs.html');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, buildDocsHtml(), 'utf8');
  console.log(`Generated ${outPath}`);
}

