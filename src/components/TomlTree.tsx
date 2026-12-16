import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  FileCode2,
  Folder,
  FolderOpen,
  KeyRound,
  Search,
} from 'lucide-react';
import type { ModFolderInfo } from '../types/wormbench';
import {
  isManifestPath,
  TOML_DOC,
  type TomlCard,
  type TomlField,
  type TomlSection,
} from '../data/tomlDocs';
import type { AppSurfaces } from '../services/appTheme';

/**
 * The sidebar that replaces the API tree while a `mod.toml` is open.
 *
 * Read-only by design. It lists what the manifest's keys mean, with the same
 * search box, chevrons and counts as the API tree, and opens a field's card in
 * the pane below. It never writes TOML: one wrong key refuses the whole
 * bundle, so this is a reference, not a wizard.
 *
 * "Existing Mods" stays at the bottom, so a manifest can be checked against the
 * other packs installed or catalogued alongside it.
 */
interface TomlTreeProps {
  /** Buffer key of the open file, e.g. `mod.toml`. Shown in the header. */
  file: string;
  /** The opened mod folder, for the Existing Mods list. */
  existingMods?: ModFolderInfo[];
  /** The manifest's own id, highlighted in that list. */
  workspaceId?: string | null;
  selectedItem?: TomlCard | null;
  onSelectField: (selection: TomlSelection) => void;
  onSelectMod?: (mod: ModFolderInfo) => void;
  isLight?: boolean;
  surface?: AppSurfaces;
}

/** What the tree hands the doc pane: the key's section and its name. */
export interface TomlSelection {
  type: 'toml';
  sectionId: string;
  fieldName: string;
}

