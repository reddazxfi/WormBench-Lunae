import { describe, it, expect } from 'vitest';
import {
  BUILTIN_CLASSES,
  BUILTIN_ENUMERATIONS,
  BUILTIN_FUNCTIONS,
} from '../../data/wormbenchDefinitions';
import { TABLE_DOCS } from '../../data/tableDocs';
import {
  groupFunctionsBySection,
  resolveRunContextInfo,
  RUN_CONTEXT_META,
} from '../../data/apiContexts';
import { buildDocsHtml } from '../../../scripts/genDocsHtml';
import { isManifestPath, resolveTomlCard, TOML_SECTIONS } from '../../data/tomlDocs';

describe('API sections, execution contexts, and HTML docs', () => {
  it('groups every built-in function into a sidebar section without dropping any', () => {
    const grouped = groupFunctionsBySection(BUILTIN_FUNCTIONS);
    const totalGrouped = grouped.reduce((sum, g) => sum + g.functions.length, 0);
    expect(totalGrouped).toBe(BUILTIN_FUNCTIONS.length);
    expect(grouped.length).toBeGreaterThanOrEqual(8);
  });

  it('resolves valid execution contexts for every built-in function', () => {
    for (const fn of BUILTIN_FUNCTIONS) {
      const info = resolveRunContextInfo(fn.name, fn.runContext, fn.runContextNote);
      expect(info.contexts.length, `${fn.name} has no context`).toBeGreaterThan(0);
      for (const ctx of info.contexts) {
        expect(RUN_CONTEXT_META[ctx], `${fn.name} has unknown context ${ctx}`).toBeDefined();
      }
    }
  });

  it('generates standalone HTML docs covering all functions, classes, tables, and enums', () => {
    const html = buildDocsHtml();
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('Where Can Code Run? (Execution Contexts)');

    for (const fn of BUILTIN_FUNCTIONS) {
      expect(html, `missing function ${fn.name}`).toContain(`${fn.name}(`);
    }
    for (const cls of BUILTIN_CLASSES) {
      expect(html, `missing class ${cls.name}`).toContain(cls.name);
    }
    for (const tbl of TABLE_DOCS) {
      expect(html, `missing table ${tbl.id}`).toContain(tbl.id);
    }
    for (const en of BUILTIN_ENUMERATIONS) {
      expect(html, `missing enum ${en.name}`).toContain(en.name);
    }
  });

  it('documents every mod.toml key, with a resolvable anchor', () => {
    const html = buildDocsHtml();
    for (const section of TOML_SECTIONS) {
      expect(html, `missing toml section ${section.id}`).toContain(`id="toml-${section.id}"`);
      for (const field of section.fields) {
        const anchor = `id="toml-${section.id}-${field.name.replace(/[^a-z0-9]+/g, '-')}"`;
        expect(html, `missing toml key ${field.name}`).toContain(anchor);
      }
    }
  });

  it('keeps every mod.toml key resolvable by the doc pane', () => {
    for (const section of TOML_SECTIONS) {
      for (const field of section.fields) {
        const card = resolveTomlCard(section.id, field.name);
        expect(card, `${section.id}/${field.name} does not resolve`).not.toBeNull();
        expect(card!.field.description.length).toBeGreaterThan(20);
        // Every claim names where the engine reads it.
        expect(card!.field.source, `${field.name} has no source`).toBeTruthy();
      }
    }
    expect(resolveTomlCard('nope', 'id')).toBeNull();
  });

  it('only swaps the sidebar for a mod.toml, never a profile', () => {
    expect(isManifestPath('mod.toml')).toBe(true);
    expect(isManifestPath('nested\\mod.toml')).toBe(true);
    expect(isManifestPath('profiles/default.toml')).toBe(false);
    expect(isManifestPath('main.lua')).toBe(false);
    expect(isManifestPath(null)).toBe(false);
  });
});
