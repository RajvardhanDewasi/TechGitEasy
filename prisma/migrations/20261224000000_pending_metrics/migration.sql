-- Imported snapshots have no semantic measurements yet.
ALTER TABLE "RepositorySnapshot" ALTER COLUMN "functionCount" DROP NOT NULL,
ALTER COLUMN "dependencyCount" DROP NOT NULL;
