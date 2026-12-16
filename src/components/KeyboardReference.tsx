// The keyboard reference.
//
// RENAMED, AND DELIBERATELY SO. This was "Keycode Reference & Tester" and it was
// lying. It showed Windows Virtual-Key codes (VK_LEFT 0x25, VK_SPACE 0x20) as if a
// pack could use them, when `wa.world.keys()` returns fifteen plain values and a
// pack never saw a code. The old table also listed F1-F10, Enter, Backspace and
// Tab as if they were readable, and none of them were -- `poll_keys()` never polls
// those keys at all.
//
// Then KeySync landed on `next-dll` and reopened the question: `wa.keys` DOES take
// virtual-key codes 0..255. So this dialog now documents both tables and keeps
// them apart, because confusing them is exactly the mistake it once made:
//
//   wa.world.keys()  the fixed fifteen-field stock table, no codes at all.
//   wa.keys          any code 0x00..0xFF, declared once with wa.keys.watch(),
//                    and in turn read from install(ctx) via ctx.key().
//
// The live tester belongs to the stock table only. `wa.keys` is the active turn's
// synchronized state, not this browser window's keyboard, so a highlight here
// could not honestly claim to mirror it.
import React, { useMemo, useState, useEffect } from 'react';
import { X, Keyboard, Copy, Check, CircleHelp, Search } from 'lucide-react';
import {
  WORM_KEYS,
  KEYS_NOT_AVAILABLE,
  fieldForEventCode,
  digitForEventCode,
  prettyKeyName,
} from '../data/wormKeys';
import {
  KEYSYNC_VKS,
  KEYSYNC_GROUP_LABELS,
  type KeysyncVk,
} from '../data/keysyncKeys';

interface KeyboardReferenceProps {
  isOpen: boolean;
  onClose: () => void;
  onInsertCode: (snippet: string) => void;
}

/** What the last press set. `field` is null for a key WormBench does not read. */
interface Pressed {
  /** The physical key, as the OS names it ("KeyQ"). Shown only for the label. */
  eventCode: string;
  field: string | null;
  /** For `digit`, the number it would read as. */
  digit: number | null;
  /** True when the press was NOT one of the keys the engine polls. */
  unmapped: boolean;
}

type View = 'stock' | 'keysync';

const hex = (vk: number) => `0x${vk.toString(16).toUpperCase().padStart(2, '0')}`;

/** A key's snippet: a name when it has one, the code when it does not. */
const literalFor = (entry: KeysyncVk): string => {
  const name = entry.names[0];
  if (!name) return hex(entry.vk);
  // A bare decimal string longer than one digit is a CODE to the engine, never a
  // name, so a name that is all digits has to be quoted as one character or not
  // at all. Only the top-row digits are single characters, so this is safe, but
  // spell it out rather than trusting a rule from memory.
  if (/^\d+$/.test(name) && name.length > 1) return hex(entry.vk);
  return `"${name}"`;
};

