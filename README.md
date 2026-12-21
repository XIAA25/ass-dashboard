# ass-dashboard

Frontend of **the ASS** (Arcade Scheduling System), a queueing system for home arcades. A single-page app
that players open on their phones: React, TypeScript, Vite, Tailwind CSS and TanStack Query.

It talks to the backend ([ass-orchestrator](https://github.com/XIAA25/ass-orchestrator)) only through its HTTP
API, served from the same origin: in production nginx serves the app and forwards `/api` to the backend; in
development the Vite dev server does the same.

The admin can brand the installation (name, primary and secondary colours, logo) from the dashboard; every screen
follows it, in the light or dark theme each player picks.

## Running it

The whole system (database, backend, dashboard) starts from the stack repository:
[arcade-scheduling-system](https://github.com/XIAA25/arcade-scheduling-system). Players then open
`http://<that PC's address>/`.

To work on the dashboard with live reload, start the stack (the backend must answer on http://localhost:8080),
then:

```bash
npm install
npm run dev        # http://localhost:5173
```

See [DESIGN.md](DESIGN.md) for the design system (tokens, components, layout) and [AGENTS.md](AGENTS.md) for
the commands and the rules the code follows.

## License

MIT, see [LICENSE](LICENSE).
