# Chess Arena

A responsive, static chess website built with plain HTML, CSS and JavaScript. No build step is required. It preserves the supplied chess rules engine and AI.

## Features
- Landing page and separate game setup flow
- Play against seven AI difficulty levels (AI search runs in a Web Worker where supported)
- Local two-player games
- Private online rooms using PeerJS peer-to-peer data connections; share the five-character room code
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
