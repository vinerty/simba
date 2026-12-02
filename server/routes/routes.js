const express = require('express');
const pool = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();


router.get('/', requireAuth, async (req, res) => {
    try {
     
        const routesRes = await pool.query(
            'SELECT * FROM routes WHERE user_id = $1 ORDER BY created_at DESC', 
            [req.user.id]
        );
        const routes = routesRes.rows;

   
        for (let route of routes) {
            const itemsRes = await pool.query(
                `SELECT a.name 
                 FROM route_items ri
                 JOIN attractions a ON ri.attraction_id = a.id
                 WHERE ri.route_id = $1 
                 ORDER BY ri.position ASC`,
                [route.id]
            );
            route.items = itemsRes.rows.map(r => r.name);
        }

        res.json(routes);
    } catch (e) {
        console.error('Ошибка при получении маршрутов:', e);
        res.status(500).json({ error: 'Ошибка БД' });
    }
});

router.post('/', requireAuth, async (req, res) => {
    const { name, days, total_price, places } = req.body; 
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

       
        const routeRes = await client.query(
            'INSERT INTO routes (user_id, name, days, total_price, paid) VALUES ($1, $2, $3, $4, $5) RETURNING id',
            [req.user.id, name, days, total_price, false]
        );
        const routeId = routeRes.rows[0].id;

        if (places && places.length > 0) {
            for (let i = 0; i < places.length; i++) {
                const placeName = places[i].name;
                
  
                const attractionRes = await client.query('SELECT id FROM attractions WHERE name = $1', [placeName]);
                let attractionId;

                if (attractionRes.rows.length > 0) {
                    attractionId = attractionRes.rows[0].id;
                } else {
              
                    const newAttraction = await client.query(
                        'INSERT INTO attractions (name, duration_hours, price) VALUES ($1, $2, $3) RETURNING id',
                        [placeName, places[i].time || 1, places[i].price || 0]
                    );
                    attractionId = newAttraction.rows[0].id;
                }

    
                await client.query(
                    'INSERT INTO route_items (route_id, attraction_id, position) VALUES ($1, $2, $3)',
                    [routeId, attractionId, i + 1]
                );
            }
        }

        await client.query('COMMIT');
        res.status(201).json({ id: routeId, message: 'Маршрут создан' });

    } catch (e) {
        await client.query('ROLLBACK');
        console.error('Ошибка при создании маршрута:', e);
        res.status(500).json({ error: 'Ошибка создания маршрута' });
    } finally {
        client.release();
    }
});


router.post('/:id/pay', requireAuth, async (req, res) => {
    const routeId = req.params.id;

    const { card_last4, booking_date } = req.body; 

    try {
        const route = await pool.query('SELECT * FROM routes WHERE id = $1 AND user_id = $2', [routeId, req.user.id]);
        
        if (route.rows.length === 0) {
            return res.status(404).json({ error: 'Маршрут не найден' });
        }

        const amount = route.rows[0].total_price;

   
        await pool.query(
            'INSERT INTO payments (route_id, amount, card_last4, status) VALUES ($1, $2, $3, $4)',
            [routeId, amount, card_last4 || '0000', 'paid']
        );

        await pool.query(
            'UPDATE routes SET paid = TRUE, booking_date = $2 WHERE id = $1', 
            [routeId, booking_date || 'Не указано'] 
        );

        res.json({ success: true, message: 'Оплачено' });
    } catch (e) {
        console.error('Ошибка при оплате:', e);
        res.status(500).json({ error: 'Ошибка оплаты' });
    }
});

router.delete('/:id', requireAuth, async (req, res) => {
    try {
        await pool.query('DELETE FROM routes WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
        res.json({ success: true });
    } catch (e) {
        console.error('Ошибка при удалении:', e);
        res.status(500).json({ error: 'Ошибка удаления' });
    }
});

module.exports = router;