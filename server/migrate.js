const fs = require('fs');
const path = require('path');
const pool = require('./db');

async function migrate() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS schema_migrations (
            id TEXT PRIMARY KEY,
            applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `);

    const dir = path.join(__dirname, 'migrations');
    const files = fs.readdirSync(dir).filter((name) => name.endsWith('.sql')).sort();

    for (const file of files) {
        const applied = await pool.query('SELECT 1 FROM schema_migrations WHERE id = $1', [file]);
        if (applied.rowCount) continue;

        const sql = fs.readFileSync(path.join(dir, file), 'utf8');
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            await client.query(sql);
            await client.query('INSERT INTO schema_migrations (id) VALUES ($1)', [file]);
            await client.query('COMMIT');
            console.log(`Миграция применена: ${file}`);
        } catch (err) {
            await client.query('ROLLBACK');
            throw err;
        } finally {
            client.release();
        }
    }
}

module.exports = migrate;

if (require.main === module) {
    migrate()
        .then(() => pool.end())
        .catch((err) => {
            console.error('Миграция не применилась:', err);
            process.exit(1);
        });
}