const TomlTreeInner: React.FC<TomlTreeProps> = ({
  file,
  existingMods = [],
  workspaceId,
  selectedItem,
  onSelectField,
  onSelectMod,
  isLight = false,
  surface,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  // Every section starts open: the file is short, and a closed section reads
  // as missing content on first open.
  const [open, setOpen] = useState<Record<string, boolean>>(() => ({
    ...Object.fromEntries(TOML_DOC.sections.map((s) => [`section:${s.id}`, true])),
    mods: true,
  }));

  const toggle = (key: string) => setOpen((prev) => ({ ...prev, [key]: !prev[key] }));
  const isOpen = (key: string) => open[key] ?? false;

  const term = searchTerm.trim().toLowerCase();
  const searching = term.length > 0;

  /** A field whose key, title, type or description holds the search term. */
  const matchesTerm = (field: TomlField, needle: string): boolean => {
    if (!needle) return true;
    const hay = [field.name, field.title ?? '', field.type ?? '', field.description].join(' ').toLowerCase();
    return hay.includes(needle);
  };

  /** Sections with the fields that survive the search. Empty ones drop out. */
  const sections = useMemo(() => {
    return TOML_DOC.sections
      .map((section) => ({
        section,
        fields: section.fields.filter(
          (f) => matchesTerm(f, term) || (f.children ?? []).some((c) => matchesTerm(c, term)),
        ),
      }))
      .filter((entry) => entry.fields.length > 0 || (!searching && entry.section.fields.length === 0));
  }, [term, searching]);

  const filteredMods = useMemo(() => {
    const list = existingMods || [];
    if (!searching) return list;
    return list.filter(
      (m) =>
        m.name.toLowerCase().includes(term) ||
        m.id.toLowerCase().includes(term) ||
        (m.author || '').toLowerCase().includes(term),
    );
  }, [existingMods, term, searching]);

  const totalFields = sections.reduce((n, entry) => n + entry.fields.length, 0);

  const isSelected = (section: TomlSection, field: TomlField) =>
    selectedItem?.sectionId === section.id && selectedItem.field.name === field.name;

  return (
    <div
      className={`flex-1 flex flex-col min-h-0 border transition-colors ${
        isLight
          ? 'bg-slate-50 border-slate-300 text-slate-800'
          : 'bg-[#181b20] border-[#2a2f38] text-[#cfd9e5]'
      }`}
    >
      {/* Header and Search */}
      <div
        style={surface ? { backgroundColor: surface.header } : undefined}
        className={`p-2 border-b flex items-center gap-2 transition-colors ${
          isLight ? 'bg-slate-100 border-slate-200' : 'bg-[#14161a] border-[#262b33]'
        }`}
      >
        <div className="relative flex-1">
          <Search className={`w-3.5 h-3.5 absolute left-2 top-2 ${isLight ? 'text-slate-400' : 'text-[#6c7889]'}`} />
          <input
            type="text"
            placeholder="Search manifest keys..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Search mod.toml keys"
            className={`w-full pl-7 pr-2 py-1 rounded text-xs border focus:outline-none focus:border-amber-500 transition-colors ${
              isLight
                ? 'bg-white text-slate-900 border-slate-300 placeholder-slate-400'
                : 'bg-[#1f242c] text-[#e0e6ed] border-[#2e3540] placeholder-[#586271]'
            }`}
          />
        </div>
        <span
          title={`Read-only reference for ${file}. Profiles are managed by the ModLoader UI kit.`}
          className={`text-[10px] font-sans px-1.5 py-0.5 rounded border whitespace-nowrap ${
            isLight
              ? 'bg-white text-amber-700 border-amber-300'
              : 'bg-[#252c37] text-amber-400 border-amber-500/30'
          }`}
        >
          read-only
        </span>
      </div>

      {/* Tree Content */}
      <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5 font-mono text-[11.5px]">
        {/* Which file this describes */}
        <div
          className={`flex items-center gap-1.5 py-1 px-1.5 rounded font-semibold ${
            isLight ? 'text-amber-700' : 'text-amber-400'
          }`}
        >
          <FileCode2 className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate" title={file}>
            {file}
          </span>
        </div>

        {sections.map(({ section, fields }) => {
          const key = `section:${section.id}`;
          const openNow = searching || isOpen(key);
          return (
            <div key={section.id}>
              <div
                onClick={() => toggle(key)}
                title={`${section.heading}: ${section.lead}`}
                className={`flex items-center gap-1.5 py-1 px-1.5 rounded cursor-pointer font-semibold transition-colors ${
                  isLight
                    ? 'hover:bg-slate-200 text-slate-700 hover:text-slate-900'
                    : 'hover:bg-[#222730] text-[#8fa0b5] hover:text-[#d3e0f0]'
                }`}
              >
                {openNow ? (
                  <ChevronDown className="w-3.5 h-3.5 text-[#67778b]" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-[#67778b]" />
                )}
                <BookOpen className="w-3.5 h-3.5 text-sky-500" />
                <span>
                  {section.title} ({fields.length})
                </span>
              </div>

              {openNow && (
                <div
                  className={`pl-4 ml-1.5 border-l space-y-0.5 mt-0.5 ${
                    isLight ? 'border-slate-200' : 'border-[#262c35]'
                  }`}
                >
                  {fields.map((field) => {
                    const selected = isSelected(section, field);
                    return (
                      <div
                        key={field.name}
                        onClick={() => onSelectField({ type: 'toml', sectionId: section.id, fieldName: field.name })}
                        title={field.description}
                        className={`flex items-center justify-between py-0.5 px-1.5 rounded cursor-pointer transition-colors ${
                          selected
                            ? isLight
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-amber-500/15 text-amber-300'
                            : isLight
                              ? 'hover:bg-slate-200 text-slate-800'
                              : 'hover:bg-[#232933] text-[#bcc8d8]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 truncate">
                          <KeyRound className="w-3 h-3 text-amber-500/80 shrink-0" />
                          <span className="truncate">{field.name}</span>
                          {field.required && (
                            <span
                              title="Required: the bundle is refused without it"
                              className={`text-[9px] font-sans px-1 rounded border shrink-0 ${
                                isLight
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                              }`}
                            >
                              req
                            </span>
                          )}
                        </div>
                        <span
                          className={`text-[10px] font-sans px-1 rounded border shrink-0 ml-1 ${
                            isLight
                              ? 'bg-slate-100 text-slate-600 border-slate-300'
                              : 'bg-[#1a1e24] text-[#637285] border-[#2b323c]'
                          }`}
                        >
                          {field.kind}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {searching && totalFields === 0 && (
          <div className={`px-2 py-3 text-center font-sans ${isLight ? 'text-slate-500' : 'text-[#6c7889]'}`}>
            No key matches “{searchTerm}”.
          </div>
        )}

        {/* Existing Mods, kept from the API tree so the manifest can be
            checked against the packs installed alongside it. */}
        <div className="pt-1">
          <div
            onClick={() => toggle('mods')}
            className={`flex items-center gap-1.5 py-1 px-1.5 rounded cursor-pointer font-semibold transition-colors ${
              isLight
                ? 'hover:bg-slate-200 text-slate-700 hover:text-slate-900'
                : 'hover:bg-[#222730] text-[#8fa0b5] hover:text-[#d3e0f0]'
            }`}
          >
            {isOpen('mods') || searching ? (
              <ChevronDown className="w-3.5 h-3.5 text-[#67778b]" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 text-[#67778b]" />
            )}
            <FolderOpen className="w-3.5 h-3.5 text-amber-500" />
            <span>Existing Mods ({filteredMods.length})</span>
          </div>

          {(isOpen('mods') || searching) && (
            <div
              className={`pl-4 ml-1.5 border-l space-y-0.5 mt-0.5 ${
                isLight ? 'border-slate-200' : 'border-[#262c35]'
              }`}
            >
              {filteredMods.map((mod, modIdx) => {
                const mine = workspaceId != null && mod.id === workspaceId;
                return (
                  <div
                    key={`toml_mod_${mod.id}_${modIdx}`}
                    onClick={() => onSelectMod?.(mod)}
                    title={mine ? `${mod.id}: the manifest you have open` : mod.id}
                    className={`flex items-center justify-between py-0.5 px-1.5 rounded cursor-pointer transition-colors ${
                      mine
                        ? isLight
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-emerald-500/15 text-emerald-300'
                        : isLight
                          ? 'hover:bg-slate-200 text-slate-800'
                          : 'hover:bg-[#232933] text-[#bcc8d8]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      <Folder className="w-3 h-3 text-amber-500/80 shrink-0" />
                      <span className="truncate">{mod.name}</span>
                    </div>
                    <span
                      className={`text-[10px] font-sans px-1 rounded border shrink-0 ml-1 ${
                        isLight
                          ? 'bg-slate-100 text-slate-600 border-slate-300'
                          : 'bg-[#1a1e24] text-[#637285] border-[#2b323c]'
                      }`}
                    >
                      {mine ? 'this one' : mod.replacesSlot || 'mod'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/** Exported for the App's active-file check, so both agree on one rule. */
export { isManifestPath };

export const TomlTree = TomlTreeInner;



