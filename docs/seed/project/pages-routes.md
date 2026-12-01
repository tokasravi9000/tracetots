---
title: Pages & routes
order: 2
autoKey: routes
---
## Notes

Access levels come from `src/proxy.ts` (optimistic) and the data access layer `src/lib/auth/dal.ts` (`requireUser`, `requireAdmin`). That second check is the one that counts: every admin page and admin action calls `requireAdmin()` itself.