export const KeyboardReference: React.FC<KeyboardReferenceProps> = ({
  isOpen,
  onClose,
  onInsertCode,
}) => {
  const [view, setView] = useState<View>('stock');
  const [pressed, setPressed] = useState<Pressed | null>(null);
  const [copied, setCopied] = useState<'stock' | 'keysync' | null>(null);
  // Which rows to highlight. Held rather than a single key so that pressing two
  // keys at once (Space + Shift, say) lights both, which is the normal way to
  // play and would otherwise look broken.
  const [held, setHeld] = useState<Record<string, boolean>>({});

  // The KeySync view: which code is selected, and the filter.
  const [selectedVk, setSelectedVk] = useState<number>(0x51);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setPressed(null);
      setHeld({});
      setQuery('');
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      // The dialog is not a game: swallow the key so Space does not scroll and
      // Ctrl+S does not save. Previously this called preventDefault() on every
      // key including Escape's siblings, which broke Escape on some layouts.
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      // Do not eat typing in the filter box.
      if (e.target instanceof HTMLInputElement) return;
      e.preventDefault();

      const field = fieldForEventCode(e.code);
      const digit = digitForEventCode(e.code);
      setPressed({ eventCode: e.code, field, digit, unmapped: field === null });
      if (field) setHeld((prev) => ({ ...prev, [field]: true }));
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const field = fieldForEventCode(e.code);
      if (field) setHeld((prev) => ({ ...prev, [field]: false }));
    };

    // A key held while the dialog is closed never gets a keyup, so it would stay
    // stuck lit forever. Clearing on blur is the fix; without it the panel lies.
    const handleBlur = () => setHeld({});

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const insertStockSnippet = () => {
    const field = pressed?.field;
    if (!field) return;
    // Only ever insert something the engine really returns. `digit` is a value,
    // so the snippet compares against a number rather than testing truthiness --
    // which is the exact mistake its own note warns about.
    const snippet =
      field === 'digit'
        ? `-- Which number key is held (nil when none)\nlocal n = wa.world.keys().digit\nprint(n)\n`
        : `-- Is "${field}" held right now?\nlocal held = wa.world.keys().${field}\nif held then\n  -- ...\nend\n`;
    onInsertCode(snippet);
    setCopied('stock');
    setTimeout(() => setCopied(null), 1500);
  };

  const insertKeysyncSnippet = () => {
    const entry = KEYSYNC_VKS[selectedVk];
    if (!entry || !entry.allowed) return;
    const literal = literalFor(entry);
    // Watch first, read later, and say where each belongs: watch is load-time
    // only, and moving it into a frame callback is the error the engine raises.
    const snippet = `wa.keys.watch(${literal})

-- In a simulation callback:
if wa.keys.pressed(${literal}) then
  -- ...
end
`;
    onInsertCode(snippet);
    setCopied('keysync');
    setTimeout(() => setCopied(null), 1500);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return KEYSYNC_VKS;
    return KEYSYNC_VKS.filter((entry) => {
      if (hex(entry.vk).toLowerCase().startsWith(q)) return true;
      if (String(entry.vk).startsWith(q)) return true;
      if (entry.names.some((name) => name.includes(q))) return true;
      if (q.length > 1 && entry.reservedReason?.toLowerCase().includes(q)) return true;
      return false;
    });
  }, [query]);

  // 16 rows of 16 codes: the grid the filter narrows.
  const gridRows = useMemo(() => {
    const rows = new Map<number, KeysyncVk[]>();
    for (const entry of filtered) {
      const high = entry.vk >> 4;
      const list = rows.get(high) ?? [];
      list.push(entry);
      rows.set(high, list);
    }
    return [...rows.entries()].sort(([a], [b]) => a - b);
  }, [filtered]);

  const selected = KEYSYNC_VKS[selectedVk];

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#171b21] border border-[#2e3744] rounded-lg max-w-3xl w-full flex flex-col max-h-[88vh] shadow-2xl overflow-hidden text-xs">
        {/* Header */}
        <div className="p-3 bg-[#1d222b] border-b border-[#2b3340] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-amber-400" />
            <span className="font-semibold text-sm text-[#e4edf7]">Keyboard Reference</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded text-[#8192a6] hover:text-[#e4edf7] hover:bg-[#2b3340]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Two tables, deliberately not one. */}
        <div className="px-3 py-2 bg-[#151a21] border-b border-[#2b3340] flex gap-1.5">
          {(
            [
              ['stock', 'wa.world.keys()', 'fifteen stock fields'],
              ['keysync', 'wa.keys', 'the full keyboard'],
            ] as [View, string, string][]
          ).map(([id, label, hint]) => (
            <button
              key={id}
              onClick={() => setView(id)}
              title={hint}
              className={`px-3 py-1.5 rounded border font-mono text-[11.5px] transition-colors ${
                view === id
                  ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                  : 'bg-[#1d222b] border-[#2b3340] text-[#8192a6] hover:text-[#cfd9e5]'
              }`}
            >
              {label}
            </button>
          ))}
          <span className="ml-auto self-center font-sans text-[10.5px] text-[#5d6b7c]">
            {view === 'stock'
              ? 'Fixed fields, no key codes: read this machine and every peer alike.'
              : 'Any virtual-key code: you choose, the engine synchronizes.'}
          </span>
        </div>

        {view === 'stock' ? (
          <>
            {/* Live panel -- the only interactive part. It answers "what does
                pressing this do", which is the question this dialog should have
                been asking. */}
            <div className="px-3 py-2.5 bg-[#1a1f28] border-b border-[#2b3340] flex sm:flex-row items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-[#8899ac] font-medium text-xs">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      pressed && !pressed.unmapped ? 'bg-emerald-400' : 'bg-[#3d4854]'
                    }`}
                  />
                  <span>Press a key to see what it does</span>
                </div>
                {pressed ? (
                  pressed.unmapped ? (
                    <div className="font-mono text-[11.5px] mt-1 text-amber-300">
                      <b>{prettyKeyName(pressed.eventCode)}</b> is not one of the keys
                      WormBench reads. Nothing in wa.world.keys() will change. It may
                      still be watchable by key code: see the wa.keys view.
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 font-mono mt-1 text-sm flex-wrap">
                      <span className="px-2 py-1 rounded bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30">
                        {prettyKeyName(pressed.eventCode)}
                      </span>
                      <span className="text-[#a4b5c7]">
                        sets{' '}
                        <b className="text-emerald-300">
                          k.{pressed.field} = {pressed.digit ?? 'true'}
                        </b>
                      </span>
                    </div>
                  )
                ) : (
                  <div className="text-[#566577] italic font-mono text-[11px] mt-1">
                    Try Space, W, Shift, Q, the arrow keys, or a number.
                  </div>
                )}
              </div>

              {pressed && !pressed.unmapped && (
                <button
                  onClick={insertStockSnippet}
                  className="px-3 py-1.5 bg-[#262e3b] hover:bg-[#323d4e] text-amber-300 rounded border border-amber-500/30 flex items-center gap-1.5 text-xs font-medium whitespace-nowrap"
                >
                  {copied === 'stock' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>Insert Snippet</span>
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-3">
              <table className="w-full text-left font-mono text-[11px] border-collapse">
                <thead>
                  <tr className="border-b border-[#2a323e] text-[#6f8095] text-[10.5px] uppercase font-sans">
                    <th className="pb-2">keys() field</th>
                    <th className="pb-2">What it does</th>
                    <th className="pb-2">Press</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e242d] text-[#cfd9e5]">
                  {WORM_KEYS.map((k) => {
                    // An alias row (sprint, pre-0.9.1) shares its bit with the
                    // current name, so pressing Shift lights both rows. One bit,
                    // two spellings: showing only one would misrepresent the table.
                    const on = !!held[k.field] || (k.aliasOf ? !!held[k.aliasOf] : false);
                    return (
                      <tr
                        key={k.field}
                        className={`transition-colors ${
                          on ? 'bg-emerald-500/15' : 'hover:bg-[#1f242d]'
                        }`}
                      >
                        <td className="py-1.5 font-medium">
                          <span className="text-emerald-300">{k.field}</span>
                          {on && (
                            <span className="ml-2 text-[10px] text-emerald-400 font-sans">
                              held
                            </span>
                          )}
                          <span className="ml-2 text-[10px] text-[#5d6b7c] font-sans">
                            {k.numeric ? '0-9 or nil' : 'true / false'}
                          </span>
                        </td>
                        <td className="py-1.5 font-sans text-[11px] text-[#a8b8c9]">
                          {k.action}
                          {k.note && (
                            <span className="block text-[10px] text-[#6f8095] mt-0.5 max-w-[260px]">
                              {k.note}
                            </span>
                          )}
                        </td>
                        <td className="py-1.5">
                          <span className="flex flex-wrap gap-1">
                            {k.keys.map((key) => (
                              <kbd
                                key={key}
                                className={`px-1.5 py-0.5 rounded border text-[10px] ${
                                  on
                                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                                    : 'bg-[#1f242d] border-[#2e3745] text-[#8fa0b3]'
                                }`}
                              >
                                {key}
                              </kbd>
                            ))}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* What is NOT there. Stating the gaps is the point: the old table
                  listed F1-F10 and Enter as if they were readable, and they are
                  not. KeySync did not change that for wa.world.keys(). */}
              <div className="mt-4 rounded-lg border border-[#2a323e] bg-[#151a21] p-3">
                <div className="flex items-center gap-1.5 text-[#8fa0b3] font-sans text-[11px] font-semibold mb-2">
                  <CircleHelp className="w-3.5 h-3.5 text-amber-500" />
                  <span>Not available through wa.world.keys()</span>
                </div>
                <div className="space-y-1">
                  {KEYS_NOT_AVAILABLE.map((row) => (
                    <div key={row.keys} className="flex flex-col sm:flex-row gap-1 sm:gap-3">
                      <span className="font-mono text-[11px] text-[#c9a227] w-32 shrink-0">
                        {row.keys}
                      </span>
                      <span className="font-sans text-[11px] text-[#7c8e9f]">
                        {row.actually}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <p className="mt-3 font-sans text-[10.5px] leading-relaxed text-[#6f8095]">
                <span className="font-mono">wa.world.keys()</span> returns these fifteen
                values and nothing else: no key codes here. Every field is sampled once
                per frame and locked for that frame, so two reads in the same frame
                always agree. For anything outside the table, watch the key with{' '}
                <span className="font-mono">wa.keys</span> in the other view; for input a
                player may want to rebind, declare a{' '}
                <span className="font-mono">[[components.keys]]</span> action and read{' '}
                <span className="font-mono">ctx.key</span>.
              </p>
            </div>
          </>
        ) : (
          <>
            {/* Filter. 256 codes is a reference, not a scroll. */}
            <div className="px-3 py-2 bg-[#1a1f28] border-b border-[#2b3340] flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 absolute left-2 top-1.5 text-[#6c7889]" />
                <input
                  type="text"
                  placeholder="Filter by name, alias or code (0x4b, 75, shift, f13)"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="w-full pl-7 pr-2 py-1 rounded text-xs border bg-[#1f242c] text-[#e0e6ed] border-[#2e3540] placeholder-[#586271] focus:outline-none focus:border-amber-500"
                />
              </div>
              <span className="font-sans text-[10.5px] text-[#5d6b7c] whitespace-nowrap">
                {filtered.length} of 256
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-3 grid grid-cols-1 md:grid-cols-[1fr_240px] gap-3 content-start">
              {/* The 16x16 grid, grouped by high nibble so a range reads at once. */}
              <div className="space-y-1.5">
                {gridRows.map(([high, entries]) => (
                  <div key={high}>
                    <div className="font-sans text-[10px] uppercase text-[#5d6b7c] mb-0.5">
                      {hex(high << 4)} - {hex((high << 4) | 0xf)} ·{' '}
                      {KEYSYNC_GROUP_LABELS[high]}
                    </div>
                    <div className="grid grid-cols-16 gap-[2px]">
                      {entries.map((entry) => {
                        const isSelected = entry.vk === selectedVk;
                        const label = entry.names[0];
                        return (
                          <button
                            key={entry.vk}
                            onClick={() => setSelectedVk(entry.vk)}
                            title={`${hex(entry.vk)} (${entry.vk})${label ? ` ${label}` : ''}${
                              entry.reservedReason ? ` — ${entry.reservedReason}` : ''
                            }`}
                            className={`h-6 rounded border font-mono text-[9.5px] leading-none flex items-center justify-center ${
                              isSelected
                                ? 'bg-amber-500/30 border-amber-400 text-amber-200'
                                : !entry.allowed
                                ? 'bg-[#1b1f26] border-[#282e37] text-[#4a535f]'
                                : label
                                ? 'bg-[#242c38] border-[#33404f] text-[#cfd9e5] hover:bg-[#2e3948]'
                                : 'bg-[#1b2029] border-[#262c35] text-[#5f6b7a] hover:bg-[#242b35]'
                            }`}
                          >
                            {hex(entry.vk).slice(2)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                {filtered.length === 0 && (
                  <div className="text-[#6f8095] italic font-sans">No key matches that.</div>
                )}
              </div>

              {/* Detail pane. */}
              <div className="rounded-lg border border-[#2a323e] bg-[#151a21] p-3 space-y-2 self-start">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-sm text-amber-300">{hex(selected?.vk ?? 0)}</span>
                  <span className="font-mono text-[10.5px] text-[#6f8095]">
                    decimal {selected?.vk ?? 0}
                  </span>
                </div>
                {selected?.names.length ? (
                  <div className="flex flex-wrap gap-1">
                    {selected.names.map((name) => (
                      <kbd
                        key={name}
                        className="px-1.5 py-0.5 rounded border bg-[#1f242d] border-[#2e3745] text-[#cfd9e5] text-[10px]"
                      >
                        {name}
                      </kbd>
                    ))}
                  </div>
                ) : (
                  <div className="font-sans text-[11px] text-[#7c8e9f]">
                    No name: this code is reachable only as a number or{' '}
                    <span className="font-mono">{hex(selected?.vk ?? 0)}</span>.
                  </div>
                )}

                {selected && !selected.allowed ? (
                  <div className="rounded border border-amber-500/30 bg-amber-500/10 p-2 font-sans text-[11px] text-amber-300">
                    Reserved. {selected.reservedReason}
                  </div>
                ) : (
                  <div className="font-sans text-[11px] text-[#7c8e9f]">
                    Watchable with <span className="font-mono">wa.keys.watch</span>, also as
                    a manifest <span className="font-mono">default</span>.
                  </div>
                )}

                <button
                  onClick={insertKeysyncSnippet}
                  disabled={!selected?.allowed}
                  className={`w-full px-3 py-1.5 rounded border flex items-center justify-center gap-1.5 text-xs font-medium ${
                    selected?.allowed
                      ? 'bg-[#262e3b] hover:bg-[#323d4e] text-amber-300 border-amber-500/30'
                      : 'bg-[#1b1f26] text-[#4a535f] border-[#282e37] cursor-not-allowed'
                  }`}
                >
                  {copied === 'keysync' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{selected?.allowed ? 'Insert Snippet' : 'Reserved'}</span>
                </button>

                <div className="font-sans text-[10.5px] leading-relaxed text-[#6f8095] border-t border-[#252b35] pt-2 space-y-1.5">
                  <p>
                    <span className="font-mono">wa.keys</span> is the active turn's
                    synchronized state, not this window's keyboard, so the live tester in
                    the other view does not mirror it.
                  </p>
                  <p>
                    If <span className="font-mono">wkRemapKeys.dll</span> is loaded and{' '}
                    <span className="font-mono">RemapKeys.ini</span> claims this key,{' '}
                    <span className="font-mono">wa.keys</span> reads it as never held, and{' '}
                    <span className="font-mono">wa.keys.watch</span> does not error.
                  </p>
                  <p>
                    A one-character string is a key, two or more digits are a decimal
                    code: <span className="font-mono">"16"</span> means this code, not the
                    1 and 6 keys. Prefer the number or{' '}
                    <span className="font-mono">"#16"</span>.
                  </p>
                  <p>
                    For input a player may want to rebind, declare{' '}
                    <span className="font-mono">[[components.keys]]</span> and read{' '}
                    <span className="font-mono">ctx.key</span> instead of naming a
                    physical key.
                  </p>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Footer */}
        <div className="p-2.5 bg-[#171b21] border-t border-[#252b35] flex items-center justify-between text-[#687789] text-[11px]">
          <span className="font-sans">
            Example:{' '}
            <span className="font-mono text-amber-500">
              {view === 'stock' || !selected?.allowed
                ? 'local k = wa.world.keys()'
                : `wa.keys.watch(${literalFor(selected)})`}
            </span>
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1 rounded bg-[#252c38] hover:bg-[#313a4a] text-[#cfd9e5] font-sans font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
