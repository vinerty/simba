const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
require('dotenv').config();


const authRoutes = require('./routes/auth');
const routeRoutes = require('./routes/routes');
const adminRoutes = require('./routes/admin');
const attractionsRouter = require('./routes/attractions');

const app = express();


app.use(cors());
app.use(helmet({
    contentSecurityPolicy: false, 
    crossOriginResourcePolicy: false
}));
app.use(express.json());


app.use(express.static(path.join(__dirname, '..', 'public')));


app.use('/api/auth', authRoutes);
app.use('/api/routes', routeRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/attractions', attractionsRouter);


app.get('/api', (req, res) => {
    res.json({ message: 'API работает!' });
});


app.use((req, res) => {

    if (req.originalUrl.startsWith('/api')) {
        return res.status(404).json({ error: 'Маршрут не найден' });
    }
res.status(404).sendFile(path.join(__dirname, '..', 'public', '404.html'));
});

app.use((err, req, res, next) => {
    console.error(' Ошибка сервера:', err.stack);
    
    if (req.originalUrl.startsWith('/api')) {
        return res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }

res.status(500).sendFile(path.join(__dirname, '..', 'public', '500.html'));
});

module.exports = app;