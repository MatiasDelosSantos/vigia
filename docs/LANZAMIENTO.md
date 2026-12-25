# Lanzamiento de Vigía: textos listos para publicar

Los textos van en inglés porque el público está ahí. Publicalos desde tus cuentas, de a uno por día,
y quedate una o dos horas contestando comentarios: eso pesa más que el texto.

Enlace principal para todos: https://vigia.coredls.cloud/upgrade/npm/next/14-to-15
(muestra lo único que nadie más hace: qué se rompe al subir de versión).

---

## 1. Hacker News (Show HN)

Dónde: https://news.ycombinator.com/submit — martes a jueves, 9 a 11 de la mañana hora del este de EE. UU.

**Title**

    Show HN: Vigia – what breaks when you upgrade an npm package, from its types

**URL**

    https://vigia.coredls.cloud/upgrade/npm/next/14-to-15

**Primer comentario (pegalo vos apenas se publique)**

    Hi HN. I built this because coding agents kept writing code against APIs that had
    changed after their training cutoff (cookies() becoming async in Next 15, for example).

    Vigia downloads the published tarballs of two versions of a package, reads only the
    .d.ts files with the TypeScript compiler API (it never runs package code), and diffs the
    exported surface: removed exports, changed signatures, changed class members, new
    @deprecated tags, plus engines and peerDependencies changes.

    It also answers a few related questions with a date and a source on every fact:
    latest version, per-version vulnerabilities (OSV), the newest version compatible with
    Node 18 / React 18 / Python 3.8, and end-of-life dates for about 480 products.

    There is a REST API and an MCP server, both free and without signup. Around 40,000
    packages across npm, PyPI, crates.io and Packagist are tracked; upgrade reports are
    precomputed for the most popular npm packages and built on demand for the rest.

    Limits I know about: the diff is only as good as the package's types, so untyped
    packages fall back to @types/* or get nothing; runtime behaviour changes that keep the
    same signature are invisible to it; Python and Rust get version and requirement data
    but no API diff yet.

    Code is AGPL: https://github.com/MatiasDelosSantos/vigia
    I would like to hear where the diff is wrong or noisy.

---

## 2. Reddit

Dónde: r/ClaudeAI, r/mcp y r/cursor (uno por día, no el mismo día; leé las reglas de cada uno
sobre autopromoción antes de publicar).

**Title**

    I made a free MCP server that tells the agent what breaks before it upgrades a dependency

**Texto**

    My agent kept writing Next 14 code in a Next 15 project, so I built a server that
    checks facts before it writes: what changed between two versions of a package
    (removed exports, changed signatures, new deprecations, read from the published
    TypeScript types), whether an exact version has known vulnerabilities, which is the
    newest version compatible with your Node / React / Python, and whether a runtime is
    past end of life.

    No signup, no API key:

        claude mcp add --transport http vigia https://vigia.coredls.cloud/mcp

    Example of the upgrade report: https://vigia.coredls.cloud/upgrade/npm/next/14-to-15

    Source (AGPL): https://github.com/MatiasDelosSantos/vigia

    It is a one-person project. I am mostly looking for cases where the report is wrong
    or misses something, so I can fix them.

---

## 3. dev.to (artículo corto)

**Title**

    Your coding agent's knowledge of npm stopped at its training cutoff. Here is a fix.

**Esqueleto** (yo lo desarrollo completo cuando me digas que lo vas a publicar)

1. El problema, con un ejemplo real: `cookies()` pasó a ser asíncrono en Next 15.
2. Cómo se detecta sin ejecutar código: comparar los `.d.ts` de dos versiones.
3. Tres consultas concretas con su salida (upgrade, compatible, eol).
4. Cómo conectarlo a Claude Code, Cursor y VS Code.
5. Límites conocidos.

---

## Qué no hacer

- No pedir votos ni publicar desde varias cuentas: HN y Reddit lo detectan y entierran el enlace.
- No publicar los tres el mismo día.
- No prometer cosas que el servicio no hace (los límites están escritos arriba a propósito).
