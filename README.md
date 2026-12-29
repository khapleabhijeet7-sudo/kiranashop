# Optional multiplayer room server
Requires Node.js 18+.
1. `npm install`
2. `npm start`
3. Health check: `http://localhost:3001/health`

This is only a room and movement-broadcast starter. The browser game does not connect to it yet. Before public release, add authentication, room membership checks, server-authoritative game state, input rate limits, persistence, and production CORS configuration.
