const express = require('express');
const pool = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const bcrypt = require('bcryptjs');

const router = express.Router();

router.use(requireAuth, requireAdmin);

router.get('/users', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id, name, email, role, status, created_at FROM users ORDER BY id ASC'
        );
        res.json(result.rows);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Ошибка при получении пользователей' });
    }
});


router.patch('/users/:id', async (req, res) => {
    const { status, role } = req.body;
    try {
        const result = await pool.query(
            'UPDATE users SET status = COALESCE($1, status), role = COALESCE($2, role) WHERE id = $3 RETURNING id',
            [status, role, req.params.id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }
        res.json({ success: true });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Ошибка обновления пользователя' });
    }
});

router.post('/users', async (req, res) => {
    const { name, email, password, role, status } = req.body;

    if (!password || password.length < 6) {
        return res.status(400).json({ error: 'Пароль должен быть минимум 6 символов' });
    }

    try {
        const passwordHash = await bcrypt.hash(password, 10); 
        
        const result = await pool.query(
            'INSERT INTO users (name, email, password_hash, role, status) VALUES ($1, $2, $3, $4, $5) RETURNING id, name, email, role, status',
            [name, email, passwordHash, role || 'user', status || 'active']
        );
        res.status(201).json(result.rows[0]);
    } catch (e) {
        if (e.code === '23505') return res.status(400).json({ error: 'Email уже существует' });
        console.error(e);
        res.status(500).json({ error: 'Ошибка добавления пользователя' });
    }
});


router.delete('/users/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM users WHERE id = $1', [req.params.id]);
        res.json({ success: true });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Ошибка удаления пользователя' });
    }
});


router.get('/routes', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT r.*, u.name as user_name, u.email as user_email 
            FROM routes r 
            JOIN users u ON r.user_id = u.id 
            ORDER BY r.created_at DESC
        `);
        res.json(result.rows);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Ошибка при получении маршрутов' });
    }
});


router.delete('/routes/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM routes WHERE id = $1', [req.params.id]);
        res.json({ success: true });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Ошибка удаления маршрута' });
    }
});


router.get('/payments', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT p.*, r.name as route_name, u.email as user_email 
            FROM payments p 
            JOIN routes r ON p.route_id = r.id 
            JOIN users u ON r.user_id = u.id 
            ORDER BY p.created_at DESC
        `);
        res.json(result.rows);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Ошибка при получении платежей' });
    }
});



router.get('/attractions', async (req, res) => {
    try {

        const result = await pool.query('SELECT * FROM attractions ORDER BY id DESC');
        res.json(result.rows);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Ошибка при получении мест' });
    }
});


router.post('/attractions', async (req, res) => {
    const { 
        name, image_url, category, description, infrastructure, location, season, transport, latitude, longitude, price // <--- ДОБАВЛЕНО
    } = req.body;

    if (!name || !image_url) {
        return res.status(400).json({ error: 'Название и фото обязательны' });
    }

    try {
        let categoryId = null;
        if (category) {
            const catRes = await pool.query('SELECT id FROM categories WHERE name = $1', [category]);
            if (catRes.rows.length > 0) categoryId = catRes.rows[0].id;
        }

        const result = await pool.query(
            `INSERT INTO attractions 
             (name, image_url, category, category_id, description, infrastructure, location, season, transport, latitude, longitude, price) 
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) 
             RETURNING *`,
            [
                name, image_url, category || 'Природа', categoryId, description || null, 
                infrastructure || null, location || null, season || null, transport || null, 
                latitude || null, longitude || null, price || null // <--- ДОБАВЛЕНО
            ]
        );
        res.status(201).json(result.rows[0]);
    } catch (e) {
        console.error('Ошибка добавления:', e);
        res.status(500).json({ error: 'Ошибка добавления места' });
    }
});


router.put('/attractions/:id', async (req, res) => {
    const { id } = req.params;
    const { name, image_url, category, description, infrastructure, location, season, transport, latitude, longitude, price } = req.body; // <--- ДОБАВЛЕНО

    try {
        const result = await pool.query(
            `UPDATE attractions 
             SET name = $1, image_url = $2, category = $3, description = $4, infrastructure = $5, 
                 location = $6, season = $7, transport = $8, latitude = $9, longitude = $10, price = $11
             WHERE id = $12 RETURNING *`,
            [name, image_url, category, description, infrastructure, location, season, transport, latitude, longitude, price, id]
        );

        if (result.rows.length === 0) return res.status(404).json({ error: 'Место не найдено' });
        res.json(result.rows[0]);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Ошибка обновления места' });
    }
});

router.delete('/attractions/:id', async (req, res) => {
    const id = req.params.id;
    try {

        await pool.query('DELETE FROM route_items WHERE attraction_id = $1', [id]);
        

        await pool.query('DELETE FROM attractions WHERE id = $1', [id]);
        
        res.json({ success: true });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Ошибка удаления места' });
    }
});

module.exports = router;