const express = require('express');
const { Pool } = require('pg');
const redis = require('redis');
const { nanoid } = require('nanoid');

const app = express();
app.use(express.json());

// PostgreSQL connection using environment variables
const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

// Redis connection
const redisClient = redis.createClient({
    socket: {
        host: process.env.REDIS_HOST,
        port: process.env.REDIS_PORT,
    }
});

redisClient.on('error', err => console.log('Redis Client Error', err));
redisClient.connect();

// Health check endpoint
app.get('/health', async (req, res) => {
    try {
        await pool.query('SELECT 1');
        const redisPing = await redisClient.ping();
        res.json({
            status: 'healthy',
            postgres: 'connected',
            redis: redisPing === 'PONG' ? 'connected' : 'disconnected'
        });
    } catch (err) {
        res.status(500).json({
            status: 'unhealthy',
            error: err.message
        });
    }
});

// Create short URL
app.post('/shorten', async (req, res) => {
    const { url } = req.body;

    if (!url) {
        return res.status(400).json({ error: 'URL is required' });
    }

    try {
        const shortCode = nanoid(8);

        // Store in postgres
        await pool.query(
            'INSERT INTO urls (short_code, original_url, created_at) VALUES ($1, $2, NOW())',
            [shortCode, url]
        );

        // Cache in Redis
        await redisClient.setEx(shortCode, 3600, url);

        res.json({
            shortCode,
            shortUrl: `http://localhost:3000/${shortCode}`,
            originalUrl: url
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Redirect to original URL
app.get('/:shortCode', async (req, res) => {
    const { shortCode } = req.params;

    try {
        //Try Redis cache first
        let originalUrl = await redisClient.get(shortCode);

        if (originalUrl) {
            console.log('Cache HIT for', shortCode);
            // Update click count asynchronously
            pool.query('UPDATE urls SET clicks = clicks + 1 WHERE short_code = $1', [shortCode]);
            return res.redirect(originalUrl);
        }

        // Cache MISS - query Postgres
        console.log('Cache MISS for', shortCode);
        const result = await pool.query(
            'UPDATE urls SET clicks = clicks + 1 WHERE short_code = $1 RETURNING original_url',
            [shortCode]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'URL not found'});
        }

        originalUrl = result.rows[0].original_url;

        // Store in cache for next time
        await redisClient.setEx(shortCode, 3600, originalUrl);

        res.redirect(originalUrl);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get stats for a short URL
app.get('/stats/:shortCode',async (req, res) => {
    const { shortCode } = req.params;

  try {
    const result = await pool.query(
      'SELECT * FROM urls WHERE short_code = $1',
      [shortCode]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'URL not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
