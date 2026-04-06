# 🚀 Customer Communication System (CCS)

A full-stack customer communication platform built with **Vite + React**, **Express.js**, **Node.js**, and **MongoDB**. Supports real-time live chat via Socket.io, a ticket/support system, customer directory, and email management.

---

## 📦 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Vite, React 18, React Router v6, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB + Mongoose ODM |
| Real-time | Socket.io |
| Auth | JWT (JSON Web Tokens) + bcryptjs |
| Email | Nodemailer |
| Dev tooling | Nodemon, Concurrently |

---

## 📁 Project Structure

```
customer-communication-system/
├── package.json              # Root scripts (dev, install:all)
├── server/                   # Express backend
│   ├── index.js              # Entry point + Express/Socket.io setup
│   ├── seed.js               # MongoDB seed script
│   ├── .env.example          # Environment variables template
│   ├── config/
│   │   ├── database.js       # MongoDB connection
│   │   └── socket.js         # Socket.io event handlers
│   ├── models/
│   │   ├── user.model.js
│   │   ├── customer.model.js
│   │   ├── ticket.model.js
│   │   ├── chat.model.js
│   │   └── email.model.js
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── user.controller.js
│   │   ├── customer.controller.js
│   │   ├── ticket.controller.js
│   │   ├── chat.controller.js
│   │   ├── email.controller.js
│   │   └── dashboard.controller.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── user.routes.js
│   │   ├── customer.routes.js
│   │   ├── ticket.routes.js
│   │   ├── chat.routes.js
│   │   ├── email.routes.js
│   │   └── dashboard.routes.js
│   └── middleware/
│       ├── auth.middleware.js
│       └── error.middleware.js
└── client/                   # Vite React frontend
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    └── src/
        ├── App.jsx            # Router + protected routes
        ├── main.jsx
        ├── index.css          # Global styles + Tailwind
        ├── context/
        │   ├── AuthContext.jsx
        │   └── SocketContext.jsx
        ├── services/
        │   └── api.js         # Axios instance + interceptors
        ├── components/
        │   ├── layout/
        │   │   ├── Layout.jsx
        │   │   ├── Sidebar.jsx
        │   │   └── Topbar.jsx
        │   └── ui/
        │       └── index.jsx  # Shared UI components
        └── pages/
            ├── Login.jsx
            ├── Register.jsx
            ├── Dashboard.jsx
            ├── Tickets.jsx
            ├── TicketDetail.jsx
            ├── Chats.jsx
            ├── ChatDetail.jsx
            ├── Customers.jsx
            ├── Emails.jsx
            └── NotFound.jsx
```

---

## ⚡ Quick Start

### 1. Prerequisites

- Node.js >= 18
- MongoDB running locally (`mongodb://localhost:27017`) or a MongoDB Atlas URI

### 2. Install dependencies

```bash
npm run install:all
```

This installs root, server, and client dependencies in one command.

### 3. Configure environment

```bash
cp server/.env.example server/.env
```

Edit `server/.env`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/customer-comm-system
JWT_SECRET=change_this_to_a_long_random_string
JWT_EXPIRES_IN=7d

# Email (Gmail example — use App Password)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password

CLIENT_URL=http://localhost:5173
```

### 4. Seed the database

```bash
cd server && node seed.js
```

Output:
```
🌱 Connected to MongoDB for seeding...
🗑️  Cleared existing data
✅ Created 3 users
✅ Created 5 customers
✅ Created 5 tickets
✅ Created 2 chats
✅ Created 2 emails

🎉 Seed complete! Login credentials:
   Admin  → admin@ccs.com  / password123
   Agent  → alice@ccs.com  / password123
   Agent  → bob@ccs.com    / password123
