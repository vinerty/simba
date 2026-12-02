const express = require('express');
const pool = require('../db');
const { requireAuth } = require('../middleware/auth'); 

const router = express.Router();


router.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM attractions ORDER BY id DESC');
        res.json(result.rows);
    } catch (e) {
        console.error('Ошибка при получении мест:', e);
        res.status(500).json({ error: 'Ошибка БД' });
    }
});

router.post('/', requireAuth, async (req, res) => {
    const { 
        name, 
        image_url, 
        category,
        description,
        infrastructure,
        location,
        season,
        transport,
        latitude,
        longitude
    } = req.body;

    if (!name || !image_url) {
        return res.status(400).json({ error: 'Название и фото обязательны' });
    }

    try {
        const result = await pool.query(
            `INSERT INTO attractions 
             (name, image_url, category, description, infrastructure, location, season, transport, latitude, longitude) 
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) 
             RETURNING *`,
            [
                name, 
                image_url, 
                category || 'Природа',
                description || null,
                infrastructure || null,
                location || null,
                season || null,
                transport || null,
                latitude || null,
                longitude || null
            ]
        );
        res.status(201).json(result.rows[0]);
    } catch (e) {
        console.error('Ошибка при добавлении места:', e);
        res.status(500).json({ error: 'Ошибка добавления' });
    }
});


router.delete('/:id', requireAuth, async (req, res) => {
    try {
        await pool.query('DELETE FROM attractions WHERE id = $1', [req.params.id]);
        res.json({ success: true });
    } catch (e) {
        console.error('Ошибка при удалении места:', e);
        res.status(500).json({ error: 'Ошибка удаления' });
    }
});


router.get('/:id/reviews', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT r.*, u.name as author_name 
            FROM reviews r 
            JOIN users u ON r.user_id = u.id 
            WHERE r.attraction_id = $1 
            ORDER BY r.created_at DESC
        `, [req.params.id]);
        res.json(result.rows);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Ошибка получения отзывов' });
    }
});


router.post('/:id/reviews', requireAuth, async (req, res) => {
    const { rating, text } = req.body;
    const attractionId = req.params.id;
    const userId = req.user.id; 

    if (!text || text.trim().length < 3) {
        return res.status(400).json({ error: 'Текст отзыва слишком короткий' });
    }

    try {
        const result = await pool.query(
            `INSERT INTO reviews (attraction_id, user_id, rating, text) 
             VALUES ($1, $2, $3, $4) RETURNING *`,
            [attractionId, userId, rating || 5, text]
        );
        res.status(201).json(result.rows[0]);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Ошибка добавления отзыва' });
    }
});

module.exports = router;