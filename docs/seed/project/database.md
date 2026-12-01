---
title: Database
order: 3
autoKey: database
---
## Notes

- PostgreSQL through Prisma 7. The schema is `prisma/schema.prisma`.
- **Making a migration** (`migrate dev` won't run in a non-interactive shell):

```bash
mkdir prisma/migrations/$(date +%Y%m%d%H%M%S)_name
npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script > prisma/migrations/<folder>/migration.sql
npx prisma migrate deploy && npx prisma generate
```

- Then restart `npm run dev`.
- Seeds: `npm run db:seed` (taxonomy, accounts from `.env`, starter sheets, billing data) and `npm run docs:seed`.