```

### 5. Run the app

```bash
cd .. && npm run dev
```

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:5000/api |
| Health check | http://localhost:5000/api/health |

---

## 🔌 API Reference

### Authentication

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| POST | `/api/auth/register` | Register new user | Public |
| POST | `/api/auth/login` | Login | Public |
| GET | `/api/auth/me` | Get current user | 🔒 |
| PUT | `/api/auth/password` | Update password | 🔒 |

**Login request:**
```json
POST /api/auth/login
{ "email": "admin@ccs.com", "password": "password123" }
```

**Response:**
```json
{ "token": "eyJ...", "user": { "_id": "...", "name": "Admin", "role": "admin" } }
```

---

### Customers

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| GET | `/api/customers` | List customers (search, status, pagination) | 🔒 |
| POST | `/api/customers` | Create customer | 🔒 |
| GET | `/api/customers/:id` | Get customer by ID | 🔒 |
| PUT | `/api/customers/:id` | Update customer | 🔒 |
| DELETE | `/api/customers/:id` | Delete customer | 🔒 Admin |

**Query params:** `?search=jane&status=active&page=1&limit=20`

---

### Tickets

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| GET | `/api/tickets` | List tickets (filter by status, priority, category) | 🔒 |
| POST | `/api/tickets` | Create ticket | 🔒 |
| GET | `/api/tickets/:id` | Get ticket + comments | 🔒 |
| PUT | `/api/tickets/:id` | Update ticket (status, priority, assignee) | 🔒 |
| POST | `/api/tickets/:id/comments` | Add comment | 🔒 |
| DELETE | `/api/tickets/:id` | Delete ticket | 🔒 Admin |

**Create ticket:**
```json
POST /api/tickets
{
  "title": "Bug: login fails",
  "description": "...",
  "priority": "high",
  "category": "bug",
  "customer": "<customerId>",
  "assignedTo": "<userId>"
}
```

---

### Chats

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| GET | `/api/chats` | List chats | 🔒 |
| POST | `/api/chats` | Start new chat | 🔒 |
| GET | `/api/chats/:id` | Get chat + messages | 🔒 |
| PUT | `/api/chats/:id` | Update chat status | 🔒 |
| POST | `/api/chats/:id/messages` | Send message | 🔒 |

---

### Emails

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| GET | `/api/emails` | List emails | 🔒 |
| POST | `/api/emails/send` | Send email | 🔒 |
| POST | `/api/emails/draft` | Save draft | 🔒 |
| GET | `/api/emails/:id` | Get email | 🔒 |
| DELETE | `/api/emails/:id` | Delete email | 🔒 |

---

### Dashboard

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| GET | `/api/dashboard/stats` | Aggregate stats | 🔒 |

---

## 🔄 Socket.io Events

### Client → Server

| Event | Payload | Description |
|---|---|---|
| `user:join` | `userId` | Register user online |
| `chat:join` | `chatId` | Join a chat room |
| `chat:leave` | `chatId` | Leave a chat room |
| `chat:message` | `{ chatId, content, senderId }` | Send chat message |
| `chat:typing` | `{ chatId, userId, userName, isTyping }` | Typing indicator |

### Server → Client

| Event | Payload | Description |
|---|---|---|
| `users:online` | `[userId, ...]` | Online users list |
| `chat:message` | `{ chatId, message }` | New message |
| `chat:typing` | `{ userName, isTyping }` | Typing indicator |
| `ticket:new` | `ticket` | New ticket created |
| `ticket:updated` | `ticket` | Ticket status changed |
| `notification:new` | `{ type, message }` | General notification |

---

## 🛡️ User Roles

| Role | Access |
|---|---|
| `admin` | Full access — manage users, delete records |
| `agent` | Manage tickets/chats assigned to them |
| `viewer` | Read-only access |

---

## 🌱 Ticket Status Flow

```
open → in_progress → waiting → resolved → closed
```

---

## 📧 Email Setup (Gmail)

1. Enable 2-Factor Authentication on your Google account
2. Go to Google Account → Security → App Passwords
3. Generate an App Password for "Mail"
4. Use it as `EMAIL_PASS` in `.env`

---

## 🚀 Deployment Guide

### GitHub Deployment (Source Code)

1. **Initialize Git Repository:**
   ```bash
   git init
   git add .
   git commit -m "Initial commit for CCS"
   ```
2. **Create a GitHub Repository:** Go to GitHub and create a new public/private repository.
3. **Push Code:**
   ```bash
   git remote add origin https://github.com/yourusername/your-repo-name.git
   git branch -M main
   git push -u origin main
   ```

### Vercel / Render Deployment (Production)

Since this project has a Node.js backend and a Vite React frontend, the best approach is to deploy the backend to Render (Vercel is serverless and not ideal for Socket.io) and the frontend to Vercel.

#### Backend (Render.com)
1. Go to [Render](https://render.com) and create a **Web Service**.
2. Connect your GitHub repository.
3. Configure:
   - Root Directory: `server`
   - Build Command: `npm install`
   - Start Command: `npm start`
4. **Environment Variables:** Add all variables from your `server/.env` file. (Make sure to update `CLIENT_URL` to your future Vercel URL, and `MONGODB_URI` point to MongoDB Atlas).
5. Deploy! Render will give you a backend URL (e.g., `https://ccs-backend.onrender.com`).

#### Frontend (Vercel)
1. Go to [Vercel](https://vercel.com) and click **Add New** -> **Project**.
2. Connect your GitHub repository.
3. Configure:
   - Framework Preset: `Vite`
   - Root Directory: `client`
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. **Environment Variables:**
   - Add `VITE_API_URL` and set it to your Render backend URL (e.g., `https://ccs-backend.onrender.com`).
5. Deploy!

> **Note:** Once the frontend is deployed on Vercel, go back to your Render backend environment variables and change `CLIENT_URL` to your Vercel URL, so CORS and Socket.io allow connections.

---

## 📝 License

MIT
