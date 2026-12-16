import React from 'react';
import { BookOpen, Copy, Check, Plus, Code2, ArrowRight, FolderOpen, Link2 } from 'lucide-react';
import { ClassDef, EnumDef, FunctionDef, MemberDef, VariableDef } from '../types/wormbench';
import { TableFields } from './TableFields';
import type { TableDoc, TableField } from '../data/tableDocs';
import { isTomlCard } from '../data/tomlDocs';
import { docSnippetFor } from '../data/docSnippets';
import { resolveRunContextInfo, RUN_CONTEXT_META } from '../data/apiContexts';
import { crossReferencesForFunction } from '../services/apiCrossRefs';
import type { AppSurfaces } from '../services/appTheme';

/**
 * The receiver a handle class is usually bound to. One place, because the doc
 * card used to hardcode `worm` for everything except LuaActor, so `window:set`
 * and `light:move` were documented as `worm:set` and `worm:move`.
 */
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

export function receiverForClass(className: string): string {
  return RECEIVER_BY_CLASS[className] ?? className;
}

/** `worm:hit(amount)` for a method, `worm.hp` for a property or variable. */
export function formatMemberSignature(receiver: string, member: MemberDef): string {
  const params = member.parameters?.map((p) => p.name).join(', ') ?? '';
  return member.kind === 'method'
    ? `${receiver}:${member.name}(${params})`
    : `${receiver}.${member.name}`;
}

export function formatMemberTitle(className: string, member: MemberDef): string {
  return formatMemberSignature(receiverForClass(className), member);
}

interface DocPaneProps {
  selectedItem: any;
  onInsertCode: (snippet: string) => void;
  onLoadTemplate?: (templateId: string) => void;
  onSelectItem?: (type: string, item: any) => void;
  isLight?: boolean;
  surface?: AppSurfaces;
}

