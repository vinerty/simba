const { Pool } = require('pg');
require('dotenv').config();

function poolConfig() {
    if (process.env.DATABASE_URL) {
        const url = process.env.DATABASE_URL;
        const sslOff = process.env.DB_SSL === 'false' || /sslmode=disable/i.test(url);
        return {
            connectionString: url,
            ssl: sslOff ? false : { rejectUnauthorized: false },
        };
    }

    return {
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT || 5432),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
    };
}

const pool = new Pool(poolConfig());

pool.connect((err, client, release) => {
    if (err) {
        return console.error('Ошибка подключения к БД:', err.message);
    }
    console.log('Подключение к БД успешно!');
    release();
});

module.exports = pool;
