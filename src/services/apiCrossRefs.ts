import type { FunctionDef } from '../types/wormbench';
import { BUILTIN_CLASSES, BUILTIN_ENUMERATIONS } from '../data/wormbenchDefinitions';
import { TABLE_DOCS, type TableDoc } from '../data/tableDocs';

export type CrossReferenceKind = 'table' | 'class' | 'enum';

export interface CrossReference {
  kind: CrossReferenceKind;
  /** Selection payload for the doc pane. */
  item: TableDoc | { name: string };
  /** Short kind label, e.g. "Spec". */
  label: string;
  /** What the reader sees. */
  title: string;
}

/**
 * Enum vocabularies worth surfacing on a verb card. The table and class links
 * are derived (TABLE_DOCS.usedBy and the return type), so only enums whose
 * relationship cannot be inferred are listed here.
 */
const FUNCTION_ENUM_REFS: Record<string, string[]> = {
  'wa.world.trace': ['wa.world.trace targets'],
  'wa.world.collides': ['wa.world.trace targets'],
  'wa.camera.follow': ['wa.camera.follow'],
  'wa.hud.key': ['wa.hud.key names'],
  'wa.hud.text': ['wa.hud.text font', 'wa.hud.text color', 'wa.hud.text align'],
  'wa.hud.line': ['wa.hud.text font', 'wa.hud.text color'],
  'wa.crates.set_drop': ['wa.crates.set_drop'],
  'wa.cpu.hold': ['wa.cpu.hold'],
  'wa.panel.set_layout': ['wa.panel.set_layout rows'],
  'wa.fog.get': ['wa.fog.get channels'],
  'wa.fog.defaults': ['wa.fog.get channels'],
};

/** Handle-returning verbs whose return type is not the class name. */
const FUNCTION_CLASS_REFS: Record<string, string[]> = {
  'wa.actors.spawn': ['LuaActor'],
  'wa.cursor.spawn': ['LuaActor'],
  'wa.worms.spawn': ['WormEntity'],
};

function classesInReturnType(returnType: string): string[] {
  return BUILTIN_CLASSES
    .map((c) => c.name)
    .filter((name) => new RegExp(`\\b${name}\\b`).test(returnType));
}

/** Table, class, and enum documentation that belongs to a function card. */
export function crossReferencesForFunction(fn: FunctionDef): CrossReference[] {
  const refs: CrossReference[] = [];
  const seen = new Set<string>();

  const add = (kind: CrossReferenceKind, key: string, item: CrossReference['item'], label: string, title: string) => {
    const marker = `${kind}:${key}`;
    if (seen.has(marker)) return;
    seen.add(marker);
    refs.push({ kind, item, label, title });
  };

  for (const table of TABLE_DOCS) {
    if (table.usedBy.includes(fn.name)) {
      add('table', table.id, table, 'Spec', table.title);
    }
  }

  for (const className of [
    ...classesInReturnType(fn.returnType ?? ''),
    ...(FUNCTION_CLASS_REFS[fn.name] ?? []),
  ]) {
    const cls = BUILTIN_CLASSES.find((c) => c.name === className);
    if (cls) add('class', cls.name, cls, 'Class', cls.name);
  }

  for (const enumName of FUNCTION_ENUM_REFS[fn.name] ?? []) {
    const en = BUILTIN_ENUMERATIONS.find((e) => e.name === enumName);
    if (en) add('enum', en.name, en, 'Values', en.name);
  }

  return refs;
}
