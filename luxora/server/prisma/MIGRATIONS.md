# Database migrations

The Prisma schema is the source of truth. To create a reviewed SQL migration after changing the schema:

```bash
npx prisma migrate dev --name descriptive_change
```

Commit the generated `prisma/migrations/` directory. In a deployment pipeline with committed migrations, use:

```bash
npx prisma migrate deploy
```

The Docker development image uses `prisma db push` for a convenient first boot of this take-home starter. For a production release, switch the container command to `prisma migrate deploy` after generating and committing migrations.
