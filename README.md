# 🔐 auth-microservice

A Dockerized Node.js Authentication Microservice with 
JWT, SQLite, Nginx, and automated CI/CD on AWS EC2.

## 🚀 Tech Stack

- Node.js + Express
- SQLite (better-sqlite3)
- JWT Authentication
- bcryptjs Password Hashing
- Docker
- Nginx Reverse Proxy
- GitHub Actions CI/CD
- AWS EC2

## 📋 API Endpoints

| Method | Endpoint      | Auth     | Description        |
|--------|---------------|----------|--------------------|
| GET    | /             | None     | API info           |
| GET    | /health       | None     | Health check       |
| POST   | /auth/login   | None     | Login + get token  |
| GET    | /auth/me      | Token    | Get profile        |
| GET    | /auth/admin   | Admin    | Admin only route   |
| GET    | /auth/editor  | Editor   | Editor only route  |
| GET    | /auth/viewer  | Viewer   | Viewer only route  |

## 🔑 Test Users

| Email                  | Password   | Privileges              |
|------------------------|------------|-------------------------|
| admin@example.com      | admin123   | admin, read, write, delete |
| editor@example.com     | editor123  | read, write             |
| viewer@example.com     | viewer123  | read                    |

## 🐳 Run with Docker

# Build image
docker build -t auth-microservice .

# Run container
docker run -d -p 3000:3000 --name auth-microservice \
  -e JWT_SECRET=your_secret \
  auth-microservice

## 🔁 CI/CD Flow

Push Code → GitHub Actions → SSH into EC2 → Docker Build → Deploy

## 🏗️ Architecture

Developer
    ↓
GitHub Repository
    ↓
GitHub Actions (CI/CD)
    ↓
AWS EC2 (Ubuntu)
    ↓
Docker Container
    ↓
Nginx Reverse Proxy
    ↓
Auth Microservice API