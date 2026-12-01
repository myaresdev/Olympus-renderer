<p align="center">
  <a href="https://discord.gg/KfvrjXYbah"><img src="https://img.shields.io/badge/Discord-OION%20Labs-5865F2?style=for-the-badge&logo=discord&logoColor=white" alt="Discord: OION Labs" height="56"></a>
  <br>
  <b><a href="https://discord.gg/KfvrjXYbah">discord.gg/KfvrjXYbah</a></b>
  <br>
  support, install guide, announcements · supporto, guida d'installazione, annunci
</p>

# Olympus Renderer

Olympus-renderer started as a fork of [Nitro Renderer](https://github.com/billsonnn/nitro-renderer), by way of [Octane Renderer](https://github.com/duckietm/Octane-Renderer) by DuckieTM, as the companion of [Olympus-UI](https://github.com/myaresdev/Olympus-UI). It has since been largely rewritten and is a separate product: this version is developed independently by MyAres / OION Labs and is not produced, maintained or endorsed by Billsonnn / Nitro or by DuckieTM / Octane. Credit for the original code bases goes to their authors.

Repository: <https://github.com/myaresdev/Olympus-renderer> · Client: [Olympus-UI](https://github.com/myaresdev/Olympus-UI) · Server side: [Olympus-UI-plugin](https://github.com/myaresdev/Olympus-UI-plugin)

---

## 🇬🇧 Overview

TypeScript library that renders rooms and avatars with PixiJS 8 and handles the emulator protocol: packet encoding/decoding, session state, events to the React client. Fork of Nitro Renderer / Octane Renderer. Main differences: sharper and lighter rendering, packets for the [Olympus-UI-plugin](https://github.com/myaresdev/Olympus-UI-plugin) features, fixes for Arcturus-specific bugs.

### Resolution and settings

The rendering pipeline and settings handling were largely rewritten: no resolution or filter value is hard-coded any more, everything goes through the `DprRenderingMode` module and is set by the client from `renderer-config.json`.

- `renderer.resolution`: `ceil` (renderer default, and the value in the Olympus-UI example configuration), `device`, `floor` or a number 0.5-4. Olympus-UI passes `device` when the key is missing. Sets the canvas physical pixels (`GetDesiredResolution`).
- `renderer.scaleMode`: `nearest` (default), `linear`, `auto` (= `nearest` at integer resolution, `linear` otherwise). `SetDesiredScaleMode` / `SetDesiredResolutionMode` are the single entry point.
- `PrepareRenderer` patches `GlTextureSystem.bindSource`: the current `scaleMode` is applied to every texture at bind time, except those flagged `nitroFixedScaleMode`; `updateStyle` skips destroyed sources. `resize` keeps `view.screen` in sync with the canvas texture.
- `StartDprRenderingModeWatcher`: `matchMedia` on the device pixel ratio; on change a `resize` is emitted and the chain recomputes.
- `TextureUtils` forces `GetDesiredImageResolution()` (`ceil(dpr)`, integer) on `extract` and `generateTexture`: generated images (heads, previews, textures) no longer inherit the renderer's fractional resolution and stay sharp at any CSS zoom with `image-rendering: pixelated`.
- Static image, GIF and animated canvas decoders honour `scaleMode` instead of forcing `linear` (Octane): previews and room zoom no longer blurry.
- `renderer.useBackBuffer` read from the config JSON (previously ignored).

### RoomPreviewer

- `previewCanvasScale`: engine-side scale of the preview room (2× in the inventory); the background photo stays at native resolution.
- `centerPreviewObject`: furni centred in the visible band of the canvas instead of on its tile.
- Anchored objects lifted when the visible band leaves room below; background follows the zoom.
- Background picture resampled on a 2D canvas to the size it is drawn at (halved while that leaves enough, then one step) and laid on whole pixels: shrunk by the GPU it blended two mip levels and thin diagonals came out beaded.

### Room surfaces and ambient

- Default surfaces: Arcturus stores `0.0` for "no paint", previously drawn as the hard-coded planes 111 and 201. Both now resolve to `room.default.floor` / `room.default.wall` from `renderer-config.json`. A `#rrggbb` plane id draws the plain materials (`floor_64_1`, `wall_64_2`) tinted in that colour.
- Per-room surface style (4835 in, 4836 out): `RoomSurfaceStyleEvent` → `RoomEngine.updateRoomSurfaceStyle` → room object model (`ROOM_FLOOR_ALPHA/TINT`, `ROOM_WALL_ALPHA/TINT`). The tint is multiplied by the plane shade channel by channel, so the faces keep their shading; landscapes fade with the wall. A fifth int carries the colour behind the room (`-1` = stock black). A style arriving before the room object waits in `RoomData`.
- Room ambient (4837 in, 4838 out): per-room colour grade, fixed or on a day cycle driven by the hotel clock appended to 4837, not by the client clock.
- The room adjustment filter sits on the display and leaves the backdrop out, with `1/scale` resolution below 1×.

### Layered avatars

- The figure string may repeat a set type (`ch-3030-82.ch-665-92`).
- `AvatarFigureContainer` is an ordered list of layers: `getLayers`, `getPartLayers`, `addPartLayer`. Up to three layers; head, pets and mascots excluded.
- Structure, asset download and rendering follow layer order.

### Fixes

- Wall items invisible with Arcturus: the parser read seven extra ints (stack/sit/lay/walk, dimensions, teleport) sent only by Polaris and ran off the buffer. Fields are read only when present.
- Favourite group badge: `GroupInformationManager` also follows `GroupInformationEvent` and invalidates its snapshot (Arcturus sends `HabboGroupBadges` only on room entry).
- `CatalogPageMessageOfferData`, Arcturus branch: `haveOffer = true` (trailing field serialised only by Polaris); the "Buy" button stayed disabled.
- Touch: `touchend` → `mouseup` + `click`; the `TOUCH_END → MOUSE_UP` branch existed but was unreachable.
- Removed `TileCursorLogic.isMobileTouchDevice()` (upstream, `pointer: coarse`), which forced the tile cursor hidden on touch. The furni preview while moving uses the room object position (`getRoomObject(...).getLocation()`).
- `room.camera.move.speed` and `follow_user` configurable.
- Avatar effects: an action override (`mv`, `std`, `sit`, …) replaces only the frames of the sprites it names; the other sprites keep the default frames.
- Seat offsets declared by the asset per direction (`logic.model.seatOffsets`); a furni whose model changes is redrawn in the same frame, and consecutive model changes no longer push the avatar update slot past the clock.
- Protocol: a packet with an undefined field, an unknown stuff data format or a string longer than 65535 bytes is dropped instead of misaligning the stream; string length read as an unsigned short; encrypted sends reach the server in the order written.
- Events: a failing listener no longer swallows the event; a listener removed during a dispatch is not called by it.
- Session: a kick or a refused entry during a reconnect is not lost; the room password stays in memory, never in `sessionStorage`.
- Textures and downloads: one download per content image and per badge with back-off on failure, capped image cache, texture pool dropping the buckets it no longer uses.
- Sound: each furni plays its own sample instance at its pitch.
- Messages to the parent window never use the `*` target; a configuration key cannot reach `Object.prototype`.

### Logging

- `system.log.console` (default `false`): single switch for diagnostics. The `OLYMPUS` banner with the `[Olympus]` prefix is always shown.

### Added packets

Parsers and composers registered in `OlympusMessages.ts`, each with a Vitest contract test (packet write and read-back). Field layouts listed in `protocol/packet-field-contracts.json`. Headers shared with the plugin.

| Area | Header | Payload |
|---|---|---|
| Friends | 4910 | `FriendRooms`: for every room with friends online, id, name, owner, users/max and the list of friends inside (drawer "In room" tab) |
| Console | — | read ticks and "typing" in private chat |
| Messenger | 4900-4906 | persistent conversations: list, history, send with acknowledgement or failure, read cursor, delete message, clear conversation |
| Gram | 4850-4865 | phone app feed: posts (photo or text), likes, comments, owned photos, publish, new post push, profile, follow |
| Mentions | 4803… | list request, mention received, mark read, delete, preferences |
| Profile | 3265 · 2388 · 9415 | `UserProfileParser` with online status, level and hidden profile; "Me" menu settings; privacy with a fourth flag |
| Blocks | 485 / 697 / 1886 / 2649 / 366 | blocked list (`BlockedUsersManager`), block, unblock, result |
| Preferences | 2506 · 818 · 1226 | chat preferences, online indicator, `WiredMenuSettingsComposer` (wired whisper) |
| Session | 4000 | disconnect reason |
| Word filter | 3883 / 3333 · 145 / 68 / 1996 | read, add and remove words from the personal filter |
| Chat | 4090 · 4091 | GIF send, voice message save |
| Marketplace | 1228 / 1949 · 2058 / 175 · 1551 | withdraw all offers, clear history, multi-quantity offer |
| Room | 7022 · 7020 / 7021 · 2208 · 1229 / 438 · 347 | underpass, remove background / paint, queue status, official rooms, `WiredEnvironment` |
| Room surfaces | 4835 / 4836 | per-room floor and wall opacity and tint, colour behind the room |
| Room ambient | 4837 / 4838 | per-room colour grade, fixed or day cycle, with the hotel clock |
| Builders Tool | 4830 · 4831 · 4832 · 4833 | `FurniStyle` (alpha, scale, offset, tint per item), style edit, walkable tile with height, room-wide style with mask |
| Wired Tools | — | room wired settings, runtime monitor, user variables, inspect / move |
| Catalog / HC | 352 · 9360 | HC extension confirmation, hot looks |
| Badges | 2895 / 3228 · 9370 · 9380-9382 | `BadgeInfo` (owners, rarity); badge leaderboard: per-badge stats, six rarity thresholds, eight boards with the player's rank; staff badge manager: badge pages, manual rarity, upload |
| Hotel view | 9409-9414 · 9418 / 9419 | landing (scene, slots, Hall of Fame with its size, votes, save, reset) and community goal; artwork folder list and upload in 400000-byte chunks |
| Identity | 7011 · 7015-7019 | available nick icons, buy, enable, order, prefixes, result |
| Infostand | 1031 | custom decoration |
| Battle Pass | 4820-4827 | season, free and premium tiers, tasks, progress, claim; admin read and saves of season, tiers and tasks |
| SnowStorm | 3419 · 980 / 391 · 444 / 3493 / 3508 · 47 / 2594 / 1769 / 2956 · 1776 / 2691 | game tokens and their offers; lobby notices (game not found, cancelled, user blocked); friends, all-time and group leaderboards; optional skill level and stats tails |
| Habbicons | 9417 / 9410 | habbicon used by a player, broadcast to the room |
| Emulator stats | 9470 | statistics snapshot for the staff window |
| Camera | 1982… | room photo and thumbnail saved by the plugin |
| Discord | 10300… | link request, status, unlink |
| Misc | — | rare values, available commands with their aliases (4050), delete furni from inventory, unlimited wardrobe |

### Layout

- Package `@olympus/renderer`, `@olympus/*` workspaces (`communication`, `room`, `avatar`, `session`, `utils`, …).
- Consumed by the client from source through Vite/Vitest/tsconfig aliases: no publishing, no separate build. `yarn link` still supported.
- Custom packets in `packages/communication/src/messages/{parser,incoming,outgoing}/<area>/`, registered in `OlympusMessages.ts`.
- Headers shared with [Olympus-UI-plugin](https://github.com/myaresdev/Olympus-UI-plugin): every change must be replicated in both.
- Rebrand: `@nitrots/*` → `@olympus/*`, `NitroMessages` → `OlympusMessages`, console banner, package metadata, CI, repo URLs on `myaresdev`.

### Other CMSs

- No CMS-specific code: the session ticket is read from `sso.ticket`, everything else travels over the `socket.url` WebSocket.
- Messages to the page that embeds the client, as in Nitro: `postMessage` of `Nitro_LegacyExternalInterface` + JSON `{ method, params }` (`disconnect`, `heartBeat`, `openPage`, `openExternalLink`, …) and of `Nitro_LegacyExternalGameInterface` (`showGame`, `hideGame`). Optional: a page that does not listen ignores them; AtomCMS shows its «disconnected» overlay on `disconnect`.
- Target origin: configuration key `legacy.parent.origin`, otherwise the last entry of `location.ancestorOrigins`; never `*`. Where `ancestorOrigins` is missing (Firefox) no message leaves without the key.
- Messages from the page: accepted from the client's own origin or from `setAllowedOrigins`, and only for the `cycle*` methods in `ALLOWED_EXTERNAL_METHODS`.

---

## 🇮🇹 Panoramica

Libreria TypeScript che disegna stanze e avatar con PixiJS 8 e gestisce il protocollo con l'emulatore: codifica/decodifica dei pacchetti, stato di sessione, eventi verso il client React. Fork di Nitro Renderer / Octane Renderer. Differenze principali: resa più nitida e più leggera, pacchetti per le funzionalità di [Olympus-UI-plugin](https://github.com/myaresdev/Olympus-UI-plugin), correzioni a bug specifici di Arcturus.

### Risoluzione e impostazioni

La pipeline di rendering e la gestione delle impostazioni sono state in gran parte riscritte: nessun valore di risoluzione o filtro è più cablato nel codice, tutto passa dal modulo `DprRenderingMode` e viene impostato dal client a partire da `renderer-config.json`.

- `renderer.resolution`: `ceil` (default del renderer e valore nella configurazione di esempio di Olympus-UI), `device`, `floor` o numero 0,5-4. Olympus-UI passa `device` se la chiave manca. Determina i pixel fisici del canvas (`GetDesiredResolution`).
- `renderer.scaleMode`: `nearest` (default), `linear`, `auto` (= `nearest` a risoluzione intera, `linear` altrimenti). `SetDesiredScaleMode` / `SetDesiredResolutionMode` sono l'unico punto di ingresso.
- `PrepareRenderer` patcha `GlTextureSystem.bindSource`: lo `scaleMode` corrente viene applicato a ogni texture al bind, salvo quelle marcate `nitroFixedScaleMode`; `updateStyle` ignora le sorgenti distrutte. `resize` sincronizza `view.screen` con la texture del canvas.
- `StartDprRenderingModeWatcher`: `matchMedia` sul device pixel ratio; al cambio viene emesso un `resize` e la catena si ricalcola.
- `TextureUtils` forza `GetDesiredImageResolution()` (`ceil(dpr)`, intero) su `extract` e `generateTexture`: le immagini generate (teste, anteprime, texture) non ereditano più la risoluzione frazionaria del renderer e con `image-rendering: pixelated` restano nitide a qualsiasi zoom CSS.
- I decoder di immagini statiche, GIF e canvas animati rispettano `scaleMode` invece di forzare `linear` (Octane): anteprime e zoom stanza non più sfocati.
- `renderer.useBackBuffer` letto dal JSON di configurazione (prima ignorato).

### RoomPreviewer

- `previewCanvasScale`: scala della stanza di anteprima lato engine (2× nell'inventario); la foto di sfondo resta a risoluzione nativa.
- `centerPreviewObject`: furno centrato nella banda visibile del canvas invece che sulla propria tile.
- Oggetti ancorati alzati quando la banda visibile lascia spazio sotto; sfondo che segue lo zoom.
- Foto di sfondo ricampionata su un canvas 2D alla dimensione a cui viene disegnata (dimezzata finché basta, poi un solo passo) e posata su pixel interi: ridotta dalla GPU mescolava due livelli di mip e le diagonali sottili uscivano a perline.

### Superfici e ambiente della stanza

- Superfici predefinite: Arcturus salva `0.0` per «nessuna pittura», prima disegnato con i piani fissi 111 e 201. Ora entrambi si risolvono in `room.default.floor` / `room.default.wall` di `renderer-config.json`. Un id di piano `#rrggbb` disegna i materiali lisci (`floor_64_1`, `wall_64_2`) tinti in quel colore.
- Stile delle superfici per stanza (4835 in ingresso, 4836 in uscita): `RoomSurfaceStyleEvent` → `RoomEngine.updateRoomSurfaceStyle` → modello del room object (`ROOM_FLOOR_ALPHA/TINT`, `ROOM_WALL_ALPHA/TINT`). La tinta viene moltiplicata per l'ombreggiatura del piano canale per canale, quindi le facce mantengono il chiaroscuro; i paesaggi sfumano con la parete. Un quinto intero porta il colore dietro la stanza (`-1` = nero di serie). Uno stile arrivato prima del room object resta in attesa in `RoomData`.
- Ambiente della stanza (4837 in ingresso, 4838 in uscita): correzione colore per stanza, fissa o a ciclo giornaliero guidato dall'orologio dell'hotel accodato al 4837, non da quello del client.
- Il filtro di regolazione della stanza è applicato al display e lascia fuori lo sfondo, con risoluzione `1/scale` sotto 1×.

### Avatar a strati

- La figure string può ripetere un set type (`ch-3030-82.ch-665-92`).
- `AvatarFigureContainer` è una lista ordinata di layer: `getLayers`, `getPartLayers`, `addPartLayer`. Massimo tre strati; esclusi testa, pet e mascotte.
- Struttura, download degli asset e rendering rispettano l'ordine dei layer.

### Correzioni

- Wall item invisibili con Arcturus: il parser leggeva sette interi aggiuntivi (stack/sit/lay/walk, dimensioni, teleport) inviati solo da Polaris e usciva dal buffer. I campi vengono letti solo se presenti.
- Badge del gruppo preferito: `GroupInformationManager` segue anche `GroupInformationEvent` e invalida lo snapshot (Arcturus invia `HabboGroupBadges` solo all'ingresso in stanza).
- `CatalogPageMessageOfferData`, ramo Arcturus: `haveOffer = true` (campo finale serializzato solo da Polaris); il bottone «Acquista» restava disabilitato.
- Touch: `touchend` → `mouseup` + `click`; il ramo `TOUCH_END → MOUSE_UP` esisteva ma non era raggiungibile.
- Rimosso `TileCursorLogic.isMobileTouchDevice()` (upstream, `pointer: coarse`), che forzava il cursore della casella nascosto su touch. L'anteprima del furno durante lo spostamento usa la posizione del room object (`getRoomObject(...).getLocation()`).
- `room.camera.move.speed` e `follow_user` configurabili.
- Effetti avatar: un override d'azione (`mv`, `std`, `sit`, …) sostituisce solo i frame degli sprite che nomina; gli altri sprite mantengono i frame predefiniti.
- Offset di seduta dichiarati dall'asset per direzione (`logic.model.seatOffsets`); un furno che cambia modello viene ridisegnato nello stesso frame, e cambi di modello consecutivi non spingono più lo slot di aggiornamento dell'avatar oltre l'orologio.
- Protocollo: un pacchetto con un campo non definito, un formato stuff data sconosciuto o una stringa oltre 65535 byte viene scartato invece di disallineare il flusso; lunghezza delle stringhe letta come unsigned short; gli invii cifrati arrivano al server nell'ordine di scrittura.
- Eventi: un listener che fallisce non inghiotte più l'evento; un listener rimosso durante un dispatch non viene chiamato da quel dispatch.
- Sessione: un kick o un ingresso rifiutato durante una riconnessione non va perso; la password della stanza resta in memoria, mai in `sessionStorage`.
- Texture e download: un solo download per immagine di contenuto e per distintivo, con attesa crescente dopo un errore, cache delle immagini limitata, pool delle texture che rilascia i bucket non più usati.
- Audio: ogni furno riproduce la propria istanza del campione, alla propria intonazione.
- I messaggi alla finestra genitore non usano mai la destinazione `*`; una chiave di configurazione non può raggiungere `Object.prototype`.

### Log

- `system.log.console` (default `false`): interruttore unico della diagnostica. Il banner `OLYMPUS` con prefisso `[Olympus]` è sempre visibile.

### Pacchetti aggiunti

Parser e composer registrati in `OlympusMessages.ts`, ciascuno con contract test Vitest (scrittura e rilettura del pacchetto). Struttura dei campi elencata in `protocol/packet-field-contracts.json`. Header condivisi con il plugin.

| Area | Header | Contenuto |
|---|---|---|
| Amici | 4910 | `FriendRooms`: per ogni stanza con amici online id, nome, proprietario, utenti/max e lista degli amici dentro (tab «In stanza» del cassetto) |
| Console | — | spunte di lettura e «sta scrivendo» nella chat privata |
| Messenger | 4900-4906 | conversazioni persistenti: elenco, cronologia, invio con conferma o errore, cursore di lettura, elimina messaggio, svuota conversazione |
| Gram | 4850-4865 | feed dell'app del telefono: post (foto o testo), like, commenti, foto possedute, pubblicazione, notifica dei nuovi post, profilo, segui |
| Menzioni | 4803… | richiesta elenco, menzione ricevuta, segna letto, elimina, preferenze |
| Profilo | 3265 · 2388 · 9415 | `UserProfileParser` con stato online, livello e profilo nascosto; impostazioni del menu «Io»; privacy con quarto flag |
| Blocchi | 485 / 697 / 1886 / 2649 / 366 | lista bloccati (`BlockedUsersManager`), blocca, sblocca, esito |
| Preferenze | 2506 · 818 · 1226 | preferenze chat, indicatore online, `WiredMenuSettingsComposer` (wired whisper) |
| Sessione | 4000 | motivo della disconnessione |
| Filtro parole | 3883 / 3333 · 145 / 68 / 1996 | lettura, aggiunta e rimozione di parole dal filtro personale |
| Chat | 4090 · 4091 | invio GIF, salvataggio messaggio vocale |
| Marketplace | 1228 / 1949 · 2058 / 175 · 1551 | ritira tutte le offerte, svuota cronologia, offerta multipla |
| Stanza | 7022 · 7020 / 7021 · 2208 · 1229 / 438 · 347 | underpass, rimuovi sfondo / pittura, stato coda, stanze ufficiali, `WiredEnvironment` |
| Superfici stanza | 4835 / 4836 | opacità e tinta di pavimento e pareti per stanza, colore dietro la stanza |
| Ambiente stanza | 4837 / 4838 | correzione colore per stanza, fissa o a ciclo giornaliero, con l'orologio dell'hotel |
| Builders Tool | 4830 · 4831 · 4832 · 4833 | `FurniStyle` (alpha, scala, offset, tinta per item), modifica stile, tile camminabile con altezza, stile su tutta la stanza con maschera |
| Wired Tools | — | impostazioni wired della stanza, monitor runtime, variabili utente, inspect / move |
| Catalogo / HC | 352 · 9360 | conferma estensione HC, hot looks |
| Distintivi | 2895 / 3228 · 9370 · 9380-9382 | `BadgeInfo` (proprietari, rarità); classifica distintivi: statistiche per badge, sei soglie di rarità, otto classifiche con il rank del giocatore; gestione distintivi dello staff: pagine di distintivi, rarità manuale, caricamento |
| Hotel view | 9409-9414 · 9418 / 9419 | landing (scena, slot, Hall of Fame con il numero di posizioni, voti, salvataggio, reset) e obiettivo di comunità; elenco della cartella degli artwork e caricamento a blocchi di 400000 byte |
| Identità | 7011 · 7015-7019 | nick icon disponibili, acquisto, attivazione, ordine, prefissi, esito |
| Infostand | 1031 | decorazione personalizzata |
| Battle Pass | 4820-4827 | stagione, tier gratuiti e premium, compiti, progresso, riscatto; lettura e salvataggio di stagione, tier e compiti per lo staff |
| SnowStorm | 3419 · 980 / 391 · 444 / 3493 / 3508 · 47 / 2594 / 1769 / 2956 · 1776 / 2691 | gettoni di gioco e relative offerte; avvisi della lobby (partita non trovata, annullata, utente bloccato); classifiche amici, di sempre e dei gruppi; code facoltative con livello di abilità e statistiche |
| Habbicon | 9417 / 9410 | habbicon usato da un giocatore, ritrasmesso alla stanza |
| Statistiche emulatore | 9470 | istantanea delle statistiche per la finestra dello staff |
| Camera | 1982… | foto e miniatura stanza salvate dal plugin |
| Discord | 10300… | richiesta collegamento, stato, scollega |
| Varie | — | valori rari, comandi disponibili con i relativi alias (4050), elimina furni dall'inventario, guardaroba senza limite |

### Struttura

- Pacchetto `@olympus/renderer`, workspace `@olympus/*` (`communication`, `room`, `avatar`, `session`, `utils`, …).
- Il client lo consuma dai sorgenti tramite alias Vite/Vitest/tsconfig: nessuna pubblicazione né build separata. `yarn link` resta supportato.
- Pacchetti custom in `packages/communication/src/messages/{parser,incoming,outgoing}/<area>/`, registrati in `OlympusMessages.ts`.
- Header condivisi con [Olympus-UI-plugin](https://github.com/myaresdev/Olympus-UI-plugin): ogni modifica va replicata in entrambi.
- Rebrand: `@nitrots/*` → `@olympus/*`, `NitroMessages` → `OlympusMessages`, banner console, metadata del package, CI, URL repo su `myaresdev`.

### Altri CMS

- Nessun codice specifico per un CMS: il ticket di sessione viene letto da `sso.ticket`, tutto il resto passa dal WebSocket `socket.url`.
- Messaggi verso la pagina che ospita il client, come in Nitro: `postMessage` di `Nitro_LegacyExternalInterface` + JSON `{ method, params }` (`disconnect`, `heartBeat`, `openPage`, `openExternalLink`, …) e di `Nitro_LegacyExternalGameInterface` (`showGame`, `hideGame`). Facoltativi: una pagina che non li ascolta li ignora; AtomCMS mostra il riquadro «disconnected» su `disconnect`.
- Origine di destinazione: chiave di configurazione `legacy.parent.origin`, altrimenti l'ultima voce di `location.ancestorOrigins`; mai `*`. Dove `ancestorOrigins` manca (Firefox), senza la chiave non parte nessun messaggio.
- Messaggi dalla pagina: accettati dall'origine del client o da `setAllowedOrigins`, e solo per i metodi `cycle*` di `ALLOWED_EXTERNAL_METHODS`.

---

## Installation

npm

```
npm install @olympus/renderer
```

yarn

```
yarn add @olympus/renderer
```

## JSON / JSONC configuration parser

Every configuration file and gamedata file loaded by the renderer (figuredata,
furnidata, productdata, effectmap, avatar actions, etc.) goes through
`@olympus/utils` → `JsonParser.ts`. The parser supports three modes, selected at
the **host build time** through the compile-time constant `__NITRO_JSON_MODE__`:

| Mode     | Behaviour                                                                 |
|----------|---------------------------------------------------------------------------|
| `legacy` | Strict `JSON.parse` only. Comments / trailing commas raise a clear error. |
| `jsonc`  | Strip comments/trailing commas, then use native `JSON.parse`.             |
| `auto`   | Try strict JSON first, fall back to JSONC. Default when the flag is unset.|

URL hints are still honoured: files ending in `.jsonc` (or served with a
`application/jsonc` content-type) always go through JSONC, regardless of mode.

### Wiring the flag into a host

The renderer does **not** ship its own build for the flag — the host application
(typically [Olympus-UI](https://github.com/myaresdev/Olympus-UI.git)) defines it via
its bundler. Example with Vite:

```js
// vite.config.mjs in the host
export default defineConfig({
    define: {
        __NITRO_JSON_MODE__: JSON.stringify('jsonc')   // or 'legacy' / 'auto'
    }
});
```

If the constant is not defined the parser falls back to `auto`. Removed parser
mode values are not mapped; single-quoted strings and unquoted keys must be converted.

### Using the parser directly

```ts
import { parseConfigJson, fetchConfigJson } from '@olympus/utils';

const data  = parseConfigJson<MyConfig>(rawText, '/configuration/ui-config.json');
const data2 = await fetchConfigJson<MyConfig>('/configuration/ui-config.jsonc');
```

Errors carry the source URL and, in `legacy` mode, a hint about switching to
JSONC — making misconfigurations easy to diagnose in production logs.

## Split-aware gamedata loader

`@olympus/utils` also exports `loadGamedata`, the loader that backs every
gamedata consumer in the renderer (FurnitureDataLoader, ProductDataLoader,
EffectAssetDownloadManager, AvatarRenderManager, LocalizationManager). It
accepts either a **single-file URL** (legacy) or a **directory URL** (split
mode) — detected automatically by the trailing slash.

### Directory layout

```
<gamedata-dir>/
  manifest.jsonc            # OPTIONAL — { "tiers": ["core", "custom", "seasonal"] }
  core/
    manifest.jsonc          # REQUIRED — { "files": ["a.jsonc", "b.jsonc", ...] }
    a.jsonc
    b.jsonc
  custom/                   # OPTIONAL tier
    manifest.jsonc
    overrides.jsonc
  seasonal/                 # OPTIONAL tier
    manifest.jsonc
    xmas.jsonc
```

If the directory `manifest.jsonc` is absent, the loader falls back to the
default tier order `core → custom → seasonal`. Each tier is skipped silently
if its `manifest.jsonc` is missing.

### Merge semantics

`mergeGamedata(a, b)` (also exported) implements the rules below; tiers and
files within a tier are merged in order, with later layers overriding
earlier ones:

| Combination                              | Result                                       |
|------------------------------------------|----------------------------------------------|
| Two plain objects                        | recursive merge, key by key                  |
| Two arrays of objects sharing an id key  | merged by id (later overrides earlier)       |
| Two arrays without an id key             | concatenated                                 |
| Anything else                            | later value wins                             |

Recognised id keys (in priority order): `id`, `classname`, `name`. Pass
`mergeArrayIdKeys` in the options object to extend or override them.

### Programmatic usage

```ts
import { loadGamedata, mergeGamedata } from '@olympus/utils';

// host code never needs to care whether the URL is split or not
const furnidata = await loadGamedata('https://example.com/gamedata/furnidata/');

// merge ad-hoc if you load tiers manually
const merged = mergeGamedata(coreData, customData);
```

A CLI splitter for legacy single-file gamedata lives in the Olympus-UI client
repo at `scripts/split-gamedata.mjs` — see the Olympus-UI README for usage.
