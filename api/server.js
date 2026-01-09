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
            error:err.message
        });
    }
});