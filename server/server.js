const app = require('./app');
const migrate = require('./migrate');

const PORT = process.env.PORT || 3000;

migrate()
    .then(() => {
        app.listen(PORT, '0.0.0.0', () => console.log(`Server started on http://0.0.0.0:${PORT}`));
    })
    .catch((err) => {
        console.error('Миграция не применилась:', err);
        process.exit(1);
    });