# Chess Arena

A responsive, static chess website built with plain HTML, CSS and JavaScript. No build step is required. It preserves the supplied chess rules engine and AI.

## Features
- Landing page and separate game setup flow
- Play against seven AI difficulty levels (AI search runs in a Web Worker where supported)
- Private online 1v1 rooms using PeerJS peer-to-peer data connections; share the five-character room code
- Online four-player rooms for four remote devices, with host-relayed moves and seat assignment
- Responsive board, legal move highlighting, promotion picker, move list, board flip, clocks and draw/resign controls
- Built-in variants: Standard, Chess960, King of the Hill, Three-Check, Crazyhouse, Atomic, Antichess, Horde and Racing Kings

## Deploy on GitHub Pages
1. Upload **all files in this folder** to the root of a GitHub repository.
2. Open **Settings → Pages**.
3. Select **Deploy from a branch**, choose `main` and `/ (root)`, then Save.
4. Open the published Pages URL over HTTPS.

## Online multiplayer notes
Online rooms use PeerJS 1.5.4 loaded from unpkg and the public PeerJS cloud signaling service. Once connected, moves are sent peer-to-peer. Both players need internet access and the PeerJS service must be reachable. This is lightweight room-based play, not an account system or ranked matchmaking service. The room code is an unlisted room identifier; don't treat it as authentication for private or competitive play. A production service should use a self-hosted signaling server, server-side move validation, reconnect/resume, abuse protection and authoritative clocks.

For best results, open the site using its GitHub Pages HTTPS URL. `file://` local preview may block workers or networking; use a local static server instead.

## Run locally
From this directory, run `python3 -m http.server 8000` and visit `http://localhost:8000`.

## Test the rules engine
With Node.js installed, run `node test.js`.

## Project files
- `index.html`, `style.css`, `app.js`: interface and game flow
- `engine.js`: original chess rules engine
- `ai.js`, `worker.js`: original computer opponent and worker wrapper
- `custom.js`: extension point for custom variants
- `test.js`: original perft regression tests

## Latest Arcade update
- Redesigned the home screen with quick-launch tiles for classic chess, online four-player chess, the daily gauntlet, and leaderboard.
- Standard chess uses one shared piece glyph set for both sides; only the finish/color changes between White and Black.
- Removed local human-vs-human play. Human matches are online; solo play is against bots.
- Added online four-player rooms on a 14×14 cross-shaped board. The room creator is Red; up to three friends join with the room code and are assigned Blue, Yellow, and Green. Moves are relayed by the room host. Pawns advance toward the center, promote to queens at the far edge, and capturing a king eliminates that army. The last remaining army wins.
- Four-player rooms use PeerJS public cloud signaling and a host-authoritative peer relay. This is private friend-room play, not ranked matchmaking or a hardened competitive server. The arcade ruleset does not implement check or castling.

## Season 01 update
- AI opponents now have a deliberate minimum response delay (about 1.25 seconds, increasing with difficulty) so moves are readable rather than near-instant.
- Trainer League adds a seven-rival solo campaign. Defeat each trainer to unlock the next and earn 90 XP.
- Arena Season Pass adds 20 free reward tiers. Season XP is cumulative and does not decrease when shop currency is spent.
- Puzzle Rush is a playable board-based mate-in-one challenge with three lives, rather than another multiple-choice quiz.
- The home screen, arcade, trainer cards, pass track, and puzzle UI received a visual refresh.

Progress for the trainer campaign, season pass claims, and arcade cosmetics is saved in this browser's local storage. It is not yet synced across devices or accounts. The existing daily leaderboard remains local to this browser.

## Season 01 interface refresh
- Promoted Trainer League, Puzzle Rush, and Season Pass into large featured cards directly beneath the home hero.
- Simplified the quick-launch row to everyday play actions and Daily Gauntlet.
- Rebuilt Check or Not? as a six-position visual board-reading challenge. Players inspect a real chessboard and identify whether White, Black, or neither king is in check.
- Added a visible AI thinking state and a longer minimum think delay that scales with difficulty (about 2.6–5.2 seconds before the move is played, plus any search time).
- Applied a unified visual refresh across the home page, menus, arcade, and match screens.


## Ability Arena

- Forge up to three named abilities by combining an automatic trigger with custom effect modules.
- Triggers: after your move, when you capture a piece, when you give check, or when either side captures.
- Effect modules: gain 1 or 2 energy, shield the piece you just moved, or combine an energy gain with a shield.
- Choose whether each ability triggers once or twice per game. Each trigger/effect/limit combination has a calculated point cost; decks are capped at 8 points.
- Effects trigger automatically during online Ability Arena matches. This is a safe, controlled effect composer rather than an arbitrary JavaScript editor.
- Create or join a private online Ability Arena room with a room code. Each player brings their own locally saved deck; decks do not sync between devices.

Ability Arena is an experimental first release. It uses the existing PeerJS private-room connection and has not been load-tested across multiple browsers/devices.

### Ability Forge: custom trigger + effect combinations
- Abilities are now built by combining a trigger condition with an effect, rather than selecting a fixed prebuilt card.
- Trigger conditions: after your move, when you capture, when you give check, or when either side captures.
- Effects: gain energy, gain extra energy, shield the piece you just moved, or combine an energy gain with a shield.
- Choose whether the ability can trigger once or twice per game. Every combination has a point cost; decks remain limited to 3 cards and 8 total points.
- Triggered effects activate automatically in online Ability Arena matches. This is a controlled effect builder, not an arbitrary JavaScript/code editor; that keeps custom cards safe and testable.
