const { Pool } = require('pg');
require('dotenv').config();


const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false
    }
});

pool.connect((err, client, release) => {
    if (err) {
        return console.error('Ошибка подключения к БД:', err.message);
    }
    console.log('Подключение к БД успешно!');
    release();
});

module.exports = pool;
