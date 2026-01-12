# URL Shortener with Docker

A simple URL shortener service built with Node.js, Express, PostgreSQL, and Redis, fully containerized using Docker Compose.

## Features

- Shorten long URLs into compact short codes
- Redirect short URLs to original URLs
- Caching with Redis for fast lookups
- PostgreSQL database for persistent storage
- Health check endpoint
- Click tracking

## Prerequisites

- Docker
- Docker Compose

## Environment Variables

Create a `.env` file in the root directory with the following variables:

```
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_NAME=url_shortener
API_PORT=3000
REDIS_PORT=6379
```

## Running the Application

1. Clone the repository
2. Create the `.env` file as described above
3. Run `docker-compose up --build`

The API will be available at `http://localhost:3000`

## API Endpoints

### Health Check
- **GET** `/health`
  - Returns the health status of the database and Redis connections

### Shorten URL
- **POST** `/shorten`
  - Body: `{"url": "https://example.com"}`
  - Response: `{"shortCode": "abc12345", "shortUrl": "http://localhost:3000/abc12345", "originalUrl": "https://example.com"}`

### Redirect
- **GET** `/:shortCode`
  - Redirects to the original URL and increments click count

## Database Schema

The application uses a PostgreSQL database with the following table:

```sql
CREATE TABLE urls (
    id SERIAL PRIMARY KEY,
    short_code VARCHAR(10) UNIQUE NOT NULL,
    original_url TEXT NOT NULL,
    clicks INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## Stopping the Application

Run `docker-compose down` to stop and remove the containers.

## Development

- API code is in the `api/` directory
- Database initialization script is `init.sql`
- Docker Compose configuration is in `docker-compose.yml`