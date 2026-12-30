# WormBench Lua verbs

Every `wa` function, handle method, event and data field a pack can use, by area. It replaces the capabilities page.

WormBench 1.1.0 · `api_version = 5` · updated 2026-12-29.

Lua speaks pixels: positions and sizes in pixels, speeds in pixels per frame, with fractions. The engine converts to WA's 16.16 once.

## Contents

- [Weapons](#weapons)
- [Weapon data](#weapon-data)
- [Worms](#worms)
- [Lua actors](#lua-actors)
- [Stock objects, crates and fire](#stock-objects-crates-and-fire)
- [World and land](#world-and-land)
- [Events](#events)
- [Drawing, HUD, sprites and sound](#drawing-hud-sprites-and-sound)
- [Fog of war](#fog-of-war)
- [Rules and utilities](#rules-and-utilities)

## Weapons

Give a placed weapon its record, art and behaviour, read it back, or fire one from a script. A weapon is named by its id (px.javelin, or `stock.bazooka`).

### `wa.weapons.replace`

`wa.weapons.replace{ copy_from, name, missile, ... }`

In a weapon's install: gives the weapon its record, art and behaviour (see [Claim fields](#claim-fields)).

### `wa.weapons.launch`

`wa.weapons.launch{ weapon, owner, x, y, vx, vy, missile, clusters }`

Fires a real WA missile: a placed custom weapon or `stock.<name>`. missile = { ... } and clusters = { ... } change that shot's record fields (fuse, sprite, explosion.power, burst, ...). Since 0.9.8, also a launch-only weapon declared in `mod.toml` (`launches = [...]`) that the profile doesn't place.

Units: position px · speed px/frame · fuse, countdown ms

### `wa.weapons.fire`

`wa.weapons.fire{ weapon, worm, x, y, vx, vy, ... }`

Runs a placed weapon's [`on_fire`](#claim-fields) from a script, by its id. Extra fields reach the handler. No wind-up, no ammo used.

Units: position px · speed px/frame

### `wa.weapons.click`

`wa.weapons.click{ weapon, worm, x, y, vx, vy }`

Runs a placed weapon's [`on_click`](#claim-fields) from a script, by its id.

Units: position px · speed px/frame

### `wa.weapons.fire_bullet`

`wa.weapons.fire_bullet{ weapon, owner, x, y, dx, dy, damage, push_pct, ignore }`

Fires one native hitscan round from a point, as WA's shotgun, handgun, uzi or minigun (weapon = `stock.<name>`, a template). `dx`/`dy` is the direction, `ignore` a list of bodies the round passes through. The owner must be a living worm.

Units: position px

### `wa.weapons.data`

`wa.weapons.data(weapon)`

A weapon's record as the claim's named tables, with fires.as naming its family: a placed weapon's as this round has it, WA's untouched one for a `stock.<name>` not on the panel. Since 0.9.8, also the record of a launch-only weapon (`launches = [...]` in `mod.toml`).

### `wa.weapons.retarget`

`wa.weapons.retarget{ weapon, sprite, cluster_sprite }`

Swaps a placed weapon's flight sprite and cluster sprite (WA sprite names) at runtime. Setup or simulation callbacks only; refused inside `wa.on.draw` and `wa.on.hud`.

### `wa.weapons.visual`

`wa.weapons.visual(weapon)`

A placed weapon's panel symbol { sprite, frame, width, height, kind }, for drawing.

### `wa.weapons.panel_icon`

`wa.weapons.panel_icon(weapon, n)`

Shows icon n in the weapon's panel tile: 0 its [`panel_icon`](#claim-fields), 1 and on its [`panel_icons`](#claim-fields). Only the panel changes, so any callback may call it.

### `wa.weapons.hold_sheet`

`wa.weapons.hold_sheet(weapon, n)`

Draws held sheet n over the worm's aim pose: 0 the hold's sheet, 1 and on its hold.sheets (same frames and placement). Draw only, per weapon, so any callback may call it; as Project X swaps a WormSprite's sprite (the Gravity Gun's claws opening).

Also: `hold.sheets`

### `wa.weapons.set_selectable`

`wa.weapons.set_selectable{ weapon, team, selectable }`

Whether a team (1 to 6) may select a placed weapon, for now: one it may not is greyed on the panel, can't be picked and is skipped by the F-keys, as WA's delayed weapons are, until it may again. Every round starts with all selectable. Simulation callbacks only. Since 0.9.1.

### `wa.panel.layout`

`wa.panel.layout() / wa.panel.set_layout{ [id] = { row, column } }`

Each placed weapon's panel position by id (rows F1..F12 and utility, columns 1..10), and moving them mid-round (simulation only). Only where a weapon shows changes: F-keys and clicks follow at once.

Also: `wa.panel.set_layout`

### `wa.panel.replace`

`wa.panel.replace()`

Keeps WA's own weapon panel shut for the rest of the match, so the pack draws its own in `wa.on.hud`. The right click is the pack's. Any callback. False when this DLL can't take WA's panel away or this machine can't draw a panel; it may differ between machines, so the simulation never depends on it.

### `wa.panel.mouse`

`wa.panel.mouse()`

This machine's cursor on the screen and the clicks since the last HUD frame: `{ x, y, left, right }`. Inside `wa.on.hud` only.

### `wa.panel.capture`

`wa.panel.capture()`

This HUD frame, and until the next, the mouse is the pack's. Only has an effect after `wa.panel.replace()`. Inside `wa.on.hud` only.

### `wa.panel.select`

`wa.panel.select(id)`

Picks the weapon for this machine's turn team, as a click on WA's panel does. Only has an effect after `wa.panel.replace()`. Inside `wa.on.hud` only. Returns whether the pack's pick could be made.

### `wa.panel.close`

`wa.panel.close()`

Shuts WA's own weapon panel on this machine at its next input, with its slide, as a right click on it does. A weapon pick is still only WA's own message, so nothing reaches the other machines. Returns false when this build can't (no input hook, or no panel-close locator in this WA.exe). Inside `wa.on.hud` only.

### `wa.panel.stock`

`wa.panel.stock()`

WA's own panel on this machine's screen this HUD frame, for a pack that draws over it: nil while it is shut, else `{ x, y, w, h, open, opened, cells }` in screen pixels. `x, y, w, h` is the panel as its slide has it this frame; `open` is false while it slides shut; `opened` is the wall-clock seconds since it last began to open. Each cell is `{ weapon = id, x, y, size = 24 }`. Inside `wa.on.hud` only; presentation only, nothing synchronized.

### `wa.weapons.notify_grant`

`wa.weapons.notify_grant{ worm, items, x, y }`

Reports weapons a script granted directly, as a `weapon_grant` event.

Units: position px

### Claim fields

Fields read by replace. Record: `copy_from` (`stock.<name>`, copied at the stock weapon's default Power: a higher scheme Power or Upgraded switch doesn't change the copy) or wep (a .wep file), and the record as named tables: fires, handling, missile, clusters, mine, gun, strike, `jet_pack`, `armageddon` (Armageddon's meteors, an offset missile body); raw = { `[offset]` = value } for a field without a name. Behaviour: `on_fire`, `on_click`, `on_select`, `on_explode`, `on_place`, `on_proximity`, `eat_fire`, `click_finish`, click (since 0.9.9: "homing", the cursor on selection, the click marks the target and Space fires, whatever the record; the `on_fire` event gets target = { x, y }), `fire_repeat`, `stock_fire_choice`, `is_weapon`. A claim's on_fire, on_click, on_explode, on_place and on_proximity are a function (or `{ on = function }`) that spawns with `wa.actors.spawn`; a declarative `spawn = { ... }`, the claim's `actor = "drop"` and a weapon claim's `airborne` are errors in 1.0 (airborne is weapon data: `weapon.defaults = { airborne = true }`). Art and sound: name, `panel_icon`, `panel_icons`, icon, `hold_as` (a `stock.<name>` whose held pose the worm takes, for a record whose missile sprite hides its round), sprites, `sprite_overrides`, sounds, hold, `worm_sprites`, `worm_sprites_animate`, `worm_sprites_toggle` (`key = "plus_key"`, optional `off_key = "minus_key"` so + turns it on and - off, and `worm_sprites = {}` to share a mode with no sheets), `worm_sprites_team_tint`, `cluster_sprite`, `cluster_homing_sprite`, `cluster_homing`; params for drawing (`gpu_prefix`, layer, depth, `worm_art`: the sheets of sprites a Lua actor draws in the worm's place, the worm in them, which glow with it, see [`a:gfx`](#agfx)). `missile.collision_shape` (and an armageddon meteor's) is 1 to 41, the outlines WA loads (`2` is a mine's, `3` a worm's); anything else is an error, by name, in `raw`, in a `.wep` and in `wa.weapons.launch`. `clusters.bit.sprite_count` must be at least 1 when the weapon bursts into clusters (`0` is allowed otherwise). A `raw` write is checked for its offset, fire type, collision shape and, with `burst = "clusters"`, sprite count; any other wrong value can crash the game. A strike's `strike.munition` is `"mines"` or `"missiles"`, or `1` for the cut Worm Strike (which ignores the body from +0x50 on). Mine fields (`mine.*`) belong to a mines strike and missile/cluster fields (`missile.*`, `clusters.*`) to a missiles strike, shifted by the strike's body; fields for a munition the strike doesn't drop are ignored with one log warning per weapon (1.0.0 replays still write them as that DLL did).

Also: `wep`, `copy_from`, `fires`, `handling`, `missile`, `clusters`, `mine`, `gun`, `strike`, `jet_pack`, `armageddon`, `raw`, `params`, `on_fire`, `on_click`, `on_select`, `on_explode`, `on_place`, `on_proximity`, `eat_fire`, `click_finish`, `click`, `fire_repeat`, `stock_fire_choice`, `is_weapon`, `name`, `panel_icon`, `panel_icons`, `hold_as`, `sprite_overrides`, `sounds`, `hold`, `worm_sprites`, `worm_sprites_animate`, `worm_sprites_toggle`, `worm_sprites_team_tint`, `worm_art`, `cluster_sprite`, `cluster_homing_sprite`, `cluster_homing`

### `missile.trail.sprite`

`missile = { trail = { sprite = "sprites/my_trail.png" } }`

A weapon's own native trail image, loaded with the claim and scoped to that weapon; it does not replace the stock trail sprite for anything else. An installation declaration, not something [`wa.weapons.launch`](#waweaponslaunch) loads mid-match.

Also: `trail.sprite`

### `on_fire` / `on_click` events

An [`on_fire`](#claim-fields) handler gets fire.x, fire.y, fire.vx, fire.vy, fire.weapon (its id), fire.worm, fire.power (charge 0 to 1) and fire.airborne. An [`on_click`](#claim-fields) handler gets click.x, click.y, click.sky, click.vx, click.vy, click.weapon and click.worm.

Units: position px · speed px/frame · power 0–1

Also: `fire.x`, `fire.y`, `fire.vx`, `fire.vy`, `fire.weapon`, `fire.worm`, `fire.power`, `fire.airborne`, `click.x`, `click.y`, `click.sky`, `click.vx`, `click.vy`, `click.weapon`, `click.worm`, `ev.vx`, `ev.vy`

### `on_explode` event

An [`on_explode`](#claim-fields) handler gets the explosion's `ev.x`, `ev.y`, `ev.vx`, `ev.vy`, and `ev.is_bit` (post-1.0): true when the missile that exploded was a cluster bit, false for a primary round, nil for a non-missile emit (a mine's explosion).

Also: `ev.is_bit`

## Weapon data

What a weapon declares in its defaults and a profile's `weapon_settings` override, field by field; the weapon's install reads it as ctx.data. WA's own weapons answer as WA does where a field is left out.

### `data.ammo`

`ammo = { round_start, turn_start = { amount, mode }, crate_collect, stockpiling }`

Ammo at round start, given each turn (add or replace), from a crate, and between rounds (off, on, anti). -1 is infinite.

Also: `ammo`, `round_start`, `turn_start`, `stockpiling`

### `data.delay`

`delay = n`

Turns before the weapon can be used.

Units: turns

Also: `delay`

### `data.crate`

`crate = { chance_pct, type }`

Its weight in WA's crate draw, and which crates it comes in (weapon, utility, super).

Also: `crate`, `chance_pct`

### `data.after_use`

`after_use = "end" | "retreat" | "continue"`

What the turn does once the weapon is used: ends at once (as WA's Teleport), ends after the retreat time, or goes on.

Also: `after_use`

### `data.shots`

`shots = n`

Shots per use, 1 to 9; mid-air each fire press fires the next. The Ninja Rope's are its own: 1 to 127 rope shots per use, or -1 unlimited.

Also: `shots`

### `data.rope_length`

`rope_length = 400`

The Ninja Rope's maximum length in pixels, up to 1071: how far its shot reaches and how far it pays out while hanging. Unset, the rope's scheme power gives it, with its shots and angle: power 0 one shot of 294 px within 45°, 1 two of 336 within 45°, 2 two of 378 within 90°, 3 four of 420 within 90°, more unlimited of 462 within 90°. Up to 0.9.9 the length was read as half its pixels: double an older value.

Units: px

Also: `rope_length`

### `data.rope_angle`

`rope_angle = 45`

How far from straight up the Ninja Rope aims: `45`, `90` or `144` degrees. Unset, the rope's scheme power gives it (Intermediate's 90).

Units: degrees

Also: `rope_angle`

### `data.mid_air`

`mid_air = true | false`

Whether it fires on the rope, bungee, parachute or jet pack.

Also: `mid_air`

### `data.airborne`

`airborne = true | false`

Whether it fires while the worm jumps or falls.

Also: `airborne`

### `data.auto_use`

`auto_use = true | false`

A utility: switched on by itself at turn start, or on a pickup while it is off, up to its `uses_per_turn`, the rest as its `extra_pickups` says; false keeps it to use by hand.

Also: `auto_use`

### `data.uses_per_turn`

`uses_per_turn = 1 | ... | 255 | "unlimited"`

An instant utility that stacks: how many units one turn may use, by itself or by hand; a use past it is refused and the unit stays. WA's Double Time takes it as its stack limit. Declaring it makes the loader offer it (+N Seconds does). Since 0.9.82.

Also: `uses_per_turn`

### `data.extra_pickups`

`extra_pickups = "keep" | "discard"`

An instant utility with Auto-Use: what becomes of units past the turn's uses, banked for later turns or dropped. Units already held and infinite ammo are never dropped. WA's own four default to `discard`, as without Conserve Instant Utilities, which WormBench fixes. Since 0.9.82.

Also: `extra_pickups`

### `data.retreat_collect`

`retreat_collect = "activate" | "keep" | "discard"`

An instant utility with Auto-Use: a pickup during retreat is used at once, saved for the team's next turn, or dropped. A Lua utility handles it in its own `weapon_grant` callback, as +N Seconds does. Declaring it makes the loader treat the weapon as an instant utility and offer it with `extra_pickups`. WA's own four default to `activate`, as WA uses a pickup during the team's own retreat at once. Since 0.9.82.

Also: `retreat_collect`

### `data.placement_collect`

`placement_collect = "activate" | "keep"`

One of WA's four instant utilities with Auto-Use: a pickup during manual placement is used at once, through WA's own Expedite Instant Utilities step (a Crate Spy shows the crates to the worms still to be placed), or kept for the team's first turn. WA uses no instant utility before every worm is placed. Defaults to `keep`, as WA's Expedite off; a `.wsc` with Expedite on imports as `activate`. Since 0.9.82.

Also: `placement_collect`

### `data.placement`

`placement = "girder" | "girder_pack"`

Placed as WA places its girders: the cursor shows the girder, the arrow keys turn it, a click places one where WA allows.

Also: `placement`

### `data.placement_range`

`placement_range = 300`

While the worm aims it, WA's cursor is held within this many pixels of the worm, as Project X's girder restrictor holds Highlander's girders. A weapon's own option may set it: an int option with data = true is the weapon data field of its key.

Units: px

Also: `placement_range`

### `data.cursor_sprite`

`cursor_sprite = "<WA sprite>"`

One of WA's sprites drawn at the cursor while aiming, as WA draws the worm where its Teleport would land.

Also: `cursor_sprite`

### `data.cursor`

`cursor = { flip = true, dy = 20 }`

WA's team cursor while the weapon aims: drawn upside down and dy pixels lower, for this weapon only, as Project X's Submarine Attack draws it.

Units: dy px

Also: `cursor`, `cursor.flip`, `cursor.dy`

### `data.aims_straight_up`

`aims_straight_up = true | false`

false keeps the aim a little short of straight up, as WA's Mortar.

Also: `aims_straight_up`

### `data.collects_crates`

`collects_crates = false`

Its missiles leave crates where they are. WA's missile picks up any crate it reaches for the firing team, whatever it collides with; with bounce.hits.crates in its record it bounces off them instead, as Project X's Burning Sheep Launcher does. Left out, WA's.

Also: `collects_crates`

### `data.ends_invisibility`

`ends_invisibility = true | false`

Whether using it ends Invisibility: the team's, and the firing worm's own worm.invisibility. Left out, WA's answer: its record creates a projectile (attacking weapons end it; the rope, Girder, Teleport, Prod, Freeze, Jet Pack and the utilities don't).

Also: `ends_invisibility`

### `data.remembered`

`remembered = true | false`

Whether WA remembers the weapon for the worm that selected it: after a use the worm gets it back while it has ammo, and its next turn starts with it. WA's own pick of a weapon (a worm with nothing to keep) only chooses remembered weapons. Left out, the weapon's record: WA remembers 18 of its own (the Bazooka, Grenade, Uzi, Ninja Rope and others, not the Parachute, Jet Pack or Bungee), and every one with RubberWorm's Remember Weapons. A profile's value wins over both. The loader shows it as **Remember Weapon**.

Also: `remembered`

## Worms

Read and move worms, change their ammo, and hand them between WA and the pack.

### `wa.worms.all`

`wa.worms.all()`, `wa.worms.all{ near = { x, y, r }, from = entity }`, `wa.worms.all(entity)`

Every worm in the match; with `near`, only those within `r` pixels of (x, y), in the same order. `from` walks from that entity instead of the match root; a bare entity is `from`. `near` comes after 0.9.61.

### `wa.worms.nearest`

`wa.worms.nearest(from)`

The worm nearest a point or object.

### `wa.worms.spawn`

`wa.worms.spawn{ team, x, y, name, health }`

Adds a worm to a team, in the place of a dead worm first, standing at once. A worm that died this turn keeps its place until WA has counted the turn's damage (since 0.9.83): a full team is refused until then.

Units: position px

### `worm.fields`

`Worm fields (read and write)`

x, y, vx, vy, facing, visible, `body_visible`, `collision_mask`, `shape`, fuel, gravity, wind, `mass`, herd, windup, `shots_fired`, `shots_to_fire`, name (writes, from simulation callbacks, keep the first 16 printable ASCII bytes and change the native name and label; id and the saved team stay); invisibility (true: WA's Invisibility for this worm alone, as its team's would give it: hidden and not followed where WA wouldn't show an invisible team, ghosted where it would; a weapon that ends Invisibility ends it; writes from simulation callbacks); selectable (false: WA's turn rotation and Tab pass over the worm, as Project X passes over its zombies; it keeps its health and place and still acts; if every living worm of its team is passed over, WA's pick stands; writes from simulation callbacks; every round starts selectable; since 0.9.8); tint (0xRRGGBB, { color, blend = "multiply" | "smooth_add", light = 0..1, glow = 0..1, `glow_color` } or nil: the body drawn with its colours multiplied by the colour, or Project X's smooth add of it, lit by it and glowing in it, as Project X's zombie; `glow_color` gives the glow a colour of its own, so a white color keeps WA's colours under a glow of any colour (Core utilities' Worm glow); drawing only, any callback; needs the shader renderer; since 0.9.8); `hide_hud` ({ labels, arrow, weapon, aim, from = "everyone" | "enemies" }, true or false: those parts of WA's HUD for the worm left undrawn, the body still drawn: its name, team, health and fuel labels; the arrow over it on its turn, the circling select arrows and the off-screen marker; the thought cloud while its player picks a weapon; its aim and crosshair; "enemies" hides them only from viewers who don't play its side; drawing only, any callback, may differ between machines; since 0.9.8); `time_scale` (0..8: the worm lives that many of its own frames each world frame, WA's step of its body and its frame repeated, a fraction carried to the next, so 2.5 is two then three; 1 is the world's pace, 0 stops its time; drawn smoothly, a frame of its own at a time; with [`wa.world.set_speed`](#waworldspeed), a worm at full speed in a slowed world (Core utilities' Bullet Time); writes from simulation callbacks; since 0.9.82). `mass` is the worm's mass as a plain factor too: what WA's hits and blasts push it by is divided by it, and it weighs the worm when bodies trade speed. `herd` is WA's herd size for a placed or thrown weapon (Dynamite, Mine, Sheep, Mad Cow, Canister): a whole number 1..99, 3 at the round's start, the keys 1..5 setting it; write it from simulation callbacks. `shape` is its collision shape: `"worm"` its own (WA's shape 3, 9x16) or `"mine"`, WA's mine's (shape 2, a solid 7x5 block, hotspot (3,2)), nil for any other; written from simulation callbacks, the shape index and the shape it names change together. `shots` is the selected weapon's shots per use (1..127, written from simulation callbacks for this selection); `shots_used` is how many this use has fired (read only). WA refuses a shot once they meet, refuses another weapon while any are used, and puts the weapon away after the last.

Units: x, y px · vx, vy px/frame · gravity, wind, mass factor (1 = normal) · fuel plain (0 = unlimited) · herd 1..99 · windup frames

Also: `worm.x`, `worm.y`, `worm.vx`, `worm.vy`, `worm.facing`, `worm.visible`, `worm.body_visible`, `worm.collision_mask`, `worm.fuel`, `worm.gravity`, `worm.wind`, `worm.mass`, `worm.herd`, `worm.shape`, `worm.windup`, `worm.shots_fired`, `worm.shots_to_fire`, `worm.shots`, `worm.shots_used`, `worm.name`, `worm.invisibility`, `worm.selectable`, `worm.tint`, `worm.body_scale`, `worm.hide_hud`, `worm.time_scale`

### `worm.readonly`

`Worm fields (read only)`

id, team, alliance, `ammo_group`, hp, kind, weapon (its id), turn, name, aim, `aim_target` (since 0.9.81: the aim the shot uses, which aim eases toward, in [`worm:input`](#worminput)'s degrees), aiming, click (since 0.9.9: the click the cursor is up for on this turn's worm, "girder", "strike", "teleport" or "homing"; `nil` with no cursor up; for a computer team it names the click whenever its weapon needs the cursor, so a pack playing that turn can mark its target), target (since 0.9.9: { x, y }, the point the worm's last click marked), drilling, poisoned (true while WA draws the worm green for its poison; Core utilities' Worm glow turns its glow green then), state (standing, walking, ready, charging, prefiring, firing, fired, punching, drilling, kamikaze, teleporting, `rope_firing`, `torching`, `after_rope`, `getting_up`, jetpacking, parachuting, `falling`, roping, bungee, tumbling, frozen, `jump_prepare`, jumping, `jump_falling`, blasted, hit, skimming, and its death: dying, drowning, dead; `nil` for any other WA state; packs test names, never numbers), `state_id` / `state_label` (diagnostics builds only, for logs), keys, taken.

Units: aim 0 (down) to 1 (up); `aim_target` degrees, -90 (down) to 90 (up), 0 level, relative to facing

Also: `worm.aim`, `worm.aim_target`, `worm.aiming`, `worm.alliance`, `worm.ammo_group`, `worm.click`, `worm.drilling`, `worm.poisoned`, `worm.hp`, `worm.id`, `worm.keys`, `worm.kind`, `worm.state`, `worm.state_id`, `worm.state_label`, `worm.taken`, `worm.target`, `worm.team`, `worm.turn`, `worm.weapon`

### `worm:ammo`

`worm:ammo(weapon, n) / worm:ammo(weapon, { set = n, keep_delay })`

Reads, adds or sets the team's ammo for a placed weapon, by its id. `keep_delay` = true changes ammo without clearing the weapon's delay.

Also: `keep_delay`

### `worm:delay`

`worm:delay(weapon) / worm:delay(weapon, turns)`

Reads or writes the team's cooldown for a weapon, preserving ammo and selection: 0 usable, a positive count goes down with WA's team-turn upkeep, -1 blocked until cleared. Uses the worm's ammo row, shared inventories included. Writes from simulation callbacks.

Units: turns -1..127

### `worm:poison`

`worm:poison(amount)`

A native gas exposure: WA checks immunity, adds the dose and takes its nonlethal health at turn boundaries. Returns whether the dose grew. Does not hurt the worm at once or change control. Simulation callbacks only.

Units: amount 1..1000

### `worm:cure`

`worm:cure{ animation = true }`

Clears the worm's poison as WA's health crate does: the dose, the alliances it is immune to this turn, and the poison already taken this turn. Changes no health. `animation = true` also plays the crate's cure look, only for a poisoned worm that is standing. Returns whether the worm was poisoned. Simulation callbacks only. Post-1.0 DLL builds only.

### `worm:reduce_health`

`worm:reduce_health(amount)`

Lowers HP directly: no hit reaction, no control or movement change, no hurt callbacks. False, changing nothing, for a dead worm or a cost that would leave less than 1 HP. Pending damage stays queued. Simulation callbacks only.

Units: HP 0..10000

### `worm:equip`

`worm:equip(weapon)` / `worm:equip(weapon, { instant = false })`

Selects a placed weapon, by its id, as the player's own selection does: WA's fire key then fires it, under WA's rules. With no ammo the team gets one shot, taken back at the end of the turn if it wasn't fired. Returns the ammo held, or 0 when WA refuses the selection (in the middle of a use). `instant = false` picks as the weapon panel does: the name shows and a ready worm stands down, so the last weapon is put away and this one taken out; the default selects as WA's re-select after a shot does. Since 0.9.82; before, it armed the weapon outside WA's rules.

### `worm:hit`

`worm:hit(n) / worm:hit{ amount, vx, vy, react, kind }`

Damages the worm, optionally with knockback. react = false: the damage alone, without WA's hit (no flinch, push or landing damage). `kind` is the hit's kind (see [Hit kinds](#hit-kinds)), the Prod's when left out. It was `worm:hurt` before 1.0. Since 0.9.83.

Units: knock px/frame

### `worm:heal`

`worm:heal(n) / worm:heal(n, { from_zero })`

Adds health. A worm at 0 HP is refused, unless from_zero = true and WA hasn't started killing it (since 0.9.8): Project X's zombie, raised after a fall.

### `worm:show_health`

`worm:show_health()`

Moves the health label to the worm's health now, keeping the damage WA still owes it.

### `worm:commit_health`

`worm:commit_health()`

Commits only this worm's pending health display (WA message 0x44). The damage WA still owes stays owed, so a zero-HP worm is not left standing at 0; no synthetic hit or turn-wide death runs. Worm-only, simulation callbacks only; returns whether the engine performed it.

### `worm:die`

`worm:die() / worm:die{ settled = true }`

Starts a zero-HP worm's death now, wherever it is; it flies on while it dies. With `settled = true`, waits for WA's ordinary death permission instead: WA starts the death once the worm stops moving, without waiting for the rest of the battlefield. Worm-only, simulation callbacks only; returns whether the engine performed it.

### `worm:teleport_pose`

`worm:teleport_pose()`

Shifts the worm into the teleport pose in place, without moving it. Worm-only; simulation callbacks only. Returns whether the engine performed it.

### `worm:freeze`

`worm:freeze()`

Puts the worm in WA's frozen state.

### `worm:take`

`worm:take{ turn, fire, fire_as }`

Hands the worm to the pack: it stays where the pack puts it. `turn = "freeze"` holds the turn's timer while it is held (`"run"`, the default, lets it run). Returns whether it did. Refused (false) for a worm in WA's death (dying, drowning, dead): WA keeps it still until it is gone. `fire` is what it may fire while held: nothing (the default), everything (`true`) or a list of weapon ids. `fire_as = "bungee"` has WA judge that fire as from its bungee, whatever state the worm is held in, so strikes, the Teleport and the Girder fire where a jump or fall refuses them. Hiding the worm is `worm.visible` / `worm.body_visible`, not a take option. A held worm WA starts teleporting is let go, so the teleport ends where it was aimed.

### `worm:release`

`worm:release(vx, vy, { tumble, suppress_auto_parachute, landed })`

Gives the worm back to WA, flying or tumbling; on a worm never taken, a launch. `landed = true` counts the worm as having touched land, so it may throw the Ninja Rope from the air again (the Swim Suit's water). `suppress_auto_parachute = true` keeps WA from reopening an automatic parachute until it moves the worm out of the falling or tumbling state. Returns whether it did. Refused (false) for a worm in WA's death (dying, drowning, dead): WA keeps it still until it is gone. A zero-HP worm WA hasn't started killing still launches. `worm:release(0, 0)` is the old `worm:drop`: a pinned worm's speed is 0, so it just lets go.

Units: px/frame

### `worm:jump`

`worm:jump("forward" | "back" | "up" | "backflip")`

WA's own jump take-off from wherever the worm is; none repeats its last jump.

### `worm:carry`

`worm:carry(x, y)`

Moves the taken worm this worm is carrying, keeping the facing the pack gave it. Returns whether it did; a worm the pack hasn't taken is refused (false), as is one in WA's death (dying, drowning, dead): WA keeps it still until it is gone.

Units: px

### `worm:use`

`worm:use(weapon)`

WA's own action of a weapon, performed by the worm now without firing it: no ammo or delay, nothing to its team or the turn. A placed weapon, else `stock.<name>`; its record this round decides. So far the Fire Punch family and the Jet Pack family (an error for others). A jet pack puts the worm on WA's own jet pack with that record's fuel: unsteered it sinks slowly and lands unhurt, and stays on it until its fuel runs out, it is hit, or `worm:release` takes it off. False for a dying worm, one already using one or on a jet pack, or the worm whose turn it is. Simulation callbacks only. Since 0.9.8; the Jet Pack since 0.9.83.

### `worm:warp`

`worm:warp{ x, y, vx, vy, facing }`

Moves the worm at once. A walking worm always goes through WA's SetState into falling, and a standing or roping worm given a speed does too, so WA cannot put it back at its old x.

Units: position px · speed px/frame

### `worm:fits`

`worm:fits(x, y)`

WA's collision test of the worm's shape at a place.

Units: px

### `worm:jetpack_steer`

`worm:jetpack_steer(on [, { speed_limit = false }])`

The pack steers WA's jet pack; WA keeps collisions, fuel HUD and landing. WA still holds the worm to the scheme's Maximum Jet Pack Speed on each axis; `speed_limit = false` lifts that for this worm until the next call.

### `worm:clear_keys`

`worm:clear_keys()`

Consumes the worm's move keys before WA sees them.

### `worm:set_state`

`worm:set_state("standing" | "falling" | "bungee" | "tumbling" | "teleporting")`

Enters one of the five states a script may enter, through WA's own SetState, so the state's setup runs. Any bundle, every build; simulation callbacks only. Any other name is a hard Lua error; a worm in WA's death is left alone. `falling` is the old `sliding` (0x7E).

### `worm:input`

`worm:input{ fire, aim, fuse, bounce, click, key }`

Sends WA's own input messages for a worm, as its player's keys would: fire press or release, aim (degrees from level, -90 down to 90 up), fuse 1..5, bounce min or max, a click, or one key (left, right, up, down, face_left, face_right, jump, backflip, special, tab). Movement keys request one frame: send them each frame to hold. A worm without the turn walks too (Project X's zombies), and its keys never steer the team's released weapon. Simulation callbacks only. Up to 0.9.7 an offline diagnostic, opt-in per bundle (`debug_input`); since 0.9.8 any bundle, online too.

## Lua actors

Bodies the pack controls: spawn them, move them, draw them.

### `wa.actors.spawn`

`wa.actors.spawn{ sprite, x, y, ... }`

Creates a native WA actor. An actor has only what its spawn names: no gravity, collision, looping, drowning or persisting otherwise, with a brain or without. `drown = true` frees it once it reaches the water, after its brain's frame call there when it has one (`ev.in_water`, `a:in_water()`), so it can remove itself first; 1.0 drowned only brainless actors and still does for replays it recorded. `holds_turn = true` (post-1.0) makes WA wait for the actor as it waits for a moving mine: no damage is shown and the next turn doesn't start until the actor is gone or lets go; an actor that never lets go stops the match, and older DLLs ignore the spawn field. `body = { physics, shape, hits, hit_by, pushed_by, layer, mask }` (see [`body.pushed_by`](#bodypushed_by)) chooses its outline, outgoing movement, incoming attackers, how hard what runs into it pushes it, its WA collision layer ("object" or "missile") and the mask it stamps. `body.mask = true` stamps the body's outline as land each frame; `body.mask = { worms, land, weapons, actors, rope }` names the parts. `only_worms = true` beside `worms` (`{ worms = true, only_worms = true }`, optionally with `rope`) makes an outline only worms collide with, a worm's own shots included; it is refused with `weapons` or `actors`, `wa.world.trace` and `wa.land.column` don't meet it, and `worm:fits` does. shape is worm (default), missile, sprite (registered sprite frame zero), or a pack-relative image path; a bare image uses no sprite slot and works with sprite=false. hits defaults to {}; `hit_by` defaults to `"all"`. Without a `body` nothing collides with the actor or hits it. Other keys: sprite, x, y, vx, vy, origin, owner, gravity (a factor, 1 normal and 0 none), `damage_terrain`, `damage_worms`, drown, `holds_turn`, persist, visible, loop, magnetic, grab (true, false, "worm" or "projectile": what a tool that picks things up may do with it), cursor, explode, visibility (a worm, actor or world object: draw only where it is visible), on = { frame, land, hit, touched, contact } (a frame call after `a:sleep` carries ev.slept, the calls skipped). owner is a worm or actor; left out, a simulation callback's own worm or actor. `owner = "none"` spawns an actor of no team (Project X's team 0), as one whose owner WA freed: what it fires, launches, lays or blasts is no team's. Without either, the spawn errors. A spawn's kind, from, on_explode, collide*, as_object, screen, cluster, shape, solid and mask* keys are errors that name the new form.

Units: position px

### `wa.actors.all`

`wa.actors.all()`, `wa.actors.all{ near = { x, y, r } }`

Every live actor; with `near`, only those within `r` pixels of (x, y), in the same order. `wa.actors.all` takes no `from`. `near` comes after 0.9.61.

### `a.hits`

`a.hits = { land = true, objects = true }`

Outgoing movement layers: land, worms (all states), mines, crates, objects (drums and body actors), missiles (native missiles and plain Lua actors). Reads return a boolean table; writes require simulation callbacks. Water is controlled by drown and preserved by writes. WA handles native movement before on.frame.

Also: `body.hits`

### `a.hit_by`

`a.hit_by = "all" | { arrows = true, melee = true }`

Incoming categories: worms, missiles, arrows, mines, actors, bullets, melee, fire, `dragon_ball`, blasts. `"all"` allows every category; {} excludes them all. Read/write independently of hits; writes require simulation callbacks and leave the body active for its own physics. Filters narrow stock rules: Prod still cannot push objects and melee tests the target position. Bodies do not catch ninja ropes. Unknown keys are refused.

Also: `body.hit_by`, `body.shape`

### `body.pushed_by`

`body = { pushed_by = { mines = 0.2 } }`

How hard what runs into the actor pushes it. When a body WA moves runs into the actor, WA trades their speeds; the actor keeps this share (0 to 1) of the speed it was given, and the mover keeps the speed WA left it, so it slows against the actor instead of bouncing off. Keys: worms, missiles, arrows, mines (every WA mine, the level's as much as a laid one), actors; one left out keeps WA's whole push. Blasts, guns and other hits are not affected: they still reach the actor through `on.hit`. Set at spawn. A sprite-shaped actor with on.contact gets no push from WA to scale. The Electromagnet sets mines and missiles to 0, so nothing its field drags can knock it away.

Units: share 0..1

### `a.light`

`a.light = "projectile" | false | { kind, mode, circle, fill, cone = { length, width, toward }, shadow_cast, seen_by, discover, strength, owner_strength, reach, without_fog, into_terrain = { depth, falloff }, color = 0xRRGGBB }`

The actor's fog-of-war light. A visible world actor has its profile's projectile light by default; invisible (sprite = false), cursor and screen-space actors have none until given one. A preset string (worm, animal, projectile, crate) uses that kind's profile settings; false removes the light; a table replaces the whole spec, and omitted geometry and `shadow_cast` come from its kind. mode is light (default), dark (shades what its cast sees) or shadow (shades what is hidden from it within reach); darkness wins over light. circle is the lit radius in px; fill = true or { flow = px } fills the circle instead of giving it a hard edge. cone.toward is velocity (default), angle (the [`a:gfx`](#agfx) rotation), facing or degrees. `seen_by` is owner (default: the owning worm's side, per `view_ownership`; public without an owning worm) or everyone. discover = true requires `seen_by` = owner; dark and shadow never record terrain memory. strength (0..255) is for dark and shadow only. Dark and shadow also take (since 0.9.8): without_fog = true, drawn in a match without fog too, as the fog draws darkness with a fully lit floor, covering the names of worms under it; reach (0..700), how far the cast reaches, with circle (no more than reach) how far the darkness spreads inside it; and owner_strength (0..255), what the owner's side sees instead of strength. Dark only: into_terrain = { depth, falloff } (0..32 px each), the darkness going on into the terrain its cast reaches, depth pixels at full, then fading over falloff more, solid pixels only. color (0xRRGGBB, light mode only) tints the light; a light without_fog needs a color (or dark/shadow mode). Changing circle inside reach, strength or owner_strength never casts again, so a darkness may spread or fade every frame. Presentation only: any callback may set it. Reading returns the spec table, or false.

Units: px; degrees

Also: `light`, `actor.light`

### Actor fields

x, y, vx, vy and facing read and write; id, kind and owner read only. `alive` is whether it still lives (read only; false once removed, exploded or drowned). `grab` is what a tool that picks things up may do with it: true (an object, the default), false (never), `"worm"` (it stands for its owner) or `"projectile"` (it is in flight), nil for true; writes from simulation callbacks. `gravity` is a factor as `worm.gravity`: 1 normal, 0 none; a nonzero factor has WA move the actor, and writes need simulation callbacks. `holds_turn` (post-1.0) makes WA wait for the actor as it waits for a moving mine: no damage is shown and the next turn doesn't start until the actor is gone or the field is false; reads anywhere, writes need simulation callbacks. An actor that never lets go stops the match. `visible` is drawn or not on this machine (any callback). `tint` is the whole-actor tint, in the same form as `worm.tint`: `0xRRGGBB`, `{ color, blend = "multiply" | "smooth_add", light, glow, glow_color }`, or `nil` to clear; drawing only, any callback, and needs the shader renderer. `camera` is nil or false for no request, or a priority 0..13 that asks for the camera at the actor every frame, as `worm.camera` and `object.camera` set their own (any callback).

Units: x, y px · vx, vy px/frame

Also: `a.x`, `a.y`, `a.vx`, `a.vy`, `a.facing`, `a.id`, `a.kind`, `a.owner`, `a.alive`, `a.grab`, `a.gravity`, `a.holds_turn`, `a.visible`, `a.tint`, `a.camera`

### `a:move`

`a:move{ terrain, worms }`

Adds its speed to its position once and reports land under its feet (terrain, land, left). It is not WA's sweep: it does not stop at land, bounce or meet worms, and produces no bumps.

### `a:warp`

`a:warp{ x, y, vx, vy, facing }`

Moves it at once.

Units: position px · speed px/frame

### `a:fits`

`a:fits(x, y)`

WA's collision test of its shape at a place.

Units: px

### `on.touched`

`on = { touched = function(a, ev) end }`

Something moving ran into this actor (WA's own movement): ev.other, ev.x, ev.y, ev.vx, ev.vy (its speed going in), ev.nx, ev.ny (the side), ev.frame. After physics, once per pair a frame; Lua decides the push.

Units: px, px/frame

### `on.contact`

`on = { contact = function(a, ev) end }`

This actor's own movement ran into something, stopped by WA's sweep: ev.other (`"land"` or the worm/object/actor), ev.nx, ev.ny (the side, pointing away), ev.`surface_nx`, ev.`surface_ny` (on a land floor only: its slope, from WA's own gradient), ev.vx, ev.vy (speed going in), ev.x, ev.y, ev.first (not touching it the frame before), ev.frame. After physics, in lifetime order; WA's stop or bounce is already in a.vx, a.vy, write them to steer. Needs an actor that collides with something.

Units: px, px/frame

Also: `contact`, `ev.surface_nx`, `ev.surface_ny`

### `on.hit`

`on = { hit = function(a, hit) end }`

WA's blasts and hits on the actor go here instead of to its speed: hit.kind (`"blast"`, or the hit's name: see [Hit kinds](#hit-kinds)), hit.x, hit.y, hit.vx, hit.vy (the push WA would give), hit.damage (after distance falloff), hit.team. Blasts, `wa.world.blast`'s among them, also give hit.`power`, the damage before falloff. The handler may write the actor's fields when reached through `a:hit` or `a:explode` (post-1.0; 1.0.0 replays keep refusing). hit.`hit_kind` was removed in 0.9.83; reading it is an error.

Units: px, px/frame

Also: `hit.kind`, `hit.damage`, `hit.power`, `hit.team`

### `a:collision_ignore`

`a:collision_ignore(worm, on)`

Lets one worm pass through the actor's body and mask, or not (simulation only). Returns whether it could be set.

### `a:in_water`

`a:in_water()`

Whether it is in the water.

### `a:on_feet`

`a:on_feet()`

Whether it stands on land.

### `a:sleep`

`a:sleep(frames [, { near = px }])`

Skips the actor's next `frames` frame calls (0 to 3000; 0 wakes it), for one with nothing to do. WA still moves it and its other handlers run; it wakes early, its frame call running that frame, when it lands, leaves the ground, reaches the water or takes damage, when it is hit, blasted, touched or warped, or when a living worm comes within `near` pixels (1..32767; left out, no worm wakes it). Its own bumps (`on.contact`) do not wake it. The call that ends a sleep has `ev.slept`, the calls skipped (0 on every other frame), so the brain counts what those frames would have counted. Simulation callbacks only.

### `a:hit`

`a:hit(damage, vx, vy, kind)`

Sends the actor WA's hit through its own handler, as a gun or a flame reaches it: `body.hit_by` filters it, and `on.hit` (or, without one, WA's push) takes it. Use it to hit an actor another pack spawned. The `on.hit` handler runs inside this call and may write the actor's fields there (post-1.0; 1.0.0 replays keep refusing). `damage` 0..10000; `kind` (see [Hit kinds](#hit-kinds)) the Prod's when left out. Returns false when the actor is gone or refuses it. Simulation callbacks only. Since 0.9.83.

Units: push px/frame

### `a:explode`

`a:explode{ ... }`

Blows it up with WA's explosion. Its `on.hit` handler runs inside the call and may write the actor's fields there (post-1.0; 1.0.0 replays keep refusing).

### `a:remove`

`a:remove()`

Removes it without a blast (simulation callbacks only). It was `a:despawn` before 1.0.

### `a:look`

`a:look(sprite)`

Changes its sprite.

### `a:frame`

`a:frame(i)`

Holds one frame of its sheet.

### `a:gfx`

`a:gfx{ angle, scale, tint, blend, depth, glow_of, follow }`

Sets several drawing fields at once; the ones left out keep their values. angle is degrees, scale a factor, tint 0xRRGGBB, blend `"normal"` or `"add"`. It is the actor's one drawing setter: `a:angle`, `a:scale` and `a:blend` are gone in 1.0, and `a:tint(...)` is gone too (the whole-actor `a.tint` field is separate and matches `worm.tint`). glow_of = worm: the actor is drawn in that worm's place (a vehicle hiding its body), so it glows behind it as `worm.tint` makes the worm glow, in the tint's glow strength and colour; false ends it. It needs the glow the match made for the actor's sheet: list the sheet in the weapon's params.`worm_art`. follow = worm (since 0.9.83): art the pack puts at the worm every frame is drawn moved as the worm is drawn between frames, by WA's prediction or, for a worm on its own time (`worm.time_scale`), by its own frames, so a vehicle stays smooth under Bullet Time; false ends it. Drawing only.

## Stock objects, crates and fire

WA's own missiles, mines, crates, oil drums, graves and arrows, and WA's fires.

### `wa.missiles.all`

`wa.missiles.all(), wa.mines.all(), wa.crates.all(), wa.oil.all(), wa.graves.all(), wa.arrows.all()`, each also `{ near = { x, y, r }, from = entity }` or a bare `entity`

WA's own objects of that kind; with `near`, only those within `r` pixels of (x, y), in the same order. `from` walks from that entity instead of the match root; a bare entity is `from`. The distance is exact in WA's fixed point. `near` comes after 0.9.61.

Also: `wa.mines.all`, `wa.crates.all`, `wa.oil.all`, `wa.graves.all`, `wa.arrows.all`

### `wa.crates.spawn`

`wa.crates.spawn{ x, y, kind, health, drop }`

Builds one of WA's crates: weapon, utility or health, dropped by chute, teleport or none. `contents = "<weapon id>"` gives the crate that weapon instead of a draw, `amount` its count (-1 infinite to 99). Simulation callbacks only.

### `wa.crates.set_drop`

`wa.crates.set_drop("pop", { pitch, height })` or `wa.crates.set_drop(false)`

Makes WA's own crates (the turn drop and Crate Shower) pop in for the rest of the match, instead of arriving by parachute or teleport: WA walks each down onto the land with a puff and the stock CratePop. `height` (0 to 100 pixels, or `{ min, max }` for a range) lifts it that far above the land, as far as WA's collision test lets it, so it falls the rest; within a range, each crate's height is a deterministic hash of its count this round and its x, the same on every peer. `pitch` (0 to 12 semitones) plays each pop at a random pitch up to that far either way, from this machine's own random numbers. `set_drop(false)` restores the stock drops; each round starts with them. From an install or a simulation callback, never `wa.on.draw` / `wa.on.hud`. Crates from `wa.crates.spawn` and donor cards arrive as they ask.

### `wa.crates.odds`

`wa.crates.odds()`

Each kind's chance per turn drop in %: `{ weapon, health, utility, none }`. Reads work in any callback.

### `wa.crates.set_odds`

`wa.crates.set_odds{ weapon, health, utility }`

Whole %, 100 at most together; a kind left out is 0, the rest of 100 no crate. Deals WA a new deck of 100 turn drops, so the next drop draws from it. Lasts until the round ends. Simulation callbacks only.

### `wa.crates.shares`

`wa.crates.shares()`

By kind (weapon, super, utility), every weapon a crate may bring now and its % of that kind's crates, as WA's draw has it. Reads work in any callback.

### `wa.crates.set_shares`

`wa.crates.set_shares{ ["<weapon id>"] = pct }`

Sets weapons' shares of their kind's crates as a profile's `crate_pct` does; `false` returns one to sharing the rest. Spawned, mystery and Crate Shower crates go by the new shares from then on. Lasts until the round ends. Simulation callbacks only.

### `wa.mines.spawn`

`wa.mines.spawn{ owner, x, y, vx, vy, fuse, arm, damage, radius, dud_proof, triggered, terrain_keep_speed_pct, on_contact }`

Builds one of WA's mines, as Project X's new CMine: WA flies, arms, triggers and explodes it as its own. A worm owner's team lays it; an actor's mine is the map's. `owner = "none"` lays the map's mine, parented to the world root (WA's team 0): its blasts and hits are no team's. triggered = true starts it triggered (arming still runs first); `terrain_keep_speed_pct` (0..1000) is the speed it keeps along land until WA arms it. `on_contact` = function(mine, ev) hears what that mine's own movement ran into, as an actor's on.contact (Project X's CMine::Collide).

Units: position px · speed px/frame · fuse, arm ms · radius px

Also: `on_contact`, `terrain_keep_speed_pct`, `triggered`

### `wa.arrows.spawn`

`wa.arrows.spawn{ owner, x, y, vx, vy, damage, gravity_pct }`

Builds one of WA's arrows, as Project X's new CArrow; `nil` when WA makes none (its object pool full, or inside land).

Units: position px · speed px/frame

### `wa.oil.spawn`

`wa.oil.spawn{ x, y, snap = true }`

Builds one of WA's oil drums, as the level's hazardous objects are made. snap drops it until it lands; snap = false starts it where it is put.

Units: position px

Also: `wa.oil.all`

### `wa.fire.spawn`

`wa.fire.spawn{ owner, x, y, vx, vy, count, duration, damage, up_power, decay_mode, damage_scale, knock_scale, tint, camera }`

Starts one of WA's fires. `decay_mode` is how its flames go out: `"at_turn_start"` (the default, Petrol Bomb) or `"instant"` (Flamethrower, Napalm Strike, oil drum); `wa.fire.repel` moves only instant flames. `camera = false` keeps the fire from moving the camera, and a priority `0..13` asks at that priority, as `object.camera`. An `"instant"` fire asks for the camera at priority 6 every frame it burns; an `"at_turn_start"` one never does. Display only; spread flames don't inherit it.

Units: position px · speed px/frame · duration ms · up\_power native integer · decay_mode name · scales factor · tint 0xRRGGBB

Also: `damage_scale`, `knock_scale`, `camera`

### `wa.fire.repel`

`wa.fire.repel{ x, y, radius, power }`

Pushes the live flames in a circle away, as WA's own flame response to an explosion pushes them (its falloff with distance). Every field is required: radius above 0 and at most 8192, power a whole native strength 0..1000 (0 does nothing). No blast, fire, sound or hole, and nothing else is hurt or moved. Returns how many flames it pushed. Simulation callbacks only.

Units: position, radius px · power native integer

### `wa.fire.extinguish`

`wa.fire.extinguish{ x, y, radius }` or `wa.fire.extinguish(function(x, y) ... end)`

Puts out existing live WA flames, both instant and melting (including Petrol Bomb fires), by zeroing their burn timer so WA frees them on its own frame. The table form names a circle in pixels; `radius` is greater than 0 and at most 8192. The predicate form receives each live flame's position in pixels and extinguishes it when the function returns anything other than `false` or `nil`. Returns how many flames were put out. Simulation callbacks only.

### `wa.cursor.spawn`

`wa.cursor.spawn{ ... }`

A cursor actor for click weapons.

### Object fields

x, y, vx, vy read and write; id, kind, team, alliance and alive read only (alive is false once WA freed it); `is_bit` on a live stock missile (whether it is a cluster bit; nil for anything else); fuse on mines (read, and written from simulation callbacks: -1 rolls it when the mine triggers, else 0..10000 ms); `proximity` on mines (read and write from simulation callbacks: boolean, whether the mine triggers when a worm comes near; nil on other objects); gravity on mines, crates, oil drums, missiles, arrows and graves (read and write from simulation callbacks: 1 WA's normal, 0 none, Project X's GravityFactor); wind on the same kinds (read and write from simulation callbacks: 1 WA's normal, 0 none; a missile's is its weapon's wind effect); `normal_gravity` on the same kinds (read, and written from simulation callbacks: true when WA's normal gravity pulls it, false while the scheme's RubberWorm gravity does; true puts that object on normal gravity until it is gone, false gives it back to the scheme; nil on other objects); `worm_id` on graves; damage and `max_damage` on oil drums, visible on drums, mines, arrows and crates, and frame and weapon on arrows (the frame of sprite 46 WA drew into the land, 0 to 31, and the weapon id that fired it; nil for a spawned arrow). visible false: WA stops drawing it, a mine's countdown included, so a pack can draw its own or hide it; WA still moves and explodes it. `tint` on oil drums, mines, arrows, missiles and crates works like `worm.tint`: `0xRRGGBB`, `{ color, blend = "multiply" | "smooth_add", light, glow, glow_color }`, or `nil`; nil on other objects, and setting it on another kind errors. Drawing only, any callback, and needs the shader renderer.

Units: x, y px · vx, vy px/frame · fuse ms

Also: `object.x`, `object.y`, `object.vx`, `object.vy`, `object.id`, `object.kind`, `object.team`, `object.alliance`, `object.alive`, `object.is_bit`, `mine.fuse`, `mine.proximity`, `grave.worm_id`, `drum.damage`, `drum.max_damage`, `drum.visible`, `object.gravity`, `object.wind`, `mine.visible`, `arrow.visible`, `crate.visible`, `mine.tint`, `crate.tint`, `arrow.frame`, `arrow.weapon`

### `object:hit`

`object:hit(damage, vx, vy, kind)`

Sends WA's hit to a stock mine, crate or oil drum (anything else: false). `kind` (see [Hit kinds](#hit-kinds)), the Prod's when left out: a drum adds a `"fire"` hit's damage towards its limit and goes off at once at any other; a crate goes into its blast state whatever the damage; a mine takes the push. The old `"direct"` and `"projectile"` are errors since 0.9.83 (they sent `"prod"` and `"bullet"`).

Units: px/frame

### `object:impulse`

`object:impulse(dx, dy)`

Pushes a mine or missile.

Units: px/frame

### `object:remove`

`object:remove()`

Frees a missile, arrow, mine, oil drum or grave without a blast: a drum goes with no fires and no [`wa.on.oil_explode`](#waonoil_explode). A grave frees as `grave:revive` does (DLLs up to 1.0.0 return false for a grave). Returns whether it did. Simulation callbacks only.

### `object:warp`

`object:warp{ x, y, vx, vy }`

Moves it at once.

Units: position px · speed px/frame

### `object:fits`

`object:fits(x, y)`

WA's collision test of its shape at a place.

Units: px

### `mine:arm`

`mine:arm(ms)`

Starts a mine's fuse.

Units: ms

### `mine:disarm`

`mine:disarm()`

Stops a counting mine and puts its fuse back to the one it was built with (or the last `mine.fuse` written before it counted); returns whether it was counting. With its proximity still on, a worm near it sets it off again. Project X's EMP turns proximity off, disarms, then turns it back on. Simulation callbacks only.

### `grave:revive`

`grave:revive(worm_id, health)`

Rebuilds a dead worm at its grave.

## World and land

Queries about the map, the camera, the keys and the terrain, and terrain changes.

### `wa.scheme`

`wa.scheme.<name>`

Reads a WSC setting of the match, by its `[scheme]` name in a profile and with the value a profile writes: `wa.scheme.turn_time` is a number or `"unlimited"`, `wa.scheme.rubberworm_gravity_type` a name, `wa.scheme.gravity` a factor in pixels/frame². A setting the profile leaves out reads as Intermediate's, which WA plays. The names are the profile `[scheme]` names (listed in the editor docs as `wa.scheme settings`); one that doesn't exist, or that WormBench fixes, is an error. It is there from a component's install on, read-only, and the same on every machine: the frozen profile's, with its map layer. It is the scheme as set, so it doesn't follow what a mod changes during the match (`wa.world.gravity()` does), nor what WormBench sets elsewhere in place of a WSC setting.

### `wa.world.size`

`wa.world.size()`

{ w, h }: the map's size.

Units: px

### `wa.world.view`

`wa.world.view()`

{ cx, cy, w, h, zoom }: the camera's centre in the world, the screen's size, and this machine's zoom (1 = none; the screen then shows w / zoom by h / zoom of the world, about the centre). The zoom is the player's own (mouse wheel) and differs between peers: use it for drawing, never for anything the simulation reads. Inside `wa.on.draw` or `wa.on.hud` only; a simulation callback is refused.

Units: px

### `wa.world.pointer`

`wa.world.pointer()`

The mouse in the world, and whether the button is down.

Units: px

### `wa.world.water`

`wa.world.water()`

The water's height.

Units: px

### `wa.world.raise_water`

`wa.world.raise_water(px, { holds_turn = false })`

Raises the sea permanently by `px` whole pixels (0 to 4096) and returns the pixels it actually rose, fewer near the top of the map (y = 1, or 2 in a cavern). Each row it reaches is washed out of the land, indestructible land included, as in Sudden Death; the sea cannot be lowered. Worms, objects, fog and drawing follow the new level at once. With the default `holds_turn = true`, the next turn waits until 12 frames after the last rise as it does for Sudden Death; `{ holds_turn = false }` does not make it wait. If Sudden Death is already rising, the two do not add up: Sudden Death still ends at the level it was heading for unless the sea is already higher. Simulation callbacks only.

Units: px

### `wa.world.water_theme`

`wa.world.water_theme()`

Live water colours read from WA's loaded `Water.dir` (sprite 620 and `fill.img`), or nil while unavailable: `{ wave_top, wave_mid, wave_bot, body, deep, fill, source }`. Colours are `0xRRGGBB`. `wave_top`/`wave_mid`/`wave_bot` are absent when only the fill colour was found; `fill` is absent when only the wave sprite was found; `body` and `deep` are always present; `source` is `"both"`, `"sprite"` or `"fill"`. Presentation only and local to this machine (water overrides may differ between peers), so inside `wa.on.draw` or `wa.on.hud` only; a simulation callback is refused.

### `wa.world.sky`

`wa.world.sky()`

The height WA drops things from: -208 px. A function like the rest of `wa.world`; any callback.

Units: px

### `wa.world.cavern`

`wa.world.cavern()`

Whether the map is a cavern.

### `wa.world.gravity`

`wa.world.gravity() / wa.world.wind()`

WA's gravity and wind.

Units: px/frame²

Also: `wa.world.wind`

### `wa.world.set_gravity`

`wa.world.set_gravity(v) / wa.world.set_wind(v)`

Changes them (simulation only).

Units: px/frame²

Also: `wa.world.set_wind`

### `wa.world.speed`

`wa.world.speed() / wa.world.set_speed(f)`

The world's speed as a factor of the scheme's engine speed, 1/16..16 (0.5 is half speed), set as WA's replay viewer sets it: WA's sounds pitch with it, a pack's own WAVs don't. It changes how long a frame lasts in real time, never what happens in a frame, so it can't split an online match; WA's turn clock counts frames, so a slowed turn lasts longer. speed() is what the packs set (the replay viewer's speed keys change only the watching machine). set_speed from simulation callbacks only; each round starts at 1. Since 0.9.82.

Also: `wa.world.set_speed`

### `wa.world.retreat`

`wa.world.retreat() / wa.world.set_retreat(ms) / wa.world.turn_clock() / wa.world.set_turn_clock(ms)`

Retreat countdown and turn clock left; `set_retreat` changes a running retreat only and returns whether it applied, `set_turn_clock` sets the turn clock (simulation only).

Units: ms

Also: `wa.world.turn_clock`, `wa.world.set_turn_clock`, `wa.world.set_retreat`

### `wa.world.placing`

`wa.world.placing()`

True while worms are still being placed (manual placement). WA uses no instant utility until every worm is placed, so a utility of a pack's own can keep its pickups for the team's first turn, as +N Seconds does, the way WA's Double Time waits. Read-only. Since 0.9.82 (check `wa.world.placing` before calling it).

Also: `placing`

### `wa.world.frame`

`wa.world.frame()`

The simulation frame (50 per second).

Units: frames

### `wa.world.keys`

`wa.world.keys()`

The synced keys: left, right, up, down, jump, shift, q, space, ctrl, `plus_key`, `minus_key`, alt, `pause_key`, tab, digit. None is held while the chat box or the Esc menu is open, or WA isn't the window in front.

This fixed fifteen-field table is not `wa.keys`, which synchronizes any key a pack declares; and for input a player may want to rebind, declare a `[[components.keys]]` action and read `ctx.key` instead of naming a physical key.

### `wa.world.networked`

`wa.world.networked()`

Whether the match is online.

### `wa.world.worm_selecting`

`wa.world.worm_selecting()`

Whether WA is picking worms now, so Tab switches worms (the scheme's worm select, until the worm moves; all turn under "worm select always"). Outside it, Tab is free for a pack.

### `wa.world.is_local_alliance`

`wa.world.is_local_alliance(colour)`

Whether this screen belongs to that side. Draw and HUD only.

### `wa.world.trace`

`wa.world.trace{ x0, y0, x1, y1, radius, with, ignore, grab }`

Sweeps a circle and returns the first hit, its normal and the object. `with` names what counts: terrain, worms, crates, oil, mines, graves, actors, missiles (terrain alone by default); `grab = { "object", "worm", "projectile" }` limits actors to those. `ignore` is a body or a list.

Units: px

### `wa.world.blast`

`wa.world.blast{ x, y, owner, damage, radius, push_pct, terrain_radius, kind }`

A radial blast with no sound or visuals: every body in `radius` takes `damage` falling off linearly from its centre (rounded down) and a push in step with the damage reaching it (`damage / 5` px/frame at 100%); `terrain_radius` cuts a hole of its own. `damage` 0..10000, `radius` above 0 and at most 8192, `push_pct` 0..1000 (default 100), `terrain_radius` 0..200 (default 0, no hole). `owner` (a worm) takes the credit; leave it out for a neutral blast. WA's objects take their usual hits; actors (since 0.9.83) and worms' `wa.on.hurt` get it as a blast, `kind = "blast"` (or `kind`'s name, see [Hit kinds](#hit-kinds)), `power` its damage, `damage` already scaled; `hit_by.blasts` decides for actors. To WA it is a hit: one per worm per frame. Returns how many it hit. Simulation callbacks only.

Units: position, radius px · push\_pct %

### `wa.world.explode`

`wa.world.explode{ x, y, owner, damage = 50, id = 100, below = true }`

WA's own explosion at a point: its sprite, sound, hole and hits, as `a:explode` makes one at an actor, without an actor to make it from. `damage` and `id` 0..10000; `below` (default true) a pixel lower, as `a:explode`'s. `owner` is a worm or actor; left out, the callback's own worm or actor, which must exist. `owner = "none"` is no team's, as an actor of no team's explosion. Simulation callbacks only.

Units: position px

### `wa.world.collides`

`wa.world.collides{ x, y, radius, with, ignore, grab }`

Whether a circle there overlaps anything. `with` and `grab` as `wa.world.trace`'s: terrain, worms, crates, oil, mines, graves, actors, missiles.

Units: px

### `wa.world.electrical_trace`

`wa.world.electrical_trace(x0, y0, x1, y1)`

The nearest land or object an electric arc strikes.

Units: px

### `wa.world.electrical_nearby`

`wa.world.electrical_nearby(x, y, radius, graves)`

The objects an arc can strike within a radius.

Units: px

### `wa.keys.watch`

`wa.keys.watch(key_or_list)`

Declares the keys a pack needs synchronized, and returns nothing. Call it while the pack installs: in `install(ctx)`, in a module's own chunk, or in an actor's `on()`. In simulation, or after the match locks the set, it raises `wa.keys.watch: only while a pack installs`. The engine unites every pack's declarations and locks them before the first turn, so a key nobody declared cannot be read mid-match.

It takes a key name, a Win32 virtual-key code 0..255, or a sequence of either. A table is read as a sequence (`1..n`); nested tables are errors, not flattened.

Names are case-insensitive and trimmed:

- `a`-`z`, one letter only; and `0`-`9`, one character only, for the top-row digits
- `f1`-`f24`
- `numpad0`-`numpad9` (or `num0`-`num9`), `numpad*`, `numpad+`, `numpad-`, `numpad.`, `numpad/`, and the bare `multiply`, `add`, `subtract`, `decimal`, `divide`
- `left`, `up`, `right`, `down`, `home`, `end`, `pageup`/`pgup`/`prior`, `pagedown`/`pgdn`/`next`, `insert`/`ins`, `delete`/`del`
- `backspace`/`back`, `tab`, `enter`/`return`, `space`/`spacebar`, `pause`, `capslock`/`caps`, `numlock`, `scrolllock`/`scroll`
- `shift`, `ctrl`/`control`, `alt`/`menu`, and the one-sided `lshift`, `rshift`, `lctrl`/`lcontrol`, `rctrl`/`rcontrol`, `lalt`/`lmenu`, `ralt`/`rmenu`
- `mb3`/`middle`/`mbutton`, `mb4`/`xbutton1`, `mb5`/`xbutton2`
- the punctuation names `semicolon`, `plus`/`equals`, `comma`, `minus`, `period`, `slash`, `grave`/`tilde`, `lbracket`, `backslash`, `rbracket`, `quote`, or the character itself (`;`, `=`, `,`, `-`, `.`, `/`, `` ` ``, `[`, `\`, `]`, `'`)

Codes are accepted as a number 0..255, or as a string prefixed `#` for decimal or `0x` for hex (`"#75"`, `"0x4B"`). Careful: a string of one digit is a key and two or more digits is a decimal code, so `"75"` is `0x4B` and `"16"` is Shift. Prefer the integer.

Reserved and refused, by name or by code: `0x00`, the left and right mouse buttons and `VK_CANCEL` (`0x01`-`0x03`; pointer sync carries left/right, while `mb3`/`middle` `0x04` and `mb4`/`mb5` are allowed), Escape `0x1B` (so `esc` parses but is refused), Print Screen `0x2C`, the Windows keys `0x5B`/`0x5C`, and Sleep `0x5F`. An unknown name raises `wa.keys.watch: unknown key name '...'`; a reserved one raises `wa.keys.watch: key 'esc' (0x1b) is reserved and cannot be watched`.

Loading `wkRemapKeys.dll` claims physical keys in `RemapKeys.ini`: such a key is still accepted, but it reads false for the whole match.

Also: `key_or_list`

### `wa.keys.pressed`

`wa.keys.pressed(key)`

Whether the key is held for the active turn's controlling player, synchronized across every machine. This is not this machine's keyboard (`wa.hud.key`) and not the fifteen stock fields (`wa.world.keys()`).

A key held across a turn change stays suppressed until it is released and pressed again, so it never fires on the first frame of the next turn. Keys release while the chat box or the Esc menu is open, or while WA is not the window in front.

A key the pack never declared reads false and warns once per key per match in `wkLua.log`: `WARN wa.keys.pressed: key 'q' (0x51) is not watched; call wa.keys.watch(...) at pack load (returning false)`. It does not raise, so a forgotten `watch` call is quiet rather than a crash.

Use it in simulation callbacks. A draw or HUD callback that reads it sees the current value for display only and takes no input sample for the simulation.

Also: `pressed`

### `wa.keys.pressed_now`

`wa.keys.pressed_now(key)`

Whether the key went down on this simulation frame. True for exactly one frame per press, synchronized across machines; a tap and release inside one frame still counts. Declare the key with `wa.keys.watch` like `wa.keys.pressed`, whose unwatched-key warning it shares.

A rising edge belongs to the frame it happened in: read it from a simulation callback, not from a callback that runs after the frame has already advanced.

Simulation callbacks only.

Also: `pressed_now`

### `ctx.key`

`ctx.key(name)`

Whether the active turn's player holds one of this component's declared actions. `name` is the `key` of a `[[components.keys]]` entry in the component's `mod.toml`:

```toml
[[components.keys]]
key = "dash"
label = "Dash"
default = "shift"
```

Each player binds their own physical key to it, on the loader's Keybinds page or by hand in `WormBench/wormbench.toml`:

```toml
[keys."px.helicopter"]
dash = 0x4B
```

so the physical key stays on the machine that pressed it while the action itself travels the lockstep: a rebind never desyncs a match, and one player's binding never leaks into a profile or a replay. Prefer this over `wa.keys` for anything a player might want to move: a raw key name assumes a layout, an action does not.

An undeclared name is an error, not false. A match may declare at most 256 actions across its components.

Simulation callbacks only.

Also: `ctx.key`, `key`

### `ctx.key_now`

`ctx.key_now(name)`

Whether one of this component's declared actions went down on this simulation frame; the edge counterpart of `ctx.key`, with the same declaration and binding rules. A one-frame edge, so read it from a simulation callback.

Simulation callbacks only.

Also: `ctx.key_now`, `key_now`

### `ctx.key_label`

`ctx.key_label(name)`

This machine's key name for a declared action, as text: the player's binding from `wormbench.toml`, else the declared `default`, formatted the way the loader shows it (`Shift`, `F13`, `0x4B`).

It is per machine, so use it for HUD and help text only and never branch simulation logic on it; that is what `ctx.key` is for. A HUD label can read `ctx.key_label("dash")` inside `wa.on.hud`, but the `ctx` table itself is the install parameter, so keep the name you need.

HUD callbacks only (for display).

Also: `ctx.key_label`, `key_label`

### `wa.magnetism.field`

`wa.magnetism.field{ source = actor, ... }`, `wa.magnetism.field{ x, y, ... }`

Registers a match-wide magnetic field on an actor, or at a point; fields sum across packs from one simulation-step snapshot and disappear with their source. Actors opt in with magnetic = 1. A point field takes the same range, strength, max_force, softening, polarity, enabled and native as one on an actor; it stays where it is put until `field:move(x, y)` places it elsewhere, and lasts until `field:remove()` or the match's end. A field with a source moves with it and can't be moved. At most 256 fields per match. Simulation callbacks only.

Units: px

Also: `magnetic`

### `field:move`

`field:move(x, y)`

Moves a point field to (x, y), from the next simulation step. A field with a source can't be moved; a removed field errors. Simulation callbacks only.

Units: px

### `wa.magnetism.sample`

`wa.magnetism.sample(x, y [, actor])`

The fields' force at a point, for custom movement; with an actor, as that actor feels it. Point-only sampling is read-only.

Units: position px

### `wa.land.solid`

`wa.land.solid(x, y)`

Whether the land is solid there.

Units: px

### `wa.land.trace`

`wa.land.trace(x0, y0, x1, y1)`

Traces a line against the land, with the normal at the hit.

Units: px

### `wa.land.column`

`wa.land.column(x, y0, y1)`

The land in one map column at `x`, from row `y0` to `y1` (both included), top to bottom, as runs of whole rows: each run's first and last row, `{ top1, bottom1, top2, bottom2, ... }`; empty without land. Sees the land as `wa.land.solid` and `wa.world.trace` do. One call a column where a trace down it is one a surface. Post-1.0 DLL builds only: test `wa.land.column` before calling it. Safe in any callback.

Units: px

### `wa.land.cut`

`wa.land.cut{ x, y, shape = "circle" | "drill" | "torch" | "sprite", radius, facing, angle, sprite, frame }`

Cuts the land: a round hole (radius 1..200), WA's drill shape, its blowtorch tunnel (facing ±1, angle −1..1), or a pack sprite frame's opaque pixels (frame defaults to 0). Simulation only.

Units: px

### `wa.land.stamp`

`wa.land.stamp{ sprite, frame, x, y, buried, true_colour }`

Draws a pack frame into the land. `buried = { soften = 1..32, blend = "dither" | "mix" }` softens its edge; `true_colour = true | { blend = 0..1 }` draws its own colours, blended with the ground.

Units: px

### `wa.land.set_indestructible`

`wa.land.set_indestructible{ shape = "circle", x, y, radius }` / `{ shape = "rectangle", x1, y1, x2, y2 }` / `{ shape = "outline", points = { { x, y }, ... } }`

Makes the map's land in the shape uncuttable for the rest of the match, by any blast, drill, torch or `wa.land.cut`. A rectangle excludes its x2/y2 edge, a circle includes `dx² + dy² = r²`, and an outline uses the even-odd rule (3 to 1024 points). Land added later follows its own rule: a weapon's girders its weapon's `girders` setting, the rest the scheme. Returns the pixels the shape covers. Install or simulation callbacks only.

Units: px

### `wa.map`

`wa.map.info()`, `wa.map.objects([type])`, `wa.map.object(name)`

The match's map, as the layer frozen with its profile and WA's land file give it: the same on every peer and playback. Nothing changes during a match, so any callback may read it.

`wa.map.info()` is `{ w, h, cavern, theme, theme_dir, theme_index, name, author, has_layer }`. Only a generated map has a theme: `theme` is the level folder WA built it from ("Forest", or a custom theme's own), `theme_dir` that folder's path (`Data\Level\Forest`), and `theme_index` WA's number for a stock theme (nil for a custom one). A PNG or drawn map is its own picture, so all three are nil. `name` and `author` are the layer's.

`wa.map.objects([type])` lists the layer's enabled objects in the map's order, each `{ index, type, name, x, y, params }` in world pixels. A `point` param is `{ x, y }`, a path a list of them, an area its rectangle `{ x1, y1, x2, y2, w, h }` centred on the object; the rest as declared. Disabled objects keep their place on the map file and never reach Lua. Fresh tables every call. `wa.map.object(name)` is one enabled object by name, or nil.

A layer's script runs as an add-on of its own only when the player's profile selects Core utilities' **Map scripts** (`core.map_scripts`); without it the map plays with its objects and rules and the script does not run. A mission's weapons and goals are its script's job (`worm:ammo` at the first turn start); the old map deal has been removed.

Units: px

Also: `wa.map.info`, `wa.map.objects`, `wa.map.object`

### `wa.math`

`wa.math.sin(r) / wa.math.cos(r) / wa.math.atan(y, x)`

Trig with the same bits on every machine (WA's table). Use it in simulation code instead of `math.sin` and friends.

Units: radians

Also: `wa.math.sin`, `wa.math.cos`, `wa.math.atan`

## Events

Hooks a pack registers with `wa.on`, and the stock message names. Registering a hook is an error inside `wa.on.draw` or `wa.on.hud`; hooks still register while a pack loads. A callback whose loop never ends is stopped: each engine call into Lua may take 50,000,000 loop steps and calls (the mod files' top level and `install` together at match start, 500,000,000), past which the callback raises an error at the file and line it was on and the event's later handlers fail with it that frame.

### `wa.on.turn_start`

`wa.on.turn_start(fn)`

When a turn starts, and again with the new worm at a worm switch within it (Tab, Select Worm).

### `wa.on.turn_retreat`

`wa.on.turn_retreat(fn)`

When weapon use ends and retreat starts.

### `wa.on.turn_end`

`wa.on.turn_end(fn)`

When the turn ends (after the retreat), on the frame WA ends it, before WA waits for everything to settle. A turn whose worm is gone (a Kamikaze off the map) gets it then too, with no worm. A worm switch within the turn (Tab, Select Worm) doesn't end it.

### `wa.on.turn_cleanup`

`wa.on.turn_cleanup(fn)`

After WA clears the turn.

### `wa.on.death`

`wa.on.death(fn)`

Once per worm death, with the attacker when known, the weapon's id and the last hit's kind.

Also: `event.victim`, `event.attacker`, `event.attacker_team`, `event.weapon`, `event.kind`

### `wa.on.hurt`

`wa.on.hurt(fn)`

On every damage message that reaches the worm. hit.kind is `"blast"`, the hit's name (see [Hit kinds](#hit-kinds); `"hit"` was split into them in 0.9.83), `"nonlethal"` or `"poison"`. It can change the amount or eat the hit; hit.`source_weapon` is the id of an arrow's weapon. Read hit.phase (`"pre"` before WA's handler, `"post"` after it, with hit.`lost`, the health it took). A blast comes only to the worms it reaches, with hit.`power` (the explosion's power, its amount), hit.damage (what the falloff gives this worm), hit.x, hit.y (the centre) and hit.vx, hit.vy (the push WA gives it). Changing a blast's amount changes its power for this worm alone; setting its damage in `pre` sets what this worm takes from it, the push left as WA's. hit.`expected` (blasts, hits and fire) is what WA will take off the worm's health, worked out before WA's handler by WA's own rules: 0 when the scheme's Phased Worms (Allied or Enemy) is at "worms, weapons and damage", the worm is frozen, dying or drowning, or, for a hit, was hit already this frame; half a blast plus 1 under water; Double Damage; no more than its health. It is for the message as WA sent it, and `lost` is what it took. Poison comes to every worm at each turn's end, amount 0 for a worm not poisoned.

Units: px, px/frame

Also: `hit.kind`, `hit.source_weapon`, `hit.phase`, `hit.lost`, `hit.power`, `hit.damage`, `hit.expected`

### `wa.on.explosion`

`wa.on.explosion(fn)`

Runs in the simulation before WA sends an explosion to anything: its own weapons', mines' and drums', `a:explode`'s and `wa.world.explode`'s. `ev` is `{ x, y, damage, push_pct, team }`: the centre in pixels, the power and push percentage as `wa.world.explode`'s `damage` and `id` (100 is WA's usual push), and the number of the team it is by (0 for nobody's). Handlers share `ev`, in registration order. A handler may write `ev.damage` and `ev.push_pct` (numbers 0 to 10000; fractions round down; an invalid write is logged and ignored), and the hole, reach, push, smoke and every body's damage follow those values; `ev.damage = 0` cancels the explosion. An explosion a handler itself makes goes out unheard. `wa.world.blast` is not one of WA's explosions and does not come through here, nor do Fire Punch and other hits; to change a blast for one worm, use `wa.on.hurt`.

Units: ev.x, ev.y px

Also: `ev.x`, `ev.y`, `ev.damage`, `ev.push_pct`, `ev.team`

### Hit kinds

A hit says what hit, by name; WA 3.8.1 sends each from one weapon: `"prod"`, `"fire"`, `"drill"`, `"bullet"`, `"kamikaze"`, `"dragon_ball"`, `"baseball_bat"`, `"blow_torch"`, `"fire_punch"`, `"arrow"`, `"percent"` (Prod, flames, Pneumatic Drill, Handgun/Uzi/Shotgun/Minigun, Kamikaze, Dragon Ball, Baseball Bat, Blow Torch, Fire Punch, Longbow arrows, Battle Axe: `amount` a percentage of health). Only worms tell most apart: prod, kamikaze, dragon_ball, baseball_bat and fire_punch arm landing damage, fire tumbles the worm. Scripted kinds WA never sees (it gets the Prod's kind): the shared `"taze"`, and a bundle's own `"<bundle id>.<name>"` (lowercase letters, digits, `_`), which only that bundle may send. Senders: `worm:hit`, `object:hit`, `a:hit`, `wa.world.blast`. Since 0.9.83.

### `wa.on.worm_message`

`wa.on.worm_message(fn, { msgs })`

On WA's messages to worms. Name the messages you need in msgs: the engine skips Lua for the rest.

### `wa.on.missile_frame`

`wa.on.missile_frame(fn, { weapons, phase })`

For every WA missile, each frame. Name the weapons whose missiles you need in `weapons` and `"pre"` or `"post"` in `phase`: the engine skips Lua for the rest. `m.is_bit` is read-only: true for a cluster bit, false for a primary round, available on frame 0.

Two read-only labels say what the missile is doing: `m.action` is the missile's own action, "none", "homing", "standard", "roam", "dig" or "cluster" (a cluster bit reports its own, not its parent weapon's), and `m.state` is the phase within that action. WA has no single missile state word, so these are derived per action and `m.state` is nil for "none", "standard" and "cluster". They are not `worm.state`: a worm has "walking" and "falling" too, so read `m.action` beside `m.state` and never treat one as the other. Each action adds its own fields, nil outside it:

- "homing": `m.state` is "arming", "locked" or "expired". Also `m.homing` (steering this frame), `m.homing_kind` ("lock" or "pigeon"), `m.homing_arm_ms` and `m.homing_time_ms` (ms still to run), and `m.target_x`/`m.target_y` (the world point WA locks onto, in px, not a worm).
- "roam": `m.state` is "walking", "airborne", "underwater", "flying", "swimming" or "falling". Also `m.underwater`, `m.roam_gas` and `m.roam_gas_delay_ms`.
- "dig": `m.state` is "diving", "digging" or "done". Also `m.dig_ticks` and `m.dig_sprite` (0 is the dive sprite, 1-3 the digging frames, nil while digging with no world frame).

`m.sprite` is the flight sprite only: WA draws a flying sheep, a gassing skunk, a locked homing missile and a digging missile from its own fields, so `m.sprite` does not match on those frames.

Also: `m.id`, `m.weapon`, `m.phase`, `m.msg`, `m.collision_mask`, `m.is_bit`, `m.x`/`m.y`/`m.vx`/`m.vy`. The pigeon's turn has no field: infer it from the velocity change while `m.action == "homing"` and `m.homing_kind == "pigeon"`.

### `wa.on.missile_contact`

`wa.on.missile_contact(fn, { weapons })`

When one of WA's missiles runs into land or a body, in the simulation: each bounce, and the hit that ends it. WA's own response has already run (the bounce, the bounce sound, the bounce count, or the explosion); the handler runs after WA's frame, in the order WA made the contacts, once per missile and obstacle a frame. `m` is the missile (`m.id` as `wa.on.missile_frame` gives it); if WA ended and freed it on that contact, `m` is `{ id, kind = "missile", alive = false, is_bit }`. `ev.other` is `"land"` or what it hit (a worm, object or actor, in the same freed form if gone). `ev.weapon` is the missile's weapon id; `ev.x`/`ev.y` where WA stopped it; `ev.vx`/`ev.vy` its speed going in (px/frame); `ev.nx`/`ev.ny` the side; `ev.first` whether this was its first contact; `ev.frame` its sprite frame; `ev.is_bit` whether it is a cluster bit (true) or a primary round (false). Name the weapons you need in `weapons`: the engine records nothing for the rest. A simulation callback, so it may spawn, play a sound, or start fire.

Units: px, px/frame

Also: `ev.other`, `ev.weapon`, `ev.x`, `ev.y`, `ev.vx`, `ev.vy`, `ev.nx`, `ev.ny`, `ev.first`, `ev.frame`, `ev.is_bit`

### `wa.on.contact`

`wa.on.contact(fn)`

When a worm touches another entity.

### `wa.on.body_move`

`wa.on.body_move(fn, { kinds })`

Before WA moves each body of those kinds, each frame.

### `wa.on.weapon_grant`

`wa.on.weapon_grant(fn)`

After a worm gets weapons (crate, inventory or script).

### `wa.on.oil_explode`

`wa.on.oil_explode(fn)`

When WA is about to blow up an oil drum, in the simulation. ev:replace() stands in for WA's blast, fires and sound, as Project X's COilDrum::Explosion; WA frees the drum either way.

Units: ev.x, ev.y px

Also: `ev.drum`, `ev.team`, `ev:replace`

### `wa.on.arrow_land`

`wa.on.arrow_land(fn)`

When WA has just written an arrow into the land, in the simulation, before it frees the arrow. The handler sees the planted arrow, so a pack can stamp over the sprite WA wrote.

Units: ev.x, ev.y px

Also: `ev.arrow`, `ev.frame`, `ev.weapon`

### `wa.on.skim`

`wa.on.skim(fn)`

When a worm skims off the water, in the simulation. A worm skims when it reaches the water fast and flat: more than 6 px/frame across, less than 8 px/frame down, and more than 1.5 times as fast across as down. The handler runs after the skim: the worm sits on the water line, its vx is 0.8 of what it was and its vy points up, the Splish has played, and the worm has kept or lost control as Keep Control After Skimming in the scheme says. Each skim is one event.

Also: `event.worm`

### `wa.on.frame`

`wa.on.frame(fn)`

Once per simulation frame, after WA's own frame: every body has moved and every actor's frame call has run, the same frame on every machine. The handler takes no arguments; `wa.world.frame()` counts the frames. A simulation callback with no worm or actor of its own, so spawns there name their owner (`owner = "none"` for no team), and its hits count for no team. For a pack's per-frame work that is no body's: a zone's timer, a particle list, a match-wide watcher.

### `wa.on.land_change`

`wa.on.land_change(fn)`

Runs in the simulation after WA's landscape writers finish a crater or mask edit (`WriteLandRadius`, `WriteLandMaskID`: craters, girders, drills, blowtorches, `wa.land.stamp`) and after each rise of the sea (`wa.world.raise_water` or Sudden Death). Events are flushed at `MSG_FRAME_FINISH` just before `wa.on.frame`; with no handler registered the hooks record nothing. `ev` is `{ x0, y0, x1, y1, kind, x, y, radius }` in integer world pixels (`x1`/`y1` exclusive). `kind` is `"crater"`, `"mask"` or `"water"` for the full-width rows a rising sea flooded; `radius` is 0 except for craters.

Units: px

Also: `ev.x0`, `ev.y0`, `ev.x1`, `ev.y1`, `ev.kind`, `ev.x`, `ev.y`, `ev.radius`

### `wa.on.draw`

`wa.on.draw(fn)`

Each rendered frame, to draw. Read only.

### `wa.on.hud`

`wa.on.hud(fn)`

Each rendered frame, for HUD lines. Read only.

### `wa.msg`

Stock message names: `START_TURN` (also when Tab picks another worm), TURN\_STARTED (a real team-turn start, after the worm gains control), `FRAME_FINISH`, FIRE\_WEAPON, RELEASE\_WEAPON, WEAPON\_RELEASED (WA's launch notification, before an ordinary shot's final fire; not an after-fire hook for every weapon), JUMP, JUMP\_UP, HIT, EXPLOSION, IMPACT, NONLETHAL, POISON.

Also: `wa.msg.START_TURN`, `wa.msg.FRAME_FINISH`, `wa.msg.FIRE_WEAPON`, `wa.msg.RELEASE_WEAPON`, `wa.msg.JUMP`, `wa.msg.JUMP_UP`, `wa.msg.HIT`, `wa.msg.EXPLOSION`, `wa.msg.IMPACT`, `wa.msg.NONLETHAL`, `wa.msg.POISON`, `wa.msg.TURN_STARTED`, `wa.msg.WEAPON_RELEASED`

## Drawing, HUD, sprites and sound

Read-only drawing at render time, named draw depths, and a component's own art and sounds.

### `wa.draw.quad`

`wa.draw.quad{ points, color or colors, sprite, frame, blend, depth, uv, occluded_by, glow, tint, over_labels, visibility }`

Draws a textured quad; corners in the world. depth places it among the GPU sprites by [`wa.depth`](#wadepth)'s three bands (behind terrain, on the ground, in front of WA's world). `uv = { u0, v0, u1, v1 }` shows part of the frame; `visibility` is a worm, actor or world object and draws only where that entity is visible. `occluded_by = { "terrain", "water" }` says what hides it besides what its depth puts in front: `"terrain"` solid land, `"water"` WA's front water (a draw nearer than `wa.depth.FRONT` goes in the band behind the water instead). `glow = true` draws the visibility entity's tint glow behind it (needs `visibility`); for a worm, the match builds that glow only for the sheets a weapon lists in `params.worm_art`. `tint = true` (post-1.0) inherits the visibility entity's full tint - colour, blend, light and glow - and defaults to `glow`; `glow` and `tint` both need a visibility entity. `sprite` must be a GPU sheet: a pack sheet, or a stock sprite by its Gfx.dir name once a component lists it in `wa.assets.load{ wa_sprites }` (an unlisted stock name is an error, in a brush as well). `over_labels = true` (post-1.0) draws a front draw over the worms' name, team and health labels too, still under the fog, darkness and the rest of the HUD; a depth of `wa.depth.FRONT` or further, or `occluded_by` water, with it is an error.

Units: px

### `wa.draw.brush`

`local b = wa.draw.brush{ sprite, frame = 0, blend = "alpha"|"add", depth, color = 0xFFFFFFFF | colors = { c1, c2, c3, c4 }, uv = { u0, v0, u1, v1 }, occluded_by, glow, tint, over_labels }`, then `b:box(x, y, w, h [, angle [, frame [, color [, visibility]]]])`, `b:boxes(list [, count [, visibility]])`, `b:quads(list [, count [, visibility]])`, `b:keep([{ on_land = true }])`

A sheet made ready to draw once, at setup or in a hook, so drawing many boxes or quads allocates nothing: a `wa.draw.quad` call makes six tables every rendered frame. [`wa.draw.quad`](#wadrawquad) is unchanged; use it for a single quad, colours per corner, or a `uv` cut per call. Use a brush for many boxes or quads that share a sheet and fields. `sprite` is required; `blend` is `"alpha"` or `"add"`; `depth` places it as [`wa.draw.quad`](#wadrawquad) does; `color` is one `0xAARRGGBB` for all four corners, or `colors` four of them; `uv` shows part of the frame, each 0..1; `occluded_by = { "terrain", "water" }` says what hides a draw besides its depth; `glow = true` draws the tint glow of each draw's visibility entity (worm, actor or world object) behind it; `tint = true` (post-1.0) inherits the visibility entity's full tint and defaults to `glow` (a brush with `glow` or `tint` can't be kept); `over_labels = true` (post-1.0, front draws only) puts its draws over the worms' labels too. The sheet is looked up at the first draw and kept; a pack path is read as the pack that made the brush, and a listed stock sprite can be drawn by its Gfx.dir name (`wa.assets.load{ wa_sprites }`). `b.width` / `b.height` are a frame of that sheet in pixels (nil when unknown), read inside `wa.on.draw`.

`b:box` draws a `w` x `h` box centred on (x, y), its corners from the top-left clockwise, turned `angle` radians about the centre (a positive angle turns it clockwise on screen, y pointing down), using the brush's fields. `frame` and `color` replace them for this box; `visibility` is a worm, actor or world object and draws only where that entity is visible. `b:boxes` draws `count` boxes in one call from a flat list of seven numbers each: `x, y, w, h, angle, frame, color`, every one given; `count` defaults to `#list // 7`. `b:quads` draws free corners from ten numbers each: `x1, y1, x2, y2, x3, y3, x4, y4`, then `frame, color`, as [`wa.draw.quad`](#wadrawquad)'s `points`; `count` defaults to `#list // 10`. `count` is at most 4096, and a list can be refilled without clearing what is past `count`.

Only inside `wa.on.draw`. Presentation only: nothing reaches the simulation. An unknown brush field, a number that is not one, a negative frame, a missing sheet or a list entry that is not a number fails, naming the field (in a list, the box or quad).

Units: px · angle radians

### `brush:keep`

`local kept = b:keep([{ on_land = true }])`, then `kept:boxes(list [, count])`, `kept:quads(list [, count])`, `kept:clear()`, `kept:remove()`, `kept.count`, `kept.visible`

A handle the engine keeps and draws every rendered frame with the brush's fields, so a pack refills it only when what it holds changes (the Weather add-on's glow over settled snow, a map's decorations) instead of handing the same numbers over every frame. The new handle is empty until `kept:boxes` or `kept:quads` fills it: the same flat lists as `b:boxes` / `b:quads`, seven and ten numbers a shape, `count` defaulting to the list's whole shapes, at most 4096 a call. `on_land = true` shows each box or quad only while the land is there at its centre's pixel, read every rendered frame. `kept.count` is how many shapes it holds; `kept.visible = false` stops this machine drawing them; `clear()` empties it and `remove()` drops the handle. A brush with `glow` or `tint` can't be kept (a kept draw has no visibility entity to glow or tint as). Presentation only: any callback may keep, replace or remove. Since the post-1.0 DLLs.

Units: px

Also: `kept:boxes`, `kept:quads`, `kept:clear`, `kept:remove`, `kept.count`, `kept.visible`

### `wa.draw.ribbon`

`wa.draw.ribbon{ points, width, ... , visibility }`

Draws a textured strip through points (beams, arcs). `visibility` is a worm, actor or world object and draws only where that entity is visible.

Units: px

### `wa.draw.trail`

`local t = wa.draw.trail{ sprite, frame, width, glow, glow_width, color, max = 12, shed = 2, floor = 0.1, blend, depth, visibility }`, then `t:push(x, y)`, `t:finish()`, `t:remove()`, `t.points`

A ribbon the engine keeps and draws every frame, fed a point at a time from any callback: a trail behind a round. Point i of n (oldest first) is drawn at f = max(i / (n + 1), floor) of its width, u and colour; `glow` draws it again, wider. `visibility` is a worm, actor or world object and draws the trail only where that entity is visible. Finished, it sheds its oldest point every `shed` game frames. Since 0.9.62.

Units: px

### `wa.draw.fx`

`wa.draw.fx{ points or x/y/width/height [/ angle], kind or mode, mask, frame, uv, strength, color, size, bands, shift, chroma, seed, depth, affects }`

Applies a scoped GPU post-process inside a world-space quad, inside `wa.on.draw` only. `points` is four corners clockwise from the top-left; otherwise give the centre `x`/`y`, `width`/`height` and optional `angle` radians. `kind` or `mode` picks the effect: `"override"`, `"tint"`, `"invert"`, `"grayscale"`, `"pixelate"` or `"glitch"` (`kind` wins if both are given). `mask` is an optional sprite (with `frame` and `uv = { u0, v0, u1, v1 }` 0..1) used as an alpha mask. Tuning fields, each clamped or validated: `strength` 0..1 (default 1), `color` 0x000000..0xFFFFFF for `override`/`tint` (default 0x000000 for override, else 0xFFFFFF), `size` 1..128 (default 6) for pixelate, `bands` 2..256 (default 24), `shift` 0..128 (default 12) and `chroma` 0..64 (default 4) for glitch, `seed` finite (default 0), and `depth` (default `0x10000`). `affects` names the layers the effect applies to, as a string, a list or a map of booleans (list and map cannot be mixed): `"background"`/`"bg"`, `"terrain"`/`"land"`, `"objects"`/`"worms"`, `"actors"`/`"actor"`, `"water"` or `"all"` (background + terrain + objects + water; actors is separate), and at least one flag must be on. Omitted, `affects` follows `depth`: `>= 0x180000` background; `>= 0x100000` background + terrain; `>= 0x10000` background + terrain + objects; otherwise all. Presentation only: the effect does not move or warp anything, and it is composed with other effects in draw order. Post-1.0 DLL builds only.

Units: px

### `wa.draw.random`

`wa.draw.random(...)`

A random number for looks only, never for the simulation: `0 <= r < 1`, different on every machine. Inside `wa.on.draw` or `wa.on.hud` only; it is an error elsewhere.

### `wa.draw.fraction`

`wa.draw.fraction()`

How far this rendered frame is past the last simulation frame, 0 to 1: WA's own interpolation, the one worms and actors are drawn with. Draw a body you track yourself at `x + (x - previous_x) * wa.draw.fraction()` so it moves as smoothly as an actor. Inside `wa.on.draw` only; it differs on every machine, so never feed it to the simulation.

### `wa.draw.tiles`

`wa.draw.tiles{ sprite, frame, thin, depth, blend, size, x, y, slant, color, view, from, fade, to }`

A lattice of square tiles `size` pixels wide with a corner at (`x`, `y`), each row `slant` pixels across per pixel down, over `view`: the Weather add-on's rain. One tile in `thin` (by its place) shows the frame before `frame`; frame -1 draws none. No tile above `from` (fading in over `fade` pixels below it) or below `to`; a tile across either line shows the part between them. Inside `wa.on.draw`.

### `wa.draw.flakes`

`wa.draw.flakes{ sprite, frames = { a, b }, depth, blend, cell, size, sway, alpha, x, y, drift, fall, classes = { factors }, seed, keep, now, view, from, fade }`

Flakes scattered over `view`, one class of lattice per factor in `classes`, each class's lattice at (`x` + `drift` x factor, `y` + `fall` x factor), `cell` pixels a cell. A cell holds a flake when its hash's top half is under `keep` (of 65536); the hash also sets its place in the cell, its sway, size (`size` is half a flake) and alpha (up to `alpha`, 0..255), and which of the two frames it shows. Flakes fade in over `fade` pixels under `from`. Inside `wa.on.draw`.

### `wa.draw.puffs`

`wa.draw.puffs{ sprite, frame, depth, blend, y, rows, spacing, gap, drift, now, color, alpha, view }`

The Weather add-on's band of clouds: `rows` rows of puffs `gap` pixels apart from `y` down, `spacing` pixels apart along a row, drifted by `drift`, breathing with `now`, over the view's width; each puff `color` (0xRRGGBB) at up to `alpha`. Inside `wa.on.draw`.

### `wa.depth`

`wa.depth.FRONT, EFFECTS, WORMS, OBJECTS, TERRAIN, BEHIND_TERRAIN`

Named draw depths; lower is nearer. Plain numbers, so `wa.depth.OBJECTS` - 1 sits just in front. Three bands: at or behind terrain (`0x180000`) terrain hides a GPU draw; from `0x100000` to `wa.depth.TERRAIN` - 1 it lies on the ground, in front of terrain but under whatever WA draws (worms, objects, effects, front water); nearer than `0x100000` only the HUD covers it.

### `wa.hud.line`

`wa.hud.line(text, { font, color })`

Writes down the screen's left side from the top (14, 10, under WA's chat bar as it opens), each call under the last. `text` is at most 1023 bytes, starts a new line at a newline, and a line wider than the screen wraps at a space; `font` is small, standard or medium; `color` white, grey, red, blue, green, yellow, purple or cyan. Inside `wa.on.hud` only; drawn on the GPU, so needs WA's Direct3D 9 renderer.

### `wa.hud.size`

`wa.hud.size()`

The screen's width and height in pixels (0, 0 before the first frame is drawn). Inside `wa.on.hud` or `wa.on.draw` only.

### `wa.hud.key`

`wa.hud.key(name)`

Whether this machine's key is held now, read live from its keyboard: a lowercase letter `a`..`z` (case-sensitive; uppercase errors), a digit `0`..`9`, `shift`, `ctrl`, `alt` or `tab`. Not synchronized: each machine reads its own, so only what it draws may follow it. False while the chat box or the Esc menu is open, or WA isn't the window in front. Inside `wa.on.hud` only.

### `wa.hud.reserve`

`wa.hud.reserve(h)`

Keeps `h` pixels over the wind bar for a pack's own bar there, for this frame. The utility tray and the windows anchored at the bottom right move up over it, at 100 pixels a second. Returns the band's top `y` in screen pixels; the band runs from there `h` down, its bottom 23 up from the screen's bottom, the whole screen across. Each call's band goes over the ones before it, at most 200 pixels a frame in all packs together. A run that doesn't call it gives the room back. Inside `wa.on.hud` only; presentation only.

Units: px

### `wa.hud.sprite`

`wa.hud.sprite{ sprite, frame, x, y, part, color }`

Draws one frame of a GPU sheet at 1:1 on the screen, its top-left at (x, y), optionally clipped to `part = { x, y, w, h }`. Inside `wa.on.hud` only; at most 4096 HUD draws a frame in all packs together.

### `wa.hud.rect`

`wa.hud.rect{ x, y, w, h, color }`

Draws a filled screen-space rectangle. Inside `wa.on.hud` only.

### `wa.hud.text`

`wa.hud.text{ text, x, y, font, color, align }`

Draws text in WA's font on the screen: at most 255 bytes, and a newline starts a line under it. `font` is small, standard or medium; `color` white, grey, red, blue, green, yellow, purple or cyan; `align` left, center or right names which of the text's points `x` is. Inside `wa.on.hud` only.

### `wa.hud.fps_counter`

`wa.hud.fps_counter()`

Turns on the FPS counter for the match: this machine's frame rate over the last second, at the top right. Every build; Lua cannot read the rate back. Since 0.9.8.

### `wa.hud.message_top`

`wa.hud.message_top(text, { to, alliance })`

WA's top-centre banner, as selecting a weapon shows it: one line of at most 127 bytes. to is `"all"` (default), `"active"` (the player whose turn it is) or `"coalition"` (the active team's, or alliance 0-5). Call from simulation events.

Also: `message_top`

### `wa.hud.tray`

`wa.hud.tray.add{ weapon | text, team, key, to, lit, progress, greyed }`

Puts a team's weapon, or a few letters, in the HUD tray: cells at the top right in the weapon panel's look (icon, the team's ammo and delay), oldest at the right, each sliding in. `text` (1 to 4 bytes) gives a cell with just that text and no ammo check. `key` (up to 8 bytes) shows in a strip under the cell. Shown only on that team's turn, to `to` (coalition by default, active, all). `greyed` darkens the cell as a delay does. Adding it again returns the same entry. The handle's `set{ key, lit, progress, greyed }` changes what it names; lit draws a yellow border and holds the entry, progress (0..1) a bar along its bottom. `remove()`, `is_open()`. Dropped once the team has none left, unless lit; a text cell stays until removed. Drawn over the fog and WA's HUD on the GPU layer (`Direct3D` 9 shader), never rippled or zoomed; the FPS counter sits under it. At most 32.

Also: `hud.tray`

### `wa.hud.utilities`

`wa.hud.utilities.add{ weapon, worm | team }`

Puts a weapon's icon in WA's utility tray, the box above the wind bar. Give a worm or a team, not both: a worm's entry shows while that worm has the turn, a team's on its turn. Adding the same weapon for the same worm or team returns the same entry. The engine drops a worm's entry when it dies. At most 32 across all packs.

The handle's `remove()` takes it out and returns whether it was there; `is_open()` says whether it still is, the same on every peer.

Presentation only: nothing reaches the simulation.

Also: `hud.utilities`

### `wa.hud.window`

`wa.hud.window{ text | lines, x, y, align, font, color, border, max_width, to, alliance, over_panel }`

A text window in WA's own fonts and box style, sized to its text, open until closed or the match ends; returns a handle. text takes `\n` line breaks; lines = { `"a"`, { `"b"`, color = `"yellow"` } } colours lines. font: small, standard (the round timer's) or medium. color and border: white, grey, red, blue, green, yellow, purple, cyan; border `"none"`. `max_width` wraps at spaces. align names the box's and the screen's point x, y offset it from (`top_left` ... `bottom_right`, center). to / alliance as [`message_top`](#wahudmessage_top), taken when given. Fades out while the weapon panel is open unless `over_panel` = true. Drawn over WA's HUD on the GPU layer (`Direct3D` 9 shader). At most 32 open.

Units: px

Also: `hud.window`

### `window:set`

`window:set{ text, x, color, ... }`

Changes a window; omitted keys keep their values. False once it is closed.

### `window:close`

`window:close()`

Closes a window; false if it already was.

### `window:is_open`

`window:is_open()`

Whether the window is still open: the same on every machine.

### `wa.sprites.key`

`wa.sprites.key(name)`

Resolves a pack sprite name once, for reuse in draw calls.

### `wa.assets.load`

`wa.assets.load{ sprites, sounds, gpu_prefix, wa_sprites, worm_glow }`

Loads a component's own sprites and sounds on no weapon, from its install: how an add-on draws and plays its own art. wa_sprites (since 0.9.8) names WA's own sprites, by Gfx.dir name or the group "worm" (a worm's poses without a weapon), copied in full colour with the match, so what draws them in colour (`worm.tint`) has them from the start, and a listed one can be drawn by its name with `wa.draw.quad` or a brush. `worm_glow` (since 0.9.8: true or { radius = 1..16, pad = 0..40, gain = 0.1..8 }) sets the shape of the match's worm glows (the silhouette blurred twice by radius, on cells pad larger each side, brightened by gain; left out: 3, twice the radius and one, 1.6) and makes glows with the match for the placed weapons' own worm poses, so a glowing worm aiming one keeps its glow, and for the sheets the placed weapons draw in the worm's place (params.`worm_art`), for [`a:gfx`](#agfx)'s glow_of.

### `wa.sound.play`

`wa.sound.play(target, sound [, flags | { flags, pitch }])`

Plays a sound at a worm, actor or object.

A sound can be one line of one of WA's soundbanks, the same for every team whatever bank each picked: declare it in the component's `sounds` (or `wa.assets.load{ sounds }`) as `soundbank/<Bank>/<Line>`, then play it by that name.

```lua
sounds = { "soundbank/Kamikaze/Collect" },
-- ...
wa.sound.play(worm, "soundbank/Kamikaze/Collect")
```

A stock sound can play up to two octaves up or down: pass `{ pitch = semitones }` as the third argument, -24 to 24. `flags` may go in the same table. A pack WAV refuses a pitch.

The target can be a point instead, `wa.sound.play({ x = 812, y = 340 }, sound [, flags | { flags, pitch }])`, in pixels: the sound plays there to its end with no body, a stock sound or a pack WAV alike, panned and faded by its distance from the camera as a body's is. It returns a voice, `v:move(x, y)`, which sets where it plays from (any callback; once the sound has ended, a move does nothing). Nothing about a voice can be read. A point takes only `x` and `y`, and a speech line refuses one (it needs the worm's team). At most 128 point sounds play at once. A DLL up to 1.0.0 refuses a point: a pack that must run there calls it through `pcall` and keeps a hidden speaker actor where it fails.

The bank is a folder of `DATA\User\Speech` (WA's own banks, `Africaan` to `Wideboy`) or `User\Speech` (the player's own); the line is a file of it without `.wav` (`YesSir`, `Collect`, `Hmm`), case ignored. Only the lines a component declares are loaded. A bank a machine doesn't have (a custom bank, or one the digital releases leave out, such as `Jock`) is silent there and noted in `wkluaerror.txt`; the component still loads. Since 0.9.83 (an older DLL refuses the entry).

### `wa.sound.loop`

`local h = wa.sound.loop(target, path, { volume = 1, pitch = 1, fade_ms = 0 })`

Loops a pack WAV at a worm, actor or object, panned and faded by its distance from the camera as WA's own sounds at a body are, until `h:stop{ fade_ms }` or until the target is freed. `volume` is 0..1, `pitch` a factor 0.25..4 (1 the WAV's own), and `fade_ms` 0..60000. `h:set{ volume, pitch, fade_ms }` glides to a new volume and pitch, either or both; a pack sets it as often as every frame to follow the target. At most 32 loops at once, apart from the 8 ambient sounds; a 33rd ends the oldest. A target already dead gives a handle that does nothing.

Presentation only, from any callback: nothing about it can be read back, so a simulation callback may start one on every machine. A DLL up to 1.0.0 has no `wa.sound.loop`: test for it (`if wa.sound.loop then ... end`). A carrying map bee hums with it.

### `voice:move`

`voice:move(x, y)`

Sets where a point sound from `wa.sound.play({ x, y }, ...)` plays from, in pixels. Any callback; once the sound has ended, a move does nothing.

Units: px

### `loop:set`

`h:set{ volume, pitch, fade_ms }`

Glides a `wa.sound.loop` handle to a new volume (0..1) and pitch (a factor, 0.25..4), either or both, over `fade_ms` (0..60000).

### `loop:stop`

`h:stop{ fade_ms }`

Fades a `wa.sound.loop` handle out over `fade_ms` and ends it.

Units: ms

### `wa.sound.ambient`

`wa.sound.ambient{ path, volume = 1, fade_ms = 0, loop = true }`

Plays a pack WAV that belongs to no object, such as rain: full width whatever the camera, no pan and no distance, looping unless `loop` = false, fading in over `fade_ms`. `volume` is 0..1 and `fade_ms` 0..60000. Returns a handle: `h:set{ volume, fade_ms }` fades it to a new volume, and `h:stop{ fade_ms }` fades it out and forgets it; without `volume`, `set` changes nothing. At most 8 at once; a ninth ends the oldest, and every new match starts with none.

Presentation only, from any callback: nothing about it can be read back, so a simulation callback may start one on every machine. The Weather add-on's rain uses it.

### `wa.music.set_pitch`

`wa.music.set_pitch(factor)`

Plays WA's soundtrack at `factor` times its rate, 1/16..2: pitch and tempo together, as a tape slowed down or sped up (0.5 is an octave lower and half as fast). It holds until set again, across tracks; every match starts at 1. WA's sound effects follow [`wa.world.set_speed`](#waworldspeed) instead, and the music doesn't, so a pack slowing the world sets both (Core utilities' Bullet Time).

Presentation only, from any callback: nothing about it can be read back, so a simulation callback may set it on every machine. Silent music, or none, leaves nothing to change. Since 0.9.83.

### `wa.camera.follow`

`wa.camera.follow("all" | "owned" [, { public = false }])`, `wa.camera.follow()`

What WA's automatic camera may follow on each machine. `"owned"`: the other side's worms, team cursor, shots and Lua actors never move this player's camera, so it gives none of them away (Project X's fog rule). Crates, drums, fire and explosions still move it; `public = false` drops those too. Online a player's side is the teams their machine plays; offline and in replays it is the side whose turn it is; with fog on, what the fog shows them. `"all"` is WA's own, and every match starts with it. Returns the rule now in force and whether objects of no side still move the camera. Presentation only, from any callback. The fog add-on's `camera_follow` option sets it.

Also: `camera.follow`

### `wa.camera.look`

`wa.camera.look(x, y, { priority = 5, fixed = false, owner })`

Asks for the camera this frame, as a WA object does. WA forgets every request each frame, so call it every frame it should hold the camera, from a simulation callback. priority 0..13, lower is stronger (WA asks at 0 for the team's land cursor, 1..13 for worms and objects); `fixed = true` takes WA's fixed point, before any priority. With owner (a worm, actor or object) `wa.camera.follow` drops it as it would that owner's own requests; without, it counts as an object of no side.

Units: px

Also: `camera.look`

### `object.camera`

`worm.camera = nil | false | priority`, `object.camera = ...`

One worm's or stock object's own camera requests: nil is WA's, false never moves the camera, a priority 0..13 asks at that priority instead. `wa.camera.follow` still applies. Any callback; it goes with the object. Not on the `wa.on.missile_frame` table: take the missile from `wa.world`'s lists.

Also: `worm.camera`

### `wa.view.ripple`

`wa.view.ripple{ x, y, amplitude = 6, wavelength = 48, speed = 200, duration_ms = 600, falloff = wavelength }`

Waves spreading from a world point through this machine's picture of the world: the land, water, worms, objects, actors, worm names and the crosshair ripple; the screen HUD (the timer, the wind bar, the weapon panel, chat, the Esc menu) does not. The leading wave travels `speed` pixels per second, the waves behind it halve every `falloff` pixels, and all of them fade out over `duration_ms`. `amplitude` is the largest push in pixels (0..64), `wavelength` the waves' length (8..4096). A falloff shorter than the wavelength leaves one ring, a shockwave; a longer one, a train of rings. Returns a handle: `r:stop()` ends it early. Up to 32 at once; another ends the oldest.

Presentation only, from any callback: an explosion's `on_explode` may start one, and every machine draws its own. Nothing about a ripple can be read back. It moves the fog's darkness too, so one in the fog shows where it is. Needs WA's Direct3D 9 (shader) renderer, as all GPU drawing does; elsewhere it isn't drawn. Clicks and `wa.world.pointer()` ignore it. A frame with a ripple costs what a zoomed one does. Since 0.9.83.

Units: px, px/s, ms

Also: `view.ripple`

## Fog of war

Configure the fog of war and place lights, darkness and shadows. The fog is presentation only: it never reaches the simulation, so these may be called from any callback, and each machine may see differently.

### `wa.fog.set`

`wa.fog.set{ circle_radius, cone_width, cone_length, shadow_cast, discover, view_ownership, fog_floor, ... }`

Replaces the live fog settings, starting from the current ones. Every key is validated first; a bad key or value raises an error naming its range and leaves the fog unchanged. `fog_floor` = 100 (a fully lit map) turns terrain memory off. `hide_enemy_hud` stops drawing the other sides' worm labels, arrows, cursors, markers and crosshair, lit or not; `hide_enemy_pan` plays every positional sound from the middle during a turn of a side the viewer doesn't own (between turns, the side that played last).

Units: px; degrees; percent

### `wa.fog.get`

`wa.fog.get("circle_radius")`

A fog setting's current value, or `nil` for an unknown name.

### `wa.fog.defaults`

`wa.fog.defaults()`

Every fog setting's default, as { name = value }.

### `wa.fog.enable`

`wa.fog.enable(true | false)`

Turns the fog on or off for the match. Only for packs that declare `[fog]` in mod.toml.

### `wa.fog.enabled`

`wa.fog.enabled()`

Whether the fog is on.

### `wa.fog.visible`

`wa.fog.visible(x, y)`

This machine's brightness at a point, 0..255, including the floor and shade. Draw and HUD callbacks only: local visibility must never steer the simulation.

Units: px

### `wa.view.disable_zoom`

`wa.view.disable_zoom()`

Keeps the match at 1x for every player, whatever their zoom setting: the mouse wheel and the middle click leave the view alone. Any callback; a new match decides afresh.

Presentation only.

### `wa.fog.shade`

`wa.fog.shade(x, y)`

This machine's darkness at a point, 0..255: the dark and shadow lights' shade, with fog or without (`without_fog`). Draw and HUD callbacks only. With `worm.hide_hud`, hide the HUD of worms in the dark. Since 0.9.8.

Units: px

### `wa.fog.light`

`wa.fog.light{ x, y, kind, mode, circle, fill, cone = { length, width, toward }, shadow_cast, seen_by, owner, discover, strength, owner_strength, reach, without_fog, into_terrain, color, fade }`

A light without an actor, returning a handle. Same keys as a.light, plus a place, an optional owner worm and fade (milliseconds: the circle closes like a blast's, then the light is removed). Seen by everyone unless owner is given. Its cone needs numeric toward degrees, since it has no heading. With reach, fade closes the spread, not the cast. `color = 0xRRGGBB` tints a light; without_fog needs a color or a dark/shadow mode. At most 64 free lights.

Units: px; degrees; ms

Also: `fog.light`

### `light:move`

`light:move(x, y)`

Moves a free light.

Units: px

### `light:set`

`light:set{ circle, mode, fade, ... }`

Changes a free light's settings; omitted keys keep their values. A new fade restarts its fade.

### `light:remove`

`light:remove()`

Removes a free light.

## Rules and utilities

Install context, per-worm inventories, deterministic randomness and ordering, profiling and logging.

### `ctx` (install context)

`install(ctx)`

The per-component table passed to `install(ctx)` (see also [MODDING.md](../MODDING.md#what-ctx-is)): `ctx.id` (component id), `ctx.bundle` (bundle id), `ctx.type` (`"weapon"` or `"feature"`), `ctx.selected(id)` (whether a component is selected), `ctx.weapons` (map of placed weapons by id), `ctx.placed` (placed weapons in slot order, safe for `ipairs`), `ctx.position` (weapon only: `{ row, column }`, or `nil` if launch-only), `ctx.launch_only` (weapon only: `true` when launched without a panel slot), `ctx.data` (weapon only: merged weapon defaults + profile overrides), `ctx.option(key)` (one declared option; errors if undeclared), `ctx.options` (all options for this component), `ctx.weapon_options` (feature only: per-weapon options by weapon id), plus [`ctx.key`](#ctxkey), [`ctx.key_now`](#ctxkey_now) and [`ctx.key_label`](#ctxkey_label) for declared actions.

Also: `ctx.id`, `ctx.bundle`, `ctx.type`, `ctx.selected`, `ctx.weapons`, `ctx.placed`, `ctx.position`, `ctx.launch_only`, `ctx.data`, `ctx.option`, `ctx.options`, `ctx.weapon_options`

### `wa.teams.surrender`

`wa.teams.surrender(team)`

WA's own Surrender for a team (1 to 6), on its turn or not. Simulation callbacks only. Returns whether the engine performed it.

### `wa.teams.surrendered`

`wa.teams.surrendered(team)`

Whether a team has surrendered; nil outside a match. A read, so safe in any callback.

### `wa.teams.name`

`wa.teams.name(team)`

The team's name as the match shows it, up to 16 characters; nil outside a match or for a team not in it. Safe in any callback. Post-1.0 DLL builds only: test `wa.teams.name` before calling it.

### `wa.cpu.level`

`wa.cpu.level(team)`

The strength picked for a computer team (1 to 5), or nil for a player's team. Read-only, any callback. Post-1.0 DLL builds only: test `wa.cpu` before calling it.

### `wa.cpu.hold`

`wa.cpu.hold(team, mode)`

Takes a computer team's turn from WA's AI so a pack can play it with `worm:equip` and `worm:input`. `true` stops the AI now for the rest of the turn; `"skip"` lets it play until it would skip, then drops that Skip Go and stops it; `false` lets it play on. Every turn starts unheld. Simulation callbacks only. Post-1.0 DLL builds only.

### `wa.cpu.held`

`wa.cpu.held(team)`

Whether WA's AI is stopped for that computer team this turn. Safe in any callback. Post-1.0 DLL builds only.

### `wa.inventory.create`

`wa.inventory.create{ id, slots }`

A pack's per-worm weapon store, above WA's team ammo. Creating a store and every write (`set`, `add`, `remove`, `clear`, `deal`, `transfer`, `apply`) are refused inside `wa.on.draw` and `wa.on.hud`; they work while a pack loads.

### `inventory:get`

`inv:get / set / add / remove / clear / list`

Reads and changes one worm's store.

Also: `inventory:set`, `inventory:add`, `inventory:remove`, `inventory:clear`, `inventory:list`

### `inventory:deal`

`inv:deal(worm, pool, count)`

Deals random weapons through WA's random generator.

### `inventory:transfer`

`inv:transfer(from, to, opts)`

Moves or copies weapons between worms.

Units: x, y px

### `inventory:apply`

`inv:apply(worm, opts)`

Writes a store into WA's real ammo.

### `wa.random`

`wa.random(a, b)`

WA's own random number, the same on every machine. Simulation only; `math.random` is removed.

### `wa.sorted`

`wa.sorted(t)`

A table's keys in a fixed order, for deterministic loops.

### `wa.perf.enable`

`wa.perf.enable{ profile, packs, spikes, natives, every }`

Profiler in wkLua.log. Diagnostics builds only; `natives` comes after 0.9.61, `every` (seconds, 1..60) sets how often it reports. Up to 0.9.7 it also took `counter`, the FPS counter, now `wa.hud.fps_counter`.

### `wa.log`

`wa.log(text)`

Writes a line to wkLua.log, tagged with the pack.