export const DocPane: React.FC<DocPaneProps> = ({
  selectedItem,
  onInsertCode,
  onLoadTemplate,
  onSelectItem,
  isLight = false,
  surface,
}) => {
  const [copiedTarget, setCopiedTarget] = React.useState<string | null>(null);

  if (!selectedItem) {
    return (
      <div
        style={surface ? { backgroundColor: surface.doc } : undefined}
        className={`h-full flex flex-col items-center justify-center p-4 text-center border-b transition-colors select-text ${
          isLight ? 'bg-slate-50 border-slate-300 text-slate-500' : 'bg-[#14171c] border-[#262b33] text-[#556275]'
        }`}
      >
        <BookOpen className="w-6 h-6 mb-1 opacity-50" />
        <p className="text-xs font-medium">Select any item from the Tree above or hover code</p>
        <span className="text-[11px] opacity-75 mt-1">Displays functions, parameters, classes, and verbs</span>
      </div>
    );
  }

  // Determine what type of item it is
  const isTableDoc = (selectedItem as TableDoc)?.tableDoc === true;
  // A mod.toml key: rendered by its own card below, and none of the API
  // detections apply to it, since it carries no name/parameters/values.
  const tomlCard = isTomlCard(selectedItem) ? selectedItem : null;
  const isClass = !tomlCard && 'members' in selectedItem;
  const isEnum = !tomlCard && 'values' in selectedItem;
  const isFunc = !tomlCard && 'parameters' in selectedItem && !isClass;
  const crossRefs = isFunc ? crossReferencesForFunction(selectedItem as FunctionDef) : [];
  const isVar = !tomlCard && ('scope' in selectedItem || 'type' in selectedItem);
  const isMod = !tomlCard && 'replacesSlot' in selectedItem;
  const isModItem = !tomlCard && selectedItem.name && selectedItem.name.includes(':');

  const activeMember: MemberDef | undefined = selectedItem.activeMember;

  // Keys line up with DOC_SNIPPETS: `LuaActor:move`, `wa.on.hurt`, or a class
  // name for the class card. A table doc has no name, so it uses its id.
  const docKey = tomlCard
    ? ''
    : activeMember
    ? `${selectedItem.name}${activeMember.kind === 'method' ? ':' : '.'}${activeMember.name}`
    : isTableDoc
      ? `table:${(selectedItem as TableDoc).id}`
      : selectedItem.name || '';
  const snippet = docSnippetFor(docKey);

  const showRunContext = !isTableDoc && !tomlCard && !isEnum && !isMod && !isModItem;
  const runContextInfo = showRunContext
    ? resolveRunContextInfo(
        activeMember ? `${selectedItem.name}.${activeMember.name}` : selectedItem.name || '',
        activeMember?.runContext ?? selectedItem.runContext,
        activeMember?.runContextNote ?? selectedItem.runContextNote
      )
    : null;

  const getSignature = () => {
    if (isTableDoc) {
      const doc = selectedItem as TableDoc;
      const head = doc.fields.slice(0, 4).map((f) => f.name).join(', ');
      return `{ ${head}${doc.fields.length > 4 ? ', ...' : ''} }`;
    }
    if (activeMember) {
      if (activeMember.isCustom) {
        const sep = activeMember.kind === 'method' ? ':' : '.';
        const params = activeMember.parameters?.map((p) => p.name).join(', ') || '';
        const receiver = receiverForClass(selectedItem.name);
        return activeMember.kind === 'method'
          ? `${receiver}${sep}${activeMember.name}(${params})`
          : `${receiver}${sep}${activeMember.name}`;
      }
      return formatMemberSignature(receiverForClass(selectedItem.name), activeMember);
    }
    if (isClass) {
      return (selectedItem as ClassDef).syntaxExample || `class ${selectedItem.name}`;
    }
    if (isFunc) {
      const f = selectedItem as FunctionDef;
      const params = f.parameters.map((p) => p.name).join(', ');
      return `${f.name}(${params})`;
    }
    if (isEnum) {
      return `${(selectedItem as EnumDef).name} (Enum with ${(selectedItem as EnumDef).values.length} values)`;
    }
    if (isVar) {
      return `${(selectedItem as VariableDef).name}: ${(selectedItem as VariableDef).type || 'any'}`;
    }
    if (isMod) {
      return `Mod: ${selectedItem.name} (${selectedItem.id})`;
    }
    if (tomlCard) return `${tomlCard.field.name} in mod.toml`;
    return selectedItem.name || 'Symbol';
  };

  const signature = getSignature();
  const description =
    activeMember?.description ||
    selectedItem.description ||
    // A table doc carries `summary`, not `description`: it describes a shape,
    // not an engine component, so the generic tagline would be a lie.
    (isTableDoc ? (selectedItem as TableDoc).summary : '') ||
    (tomlCard ? tomlCard.field.description : '') ||
    'WormBench engine component for Worms Armageddon modding.';
  const exampleCode =
    activeMember?.example ||
    selectedItem.example ||
    (!isTableDoc && !tomlCard && isFunc
      ? `${signature}\n`
      : !isTableDoc && !tomlCard && isVar
        ? `local val = ${selectedItem.name}\n`
        : '');
  // The Insert button and the preview both show the complete block. `example`
  // remains the short signature/usage line used by the existing docs and the
  // checker tests; the full snippet is documentation-only.
  const insertCode = snippet?.code ?? exampleCode;

  const handleCopy = () => {
    navigator.clipboard.writeText(insertCode);
    setCopiedTarget('top');
    setTimeout(() => setCopiedTarget((prev) => (prev === 'top' ? null : prev)), 1600);
  };

  const copyContent = (text: string, targetName: string) => {
    const selection = window.getSelection()?.toString();
    if (selection && selection.trim().length > 0) {
      // If user is actively selecting text with the mouse, preserve their selection
      return;
    }
    navigator.clipboard.writeText(text);
    setCopiedTarget(targetName);
    setTimeout(() => setCopiedTarget((prev) => (prev === targetName ? null : prev)), 1600);
  };

  return (
    // NOTE: the outer pane must NOT be a scroll container. It used to carry
    // `overflow-y-auto` while the body below is also `overflow-y-auto`, giving
    // two nested scrollers. Clicking "Insert" focuses that button, and the
    // browser scrolls the focused element into view by scrolling the OUTER
    // container, which yanked the whole sidebar to the bottom. Only the inner
    // body scrolls now.
    <div
      style={surface ? { backgroundColor: surface.doc } : undefined}
      className={`h-full flex flex-col border-b text-xs select-text transition-colors ${
        isLight
          ? 'bg-slate-50 border-slate-300 text-slate-800'
          : 'bg-[#14171c] border-[#262b33] text-[#cfd9e5]'
      }`}
    >
      {/* Title Bar */}
      <div
        style={surface ? { backgroundColor: surface.header } : undefined}
        className={`p-2.5 border-b flex items-center justify-between transition-colors ${
          isLight ? 'bg-slate-100 border-slate-200' : 'bg-[#171b21] border-[#242932]'
        }`}
      >
        <div className="flex items-center gap-1.5 truncate">
          <Code2 className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
          <span className={`font-semibold text-[13px] truncate ${isLight ? 'text-slate-900' : 'text-[#e3edf7]'}`}>
            {activeMember ? formatMemberTitle(selectedItem.name, activeMember) : tomlCard ? `` : selectedItem.name}
          </span>
          {activeMember?.isCustom && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-600 border border-amber-500/30">
              custom
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {isMod && onLoadTemplate && (
            <button
              onClick={() => onLoadTemplate(selectedItem.id)}
              title="Open all mod files in the code editor"
              className="px-2 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-600 border border-emerald-500/40 font-medium text-[11px] flex items-center gap-1 transition-colors mr-1"
            >
              <FolderOpen className="w-3 h-3" />
              <span>Open Mod</span>
            </button>
          )}
          <button
            onClick={handleCopy}
            title={snippet ? 'Copy the full example' : 'Copy example code'}
            className={`p-1 rounded transition-colors ${
              isLight ? 'bg-white hover:bg-slate-200 text-slate-600 border border-slate-300' : 'bg-[#212730] hover:bg-[#2c3340] text-[#93a4b8] hover:text-[#d3e0f0]'
            }`}
          >
            {copiedTarget === 'top' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
          </button>
          {insertCode && (
            <button
              onClick={() => onInsertCode(snippet ? `${snippet.code}\n` : insertCode)}
              title={snippet ? 'Insert the full example from the engine mods' : 'Insert into code editor'}
              className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-600 border border-amber-500/40 font-medium text-[11px] flex items-center gap-1 transition-colors"
            >
              <Plus className="w-3 h-3" />
              <span>Insert</span>
            </button>
          )}
        </div>
      </div>

      {/* Signature and Description Body */}
      <div className="p-3 space-y-2.5 overflow-y-auto flex-1 select-text">
        {isTableDoc && (
          <div className="flex items-baseline gap-1.5">
            <span className={`text-[12px] font-semibold ${isLight ? 'text-teal-800' : 'text-teal-300'}`}>
              {(selectedItem as TableDoc).title}
            </span>
            <span className={`text-[10px] font-mono ${isLight ? 'text-slate-500' : 'text-[#66788c]'}`}>
              {(selectedItem as TableDoc).id}
            </span>
          </div>
        )}
        {/* Signature Box */}
        <div
          onClick={() => copyContent(signature, 'signature')}
          title="Click to copy signature, or drag to select text"
          className={`border rounded p-2 font-mono text-[11.5px] break-all select-text cursor-pointer transition-all relative group ${
            isLight
              ? 'bg-amber-50/70 hover:bg-amber-100/70 border-amber-200 hover:border-amber-300 text-amber-900 font-semibold'
              : 'bg-[#1b2027] hover:bg-[#202731] border-[#2b333e] hover:border-amber-500/50 text-amber-200/90'
          }`}
        >
          <span className="block pr-16">{signature}</span>
          <span
            className={`absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded text-[10px] flex items-center gap-1 font-sans transition-opacity ${
              copiedTarget === 'signature'
                ? 'bg-emerald-500/20 text-emerald-600 border border-emerald-500/30 opacity-100'
                : 'opacity-0 group-hover:opacity-80 bg-slate-500/10 text-slate-400 border border-slate-500/20'
            }`}
          >
            {copiedTarget === 'signature' ? (
              <>
                <Check className="w-2.5 h-2.5 text-emerald-500" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-2.5 h-2.5" />
                <span>Copy</span>
              </>
            )}
          </span>
        </div>

        {/* Execution Context ("Where can this run?") */}
        {runContextInfo && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`text-[10px] font-semibold uppercase tracking-wide ${isLight ? 'text-slate-500' : 'text-[#6e7e91]'}`}>
              Runs in:
            </span>
            {runContextInfo.contexts.map((ctxId) => {
              const meta = RUN_CONTEXT_META[ctxId];
              return (
                <span
                  key={ctxId}
                  title={meta.summary}
                  className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${
                    isLight ? meta.lightBadge : meta.darkBadge
                  }`}
                >
                  {meta.label}
                </span>
              );
            })}
            {runContextInfo.note && (
              <span className={`text-[11px] ${isLight ? 'text-slate-600' : 'text-[#8ea1b8]'}`}>
                — {runContextInfo.note}
              </span>
            )}
          </div>
        )}

        {/* Cross-links to the spec table, class, or enum vocabulary that
            belongs to this verb, so the card is not a dead end. */}
        {crossRefs.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`text-[10px] font-semibold uppercase tracking-wide ${isLight ? 'text-slate-500' : 'text-[#6e7e91]'}`}>
              See also:
            </span>
            {crossRefs.map((ref) => (
              <button
                key={`${ref.kind}:${ref.title}`}
                type="button"
                onClick={() => onSelectItem?.(ref.kind, ref.item)}
                title={`Open ${ref.kind}: ${ref.title}`}
                className={`text-[10px] px-1.5 py-0.5 rounded border font-medium flex items-center gap-1 transition-colors ${
                  isLight
                    ? 'bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-100'
                    : 'bg-teal-500/10 text-teal-300 border-teal-500/30 hover:bg-teal-500/20'
                }`}
              >
                <span className="opacity-60">{ref.label}</span>
                <span>{ref.title}</span>
                <ArrowRight className="w-2.5 h-2.5" />
              </button>
            ))}
          </div>
        )}

        {/* Description */}
        <p
          onClick={() => copyContent(description, 'description')}
          title="Click to copy description, or drag to select text"
          className={`text-[12px] leading-relaxed transition-all p-1.5 -mx-1.5 rounded select-text cursor-text hover:bg-slate-500/5 group relative ${
            isLight ? 'text-slate-600 hover:text-slate-900' : 'text-[#9ab0c8] hover:text-[#d3e0f0]'
          }`}
        >
          <span>{description}</span>
          {copiedTarget === 'description' && (
            <span className="inline-flex items-center gap-1 ml-2 px-1.5 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-500 border border-emerald-500/30">
              <Check className="w-2.5 h-2.5" />
              <span>Copied!</span>
            </span>
          )}
        </p>

        {/* Spec-table documentation. The enums list answers "what values"; this
            answers "what keys", which is the question launch/spawn actually raise. */}
        {isTableDoc && (
          <>
            <div className="space-y-1">
              <span
                className={`text-[10.5px] font-semibold tracking-wider uppercase ${
                  isLight ? 'text-slate-500' : 'text-[#637488]'
                }`}
              >
                Accepted by
              </span>
              <div className="flex flex-wrap gap-1">
                {(selectedItem as TableDoc).usedBy.map((u) => (
                  <span
                    key={u}
                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                      isLight
                        ? 'bg-teal-50 text-teal-700 border-teal-200'
                        : 'bg-teal-500/10 text-teal-300 border-teal-500/30'
                    }`}
                  >
                    {u}
                  </span>
                ))}
              </div>
              <div className={`flex items-start gap-1 text-[10.5px] ${isLight ? 'text-slate-500' : 'text-[#66788c]'}`}>
                <Link2 className="w-3 h-3 mt-0.5 shrink-0" />
                <span>{selectedItem.source}</span>
              </div>
            </div>

            {selectedItem.note && (
              <div
                className={`rounded border px-2 py-1.5 text-[10.5px] leading-snug ${
                  isLight
                    ? 'bg-amber-50 border-amber-200 text-amber-800'
                    : 'bg-amber-500/10 border-amber-500/25 text-amber-200/90'
                }`}
              >
                {selectedItem.note}
              </div>
            )}

            <div className="mt-2 space-y-1">
              <span
                className={`text-[10.5px] font-semibold tracking-wider uppercase ${
                  isLight ? 'text-slate-500' : 'text-[#637488]'
                }`}
              >
                Keys ({(selectedItem as TableDoc).fields.length}) — click a table to expand
              </span>
              <div
                className={`border rounded p-1 max-h-[22rem] overflow-y-auto ${
                  isLight ? 'border-slate-200 bg-white' : 'border-[#262c35] bg-[#171a20]'
                }`}
              >
                <TableFields fields={(selectedItem as TableDoc).fields} isLight={isLight} />
              </div>
            </div>
          </>
        )}

        {/* mod.toml key documentation. Shown while a manifest is open, in
            place of the API tree's cards; read-only, so no Insert button. */}
        {tomlCard && (
          <>
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className={`text-[12px] font-semibold ${isLight ? 'text-teal-800' : 'text-teal-300'}`}>
                {tomlCard.field.title ?? tomlCard.field.name}
              </span>
              <span className={`text-[10px] font-mono ${isLight ? 'text-slate-500' : 'text-[#66788c]'}`}>
                {tomlCard.field.name}
              </span>
              {tomlCard.field.required && (
                <span
                  className={`text-[9px] px-1 rounded border ${
                    isLight
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                  }`}
                >
                  required
                </span>
              )}
              {tomlCard.field.fallback && (
                <span className={`text-[10px] ${isLight ? 'text-slate-500' : 'text-[#66788c]'}`}>
                  defaults to <code className="font-mono">{tomlCard.field.fallback}</code>
                </span>
              )}
            </div>

            <p className={`leading-relaxed ${isLight ? 'text-slate-700' : 'text-[#c3d0de]'}`}>
              {tomlCard.field.description}
            </p>

            {tomlCard.field.values && (
              <div className="space-y-1">
                {tomlCard.field.values.map(([value, meaning]) => (
                  <div key={value} className="flex items-start gap-1.5">
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded border shrink-0 ${
                        isLight
                          ? 'bg-sky-50 text-sky-800 border-sky-200'
                          : 'bg-sky-500/10 text-sky-300 border-sky-500/30'
                      }`}
                    >
                      {value}
                    </span>
                    <span className={`text-[11px] ${isLight ? 'text-slate-600' : 'text-[#a9b8c9]'}`}>{meaning}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-1">
              <span
                className={`text-[10.5px] font-semibold tracking-wider uppercase ${
                  isLight ? 'text-slate-500' : 'text-[#637488]'
                }`}
              >
                In {tomlCard.sectionTitle}
              </span>
              <div className="flex flex-wrap items-center gap-1">
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                    isLight
                      ? 'bg-teal-50 text-teal-700 border-teal-200'
                      : 'bg-teal-500/10 text-teal-300 border-teal-500/30'
                  }`}
                >
                  {tomlCard.heading}
                </span>
                {tomlCard.field.type && (
                  <span className={`text-[10px] font-mono ${isLight ? 'text-slate-600' : 'text-[#8b9cb0]'}`}>
                    {tomlCard.field.type}
                  </span>
                )}
              </div>
              <div className={`flex items-start gap-1 text-[10.5px] ${isLight ? 'text-slate-500' : 'text-[#66788c]'}`}>
                <Link2 className="w-3 h-3 mt-0.5 shrink-0" />
                <span>{tomlCard.field.source}</span>
              </div>
            </div>

            {tomlCard.field.example && (
              <div className="space-y-1">
                <span
                  className={`text-[10.5px] font-semibold tracking-wider uppercase ${
                    isLight ? 'text-slate-500' : 'text-[#637488]'
                  }`}
                >
                  Writes in TOML
                </span>
                <pre
                  className={`rounded border p-2 overflow-x-auto font-mono text-[10.5px] leading-snug ${
                    isLight ? 'bg-white border-slate-200 text-slate-800' : 'bg-[#171a20] border-[#262c35] text-[#d4e0ec]'
                  }`}
                >
                  {tomlCard.field.example}
                </pre>
              </div>
            )}

            {tomlCard.field.children && tomlCard.field.children.length > 0 && (
              <div className="mt-2 space-y-1">
                <span
                  className={`text-[10.5px] font-semibold tracking-wider uppercase ${
                    isLight ? 'text-slate-500' : 'text-[#637488]'
                  }`}
                >
                  Sub-keys ({tomlCard.field.children.length})
                </span>
                <div
                  className={`border rounded p-1 max-h-[22rem] overflow-y-auto ${
                    isLight ? 'border-slate-200 bg-white' : 'border-[#262c35] bg-[#171a20]'
                  }`}
                >
                  <TableFields
                    fields={tomlCard.field.children.map((c) => ({
                      name: c.name,
                      // TableFields has no `array`/`inline` kinds; both read as
                      // `table` there, which is how they are shown anyway.
                      kind: (c.kind === 'array' || c.kind === 'inline'
                        ? 'table'
                        : c.kind) as TableField['kind'],
                      type: c.type,
                      required: c.required,
                      description: c.description,
                    }))}
                    isLight={isLight}
                  />
                </div>
              </div>
            )}
          </>
        )}

        {/* Parameters Breakdown if method or function */}
        {((activeMember && activeMember.parameters && activeMember.parameters.length > 0) ||
          (isFunc && (selectedItem as FunctionDef).parameters.length > 0)) && (
          <div className="mt-2 space-y-1">
            <span
              className={`text-[10.5px] font-semibold tracking-wider uppercase select-text ${
                isLight ? 'text-slate-500' : 'text-[#637488]'
              }`}
            >
              Parameters
            </span>
            <div
              className={`border rounded overflow-hidden select-text ${
                isLight ? 'border-slate-200 bg-white' : 'border-[#262c35] bg-[#171a20]'
              }`}
            >
              {(activeMember ? activeMember.parameters : (selectedItem as FunctionDef).parameters)?.map(
                (p, pIdx) => (
                  <div
                    key={`${p.name}_${pIdx}`}
                    className={`grid grid-cols-12 gap-1 p-1.5 text-[11px] border-b last:border-0 select-text ${
                      isLight
                        ? 'border-slate-100 bg-white hover:bg-slate-50'
                        : 'border-[#20252e] bg-[#171a20]'
                    }`}
                  >
                    <span
                      className={`col-span-4 font-mono font-medium truncate select-text ${
                        isLight ? 'text-emerald-700' : 'text-emerald-400'
                      }`}
                    >
                      {p.name}
                    </span>
                    <span
                      className={`col-span-3 font-mono select-text ${
                        isLight ? 'text-indigo-600' : 'text-purple-300'
                      }`}
                    >
                      {p.type}
                    </span>
                    <span
                      className={`col-span-5 text-[10.5px] truncate select-text ${
                        isLight ? 'text-slate-500' : 'text-[#8899ac]'
                      }`}
                    >
                      {p.description || '-'}
                    </span>
                  </div>
                )
              )}
            </div>
          </div>
        )}

        {/* Enum values if enum */}
        {isEnum && (
          <div className="mt-2 space-y-1">
            <span
              className={`text-[10.5px] font-semibold tracking-wider uppercase select-text ${
                isLight ? 'text-slate-500' : 'text-[#637488]'
              }`}
            >
              Enumeration Values
            </span>
            <div
              className={`max-h-28 overflow-y-auto border rounded select-text ${
                isLight ? 'border-slate-200 bg-white' : 'border-[#262c35] bg-[#171a20]'
              }`}
            >
              {(selectedItem as EnumDef).values.map((v, vIdx) => (
                <div
                  key={`${v.name}_${vIdx}`}
                  className={`flex items-center justify-between p-1.5 text-[11px] border-b last:border-0 font-mono select-text ${
                    isLight ? 'border-slate-100 text-slate-800' : 'border-[#20252e]'
                  }`}
                >
                  <span className={`select-text ${isLight ? 'text-indigo-600 font-medium' : 'text-purple-300'}`}>
                    {v.name}
                  </span>
                  <span className={`select-text ${isLight ? 'text-slate-500' : 'text-[#647589]'}`}>
                    {String(v.value)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Code Example Preview */}
        {insertCode && (
          <div className="mt-2 space-y-1">
            <span
              className={`text-[10.5px] font-semibold tracking-wider uppercase select-text ${
                isLight ? 'text-slate-500' : 'text-[#637488]'
              }`}
            >
              {snippet ? 'Full example' : 'Snippet / Usage'}
            </span>
            <pre
              onClick={() => copyContent(insertCode, 'snippet')}
              title="Click to copy snippet, or drag to select text"
              className={`p-2 border rounded text-[11px] font-mono overflow-x-auto whitespace-pre select-text cursor-pointer transition-all relative group ${
                isLight
                  ? 'bg-slate-50 hover:bg-slate-100/80 border-slate-200 hover:border-amber-400 text-slate-800'
                  : 'bg-[#101317] hover:bg-[#141920] border-[#232932] hover:border-amber-500/50 text-[#a5bad0]'
              }`}
            >
              <code className="select-text">{insertCode}</code>
              <span
                className={`absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded text-[10px] flex items-center gap-1 font-sans transition-opacity ${
                  copiedTarget === 'snippet'
                    ? 'bg-emerald-500/20 text-emerald-600 border border-emerald-500/30 opacity-100'
                    : 'opacity-0 group-hover:opacity-80 bg-slate-500/10 text-slate-400 border border-slate-500/20'
                }`}
              >
                {copiedTarget === 'snippet' ? (
                  <>
                    <Check className="w-2.5 h-2.5 text-emerald-500" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-2.5 h-2.5" />
                    <span>Copy</span>
                  </>
                )}
              </span>
            </pre>
            {snippet && (
              <div
                className={`flex items-start gap-1 text-[10px] font-mono ${
                  isLight ? 'text-slate-500' : 'text-[#66788c]'
                }`}
                title={snippet.source}
              >
                <Link2 className="w-3 h-3 mt-0.5 shrink-0" />
                <span className="break-all">{snippet.source}</span>
              </div>
            )}
            {!snippet && activeMember?.kind === 'method' && (
              <div
                className={`text-[10px] leading-snug ${
                  isLight ? 'text-slate-500' : 'text-[#66788c]'
                }`}
              >
                No shipped engine mod calls this method directly, so the one-line contract is shown.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};



