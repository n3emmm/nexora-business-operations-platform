# Backup and recovery

Work from the **V1.1** folder only. A backup contains account hashes and business data. Protect the directory with local OS permissions. Never upload it. Finish administrator rotation before taking a backup.

### Native

```powershell
node backup.js backup beforeDemo
```

The tool takes a SQLite snapshot into a fresh staging file, removes sessions, checks integrity and foreign keys and copies exclusively to data/beforeDemo.sqlite. A name must contain only letters, digits or underscores. Existing destinations are refused. A hard shutdown during copying may leave a partial file. Always verify it by restoring into an isolated directory before relying on it.

For a non-destructive restore use a freshly extracted V1.1 copy in a different directory under NEXORA. From that new root, create data with the privacy helper, copy **only** the verified backup into it, then run

```powershell
node --input-type=module -e "import {privateDir} from './private.js'; privateDir('data')"
# Place the verified beforeDemo.sqlite snapshot into this new data directory.
node backup.js restore beforeDemo
$env:PORT='4328'
node server.js
```

A V1.1 restore uses the prior account password. A V1 restore requires the rotation procedure below. Check counts, financial statements and the latest incident before using a restored copy. The test harness checks native restored login and storage in new directories. Use Ctrl+C to stop the isolated server.

### Upgrade a V1 copy

1. Take V1 offline first. Preserve the original files together with the matching WAL. Never use the exposed V1 login. Do not move the application into the V1 folder.
2. Work with an authorized, verified SQLite backup of the old demonstration only. If there is no backup, create a read-only source snapshot in a fresh **V1.1** folder from the known stopped V1 database. Do not copy a live .sqlite file without its WAL. For a synthetic V1 in the parent directory use

```powershell
node --input-type=module -e "import {privateDir} from './private.js'; import {copy} from './backup.js'; privateDir('data'); await copy('../data/demo.sqlite','data/legacy.sqlite')"
node backup.js restore legacy
node server.js
```

3. The migration never needs the V1 key. Do not copy initial.key. A V1-only directory containing that file is refused. Upgrading the copy clears sessions, replaces the original admin hash and preserves original prices, records and references. Unknown shipping costs remain unknown. Follow README to rotate the new bootstrap credential. Review any other administrators before allowing access. Rollback means retaining the untouched source offline. No downgrade is offered.

### Compose

```powershell
docker compose exec -T -w /home/node dashboard node /opt/nexora/backup.js backup beforeDemo
```

For isolated recovery, copy the snapshot into the data folder of a separate native release using docker compose cp, then run the restore procedure. Never replace a mounted database in use. This protects application data only. The private n8n volume and its matching staging secrets are separate assets. The credential store is encrypted. Execution data can contain request headers in clear text, so protect the whole volume and all backups. Restart persistence was exercised for both services. Full disaster recovery of the n8n editor volume was not exercised.

### Demo reset

The optional reset-demo.ps1 checks the target and archives the whole native data folder only after explicit ARCHIVE DEMO confirmation. Do not bypass PowerShell execution policy. If scripts are blocked, extract another clean copy and use a different port. For a new Compose fixture choose a new COMPOSE_PROJECT_NAME, staging directory and port pair. Never delete an existing volume to reset a demonstration.
