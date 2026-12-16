## 2. Accepted key names and reserved keys

Transcribed from `game::key_sync::parse_key_name` and `is_allowed_vk`
(`crates/game/src/key_sync.rs`) at engine commit `082ed1e3` — the same parser
`wa.keys.watch` and `mod.toml`'s `[[components.keys]] default` use. Names are
trimmed and matched ASCII-case-insensitively.

**This is the source of truth for `src/data/keysyncKeys.ts`**, which is pinned by
`src/services/__tests__/keysyncKeys.test.ts`. If the engine parser changes, this
table changes first, then the module, then the test.

Codes are Win32 virtual-key codes, written `0xNN` below.

| VK | Accepted names |
|---|---|
| `0x04` | `mb3`, `middle`, `mbutton` |
| `0x05` | `mb4`, `xbutton1` |
| `0x06` | `mb5`, `xbutton2` |
| `0x08` | `backspace`, `back` |
| `0x09` | `tab` |
| `0x0D` | `enter`, `return` |
| `0x10` | `shift` |
| `0x11` | `ctrl`, `control` |
| `0x12` | `alt`, `menu` |
| `0x13` | `pause` |
| `0x14` | `capslock`, `caps` |
| `0x1B` | `esc`, `escape` — **reserved**, parses but is refused |
| `0x20` | `space`, `spacebar` |
| `0x21` | `pageup`, `pgup`, `prior` |
| `0x22` | `pagedown`, `pgdn`, `next` |
| `0x23` | `end` |
| `0x24` | `home` |
| `0x25` | `left` |
| `0x26` | `up` |
| `0x27` | `right` |
| `0x28` | `down` |
| `0x2D` | `insert`, `ins` |
| `0x2E` | `delete`, `del` |
| `0x30`–`0x39` | `0`–`9` (the top-row digit keys) |
| `0x41`–`0x5A` | `a`–`z` (and `A`–`Z`) |
| `0x60`–`0x69` | `numpad0`–`numpad9`, also `num0`–`num9` |
| `0x6A` | `numpad*`, `num*`, `multiply` |
| `0x6B` | `numpad+`, `num+`, `add` |
| `0x6D` | `numpad-`, `num-`, `subtract` |
| `0x6E` | `numpad.`, `num.`, `decimal` |
| `0x6F` | `numpad/`, `num/`, `divide` |
| `0x70`–`0x87` | `f1`–`f24` |
| `0x90` | `numlock` |
| `0x91` | `scrolllock`, `scroll` |
| `0xA0` | `lshift` |
| `0xA1` | `rshift` |
| `0xA2` | `lctrl`, `lcontrol` |
| `0xA3` | `rctrl`, `rcontrol` |
| `0xA4` | `lalt`, `lmenu` |
| `0xA5` | `ralt`, `rmenu` |
| `0xBA` | `semicolon`, `;` |
| `0xBB` | `plus`, `equals`, `=` |
| `0xBC` | `comma`, `,` |
| `0xBD` | `minus`, `-` |
| `0xBE` | `period`, `.` |
| `0xBF` | `slash`, `/` |
| `0xC0` | `grave`, `tilde`, `` ` `` |
| `0xDB` | `lbracket`, `[` |
| `0xDC` | `backslash`, `\` |
| `0xDD` | `rbracket`, `]` |
| `0xDE` | `quote`, `'` |

Every other code `0x00`–`0xFF` is **raw-only**: it has no name, but a VK code
is accepted for it when it is not reserved.

### Codes

A key may also be given by code, as

- an integer `0..=255` (Lua: `0x45`, `69`; TOML `default = 0x4B` or
  `default = 75`), or
- in Lua, a whole-number float in `0.0..=255.0` (`wa.keys.watch(0x45.0)`), or
- a **string** of one of these forms (all accepted by both `wa.keys` and
  `mod.toml default`):
  - `"0x2C"` / `"0X2C"` — hex, 1–2 digits, value `<= 0xFF`;
  - `"#75"`, `"#5"`, `"#0"` — decimal, prefixed with `#`.

**A single digit is a key; two or more digits are a code.** The engine reads a
one-character alphabetical string as a letter and a one-character digit as that
top-row key, *then* an all-digit string of two or more characters as a decimal
code, *before* consulting any name. So:

| String | Means |
|---|---|
| `"0"`–`"9"` | key `0`–`9` (`0x30`–`0x39`) |
| `"75"` | decimal code 75 = `0x4B` |
| `"16"` | decimal code 16 = `0x10` = `shift` |
| `"007"` | decimal code 7 = `0x07` (unused) |
| `"255"` | decimal 255 = `0xFF` |
| `"256"` | no key at all (`u8` overflow, `None`) |

Verified by running `parse_key_name` at `082ed1e3`: `"75"` -> `75`,
`"16"` -> `16`, `"123"` -> `123`, `"007"` -> `7`, `"256"` -> `None`.

Practical consequences for an editor and for pack authors:

- `"75"` is **not** the 7 and 5 keys, and `"16"` is **not** the 1 and 6 keys;
  they are Shift (`0x10`) and F10 (`0x75`). Use `"f10"` for the F key.
- Numeric key names never win over the code. `"0"` is the 0 key because it is a
  single character, but there is no number-named key longer than one digit.
- `"0x"`/`"#"` with no digits, or out-of-range hex, is `None` (a bad name).
- An editor should still present decimal codes as `"#75"` or as an integer,
  because `"16"` reading as Shift is exactly the trap a name list invites.

### Reserved and refused (by name and by code)

Exactly `is_allowed_vk`'s set — `{0x00, 0x01, 0x02, 0x03, 0x1B, 0x2C, 0x5B, 0x5C,
0x5F}`:

- `0x00` — no key
- `0x01`, `0x02`, `0x03` — the primary mouse buttons (carried by pointer sync)
- `0x1B` — `VK_ESCAPE` (so `"esc"` / `"escape"` parses but is refused)
- `0x2C` — `VK_SNAPSHOT` (Print Screen)
- `0x5B`, `0x5C` — `VK_LWIN`, `VK_RWIN`
- `0x5F` — `VK_SLEEP`

`MB3` is `0x04` and is allowed; only the primary mouse buttons are carried by
pointer sync and refused.

### Not errors, but silent

With `wkRemapKeys.dll` loaded, a physical key `RemapKeys.ini` claims is still
watchable — `wa.keys.watch` succeeds — but reads `false` for the whole match
(section 2.1 of `keysync.md`). Generic-modifier claims expand to both sides. In
`RemapKeys.ini`, `;` starts a comment and `#` is the decimal VK prefix.
