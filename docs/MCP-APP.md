# Martine dans Claude (MCP App)

Martine s'affiche dans une conversation Claude grâce à une MCP App : un serveur MCP dont les outils montrent l'application dans la conversation, au lieu de répondre en texte. Ce document est écrit au niveau produit ; ce qui est propre à ce dépôt est en annexe.

## 1. Ce que l'utilisateur voit

1. Dans Claude, il demande par exemple « montre-moi la méthode du trend report » ou « ouvre Martine ».
2. Claude appelle un outil de Martine ; Martine s'affiche dans la conversation, sur la bonne page, avec une barre fine : *Full screen* et *Open in a new tab*.
3. Il navigue dans Martine comme ailleurs (la sidebar est repliée par défaut, pour la place).

Martine s'ouvre sur le MVP, sauf si l'utilisateur demande la vision.

## 2. Les outils

| Outil | Ce qu'il fait | Vue |
| --- | --- | --- |
| `open_martine` | Ouvre Martine sur une page (les types d'étude par défaut) ; `show` : `mvp` ou `vision` | oui |
| `show_study_type` | Ouvre la méthode d'un type d'étude (ses phases, tâches, outils, skills, documentation) | oui |
| `list_study_types` | Liste les types d'étude (id, famille, propriétaire, version, taille), pour que Claude choisisse | non |

## 3. Brancher Martine dans Claude

Claude, Settings, Connectors, *Add custom connector*, avec l'adresse :

`https://<adresse de Martine>/mcp?key=<code d'accès>`

Le code d'accès est celui du prototype (`MARTINE_ACCESS_CODE`). Il ne doit pas circuler hors de l'équipe : qui a l'adresse du connecteur a accès au prototype. Les connecteurs personnalisés demandent un abonnement Claude payant (Pro, Max, Team ou Enterprise) ; dans une organisation, un administrateur peut devoir l'autoriser.

## 4. Sécurité et limites

- La vue tourne dans un cadre isolé de Claude ; elle ne peut charger que Martine (son adresse est la seule autorisée).
- Martine, dans ce cadre, se connecte avec un jeton dérivé du code d'accès, jamais le code lui-même ; le cookie est cloisonné à ce cadre.
- L'état de la démo (rôle, MVP ou vision, ajouts) est propre au cadre : il ne partage pas celui de Martine ouverte dans un onglet.
- À vérifier dans Claude lui-même : le prototype a été testé avec un hôte MCP Apps simulé, pas encore dans claude.ai (il faut une adresse publique).

## Annexe : dans ce dépôt

- Serveur : `src/app/mcp/route.ts` (HTTP « streamable », sans état, une instance par requête) et `src/features/mcp/server.ts` (outils, ressource `ui://martine/app.html`).
- Vue : `src/features/mcp/view.ts` ; le client MCP Apps (`App`, de `@modelcontextprotocol/ext-apps`) est servi par `src/app/mcp/app.js/route.ts`.
- Connexion du cadre : `src/app/embed/route.ts` (cookie `SameSite=None; Partitioned`), puis la page ; `?show=` est appliqué une fois par `AppShell`.
- `MARTINE_PUBLIC_URL` (facultatif) : l'adresse publique de Martine, si elle diffère de celle que voit le serveur.
