// Локальний Express-сервер, що роздає статичні файли та надає JSON-API за маршрутом /api/events.

const express = require('express');
const events = require('./events.json');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(express.static(path.join(__dirname, '..')));

app.get('/api/events', (req, res) => 
{
    res.json(events);
});

app.get('/api/events/:id', (req, res) => 
{
    const event = events.find((e) => String(e.id) === req.params.id);

    if (!event) 
        return res.status(404).json({ error: 'Подію не знайдено' });

    res.json(event);
});

app.use('/api', (req, res) => 
{
    res.status(404).json({ error: 'Ендпоінт не знайдено' });
});


if (require.main === module) 
{
    app.listen(PORT, () => 
    {
        console.log(`Сервер запущено на http://localhost:${PORT}`);
    });
}

module.exports = app;