const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
});

pool.connect((err, client, release) => {
    if (err) {
        return console.error('Ошибка подключения к БД:', err.message);
    }
    console.log('Подключение к БД успешно!');
    release();
});

module.exports = pool;