# ZoomClone – Production-Ready Video Conferencing App

A complete, production-ready Zoom clone built with **React 18**, **Node.js/Express**, **MongoDB**, **WebRTC**, and **Socket.IO**.

---

## 🌐 Live Links

- **Frontend:** https://zoom-clone-real-time-video-conferen-weld.vercel.app
- **Backend:** https://zoom-clone-real-time-video-conferencing.onrender.com
- **API Health:** https://zoom-clone-real-time-video-conferencing.onrender.com/api/health

## Features

- ✅ **Authentication** – Register, Login, Logout, Forgot/Reset Password (JWT + Nodemailer)
- ✅ **Meetings** – Create, Join, Share invite links, Copy meeting IDs
- ✅ **Video Calling** – WebRTC peer-to-peer video with dynamic grid layout
- ✅ **Audio Calling** – Mute/Unmute, device permission handling
- ✅ **Camera Controls** – Toggle camera, camera LED turns off completely
- ✅ **Screen Sharing** – Share screen, auto-restore camera on stop
- ✅ **Real-Time Chat** – In-meeting chat with timestamps
- ✅ **Participant List** – Live participant status (camera, mic, host badge)
- ✅ **Host Controls** – Mute All, Remove Participant, End Meeting, Transfer Host
- ✅ **Reconnection** – Auto-reconnect on network loss
- ✅ **Security** – Helmet, Rate Limiting, MongoDB sanitization, XSS, CORS
- ✅ **Responsive** – Works on desktop, tablet, and mobile

---

## Project Structure

```
zoom-clone/
├── backend/
│   ├── config/          # Database connection
│   ├── controllers/     # Route handlers
│   ├── middlewares/     # Auth, error handling, rate limiting
│   ├── models/          # Mongoose schemas (User, Meeting, PasswordResetToken)
│   ├── routes/          # Express routers
│   ├── services/        # Email service (Nodemailer)
│   ├── socket/          # Socket.IO event handlers
│   ├── utils/           # JWT helpers, API response formatters
│   ├── validators/      # Express-validator rules
│   ├── server.js        # Entry point
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── components/  # Reusable UI components
│   │   ├── contexts/    # React Context (Auth, Socket, Meeting)
│   │   ├── hooks/       # useWebRTC custom hook
│   │   ├── layouts/     # AuthLayout, MainLayout
│   │   ├── pages/       # Route-level pages
│   │   ├── services/    # Axios API calls
│   │   └── utils/       # Helper functions
│   └── .env.example
│
└── README.md
```

---

## Environment Variables

### Backend (`backend/.env`)

| Variable         | Description                            | Example                     |
| ---------------- | -------------------------------------- | --------------------------- |
| `PORT`           | Server port                            | `5000`                      |
| `NODE_ENV`       | Environment                            | `development`               |
| `MONGODB_URI`    | MongoDB Atlas connection string        | `mongodb+srv://...`         |
| `JWT_SECRET`     | JWT signing secret (keep secret!)      | `super_secret_key`          |
| `JWT_EXPIRES_IN` | Token expiry                           | `7d`                        |
| `FRONTEND_URL`   | Frontend origin for CORS + reset links | `http://localhost:5173`     |
| `SMTP_HOST`      | SMTP host                              | `smtp.gmail.com`            |
| `SMTP_PORT`      | SMTP port                              | `587`                       |
| `SMTP_USER`      | SMTP username / email                  | `you@gmail.com`             |
| `SMTP_PASS`      | SMTP password / App Password           | `xxxx xxxx xxxx xxxx`       |
| `SMTP_FROM`      | From address for emails                | `ZoomClone <you@gmail.com>` |

### Frontend (`frontend/.env`)

| Variable          | Description          | Example                     |
| ----------------- | -------------------- | --------------------------- |
| `VITE_API_URL`    | Backend API base URL | `http://localhost:5000/api` |
| `VITE_SOCKET_URL` | Socket.IO server URL | `http://localhost:5000`     |

---

## API Documentation

All API responses follow the format:

**Success:**

```json
{ "success": true, "message": "...", "data": {} }
```

**Failure:**

```json
{ "success": false, "message": "..." }
```

### Authentication

| Method | Endpoint                              | Auth | Description            |
| ------ | ------------------------------------- | ---- | ---------------------- |
| POST   | `/api/auth/register`                  | No   | Register new user      |
| POST   | `/api/auth/login`                     | No   | Login                  |
| POST   | `/api/auth/logout`                    | No   | Logout (clears cookie) |
| GET    | `/api/auth/me`                        | Yes  | Get current user       |
| POST   | `/api/auth/forgot-password`           | No   | Send reset email       |
| GET    | `/api/auth/verify-reset-token/:token` | No   | Verify reset token     |
| POST   | `/api/auth/reset-password/:token`     | No   | Reset password         |

### Meetings

| Method | Endpoint                         | Auth | Description             |
| ------ | -------------------------------- | ---- | ----------------------- |
| GET    | `/api/meetings`                  | Yes  | Get user's meetings     |
| POST   | `/api/meetings`                  | Yes  | Create meeting          |
| GET    | `/api/meetings/:meetingId`       | Yes  | Get meeting by ID       |
| POST   | `/api/meetings/:meetingId/join`  | Yes  | Join meeting            |
| POST   | `/api/meetings/:meetingId/leave` | Yes  | Leave meeting           |
| POST   | `/api/meetings/:meetingId/end`   | Yes  | End meeting (host only) |
| GET    | `/api/meetings/:meetingId/chat`  | Yes  | Get chat history        |

### Health Check

| Method | Endpoint      | Description         |
| ------ | ------------- | ------------------- |
| GET    | `/api/health` | Server health check |

---

## Socket.IO Events

### Client → Server

| Event                | Payload                                     | Description              |
| -------------------- | ------------------------------------------- | ------------------------ |
| `join-meeting`       | `{meetingId, userId, userName}`             | Join a meeting room      |
| `leave-meeting`      | none                                        | Leave the meeting        |
| `offer`              | `{targetSocketId, offer}`                   | WebRTC offer             |
| `answer`             | `{targetSocketId, answer}`                  | WebRTC answer            |
| `ice-candidate`      | `{targetSocketId, candidate}`               | ICE candidate            |
| `camera-toggle`      | `{meetingId, isCameraOff}`                  | Camera state change      |
| `mic-toggle`         | `{meetingId, isMuted}`                      | Mic state change         |
| `send-message`       | `{meetingId, message, senderName}`          | Chat message             |
| `screen-share-start` | `{meetingId}`                               | Start screen sharing     |
| `screen-share-stop`  | `{meetingId}`                               | Stop screen sharing      |
| `mute-all`           | `{meetingId}`                               | Host mutes all           |
| `remove-participant` | `{meetingId, targetSocketId}`               | Host removes participant |
| `end-meeting`        | `{meetingId}`                               | Host ends meeting        |
| `transfer-host`      | `{meetingId, targetSocketId, targetUserId}` | Transfer host            |

### Server → Client

| Event                       | Description                          |
| --------------------------- | ------------------------------------ |
| `existing-participants`     | List of participants already in room |
| `participant-joined`        | New participant joined               |
| `participant-left`          | Participant left                     |
| `offer`                     | Incoming WebRTC offer                |
| `answer`                    | Incoming WebRTC answer               |
| `ice-candidate`             | Incoming ICE candidate               |
| `participant-camera-toggle` | Someone toggled camera               |
| `participant-mic-toggle`    | Someone toggled mic                  |
| `receive-message`           | Incoming chat message                |
| `force-mute`                | Host muted you                       |
| `removed-from-meeting`      | You were removed                     |
| `meeting-ended`             | Meeting was ended                    |
| `host-transferred`          | Host was transferred                 |

---

## Deployment Guide

### Backend on Render

1. Push `backend/` to a GitHub repository.
2. Go to [render.com](https://render.com) → New Web Service.
3. Connect your repository.
4. **Build Command:** `npm install`
5. **Start Command:** `npm start`
6. Add all environment variables from `.env.example`.
7. Set `NODE_ENV=production` and `FRONTEND_URL=https://your-vercel-app.vercel.app`.

### Frontend on Vercel

1. Push `frontend/` to a GitHub repository.
2. Go to [vercel.com](https://vercel.com) → New Project.
3. Import the repository.
4. Add environment variables:
   - `VITE_API_URL=https://your-render-api.onrender.com/api`
   - `VITE_SOCKET_URL=https://your-render-api.onrender.com`
5. Deploy.

### MongoDB Atlas

1. Create a free cluster at [cloud.mongodb.com](https://cloud.mongodb.com).
2. Add a database user and whitelist `0.0.0.0/0` for IP access.
3. Copy the connection string into `MONGODB_URI`.

### Gmail SMTP Setup

1. Enable 2-Step Verification on your Google account.
2. Go to **Google Account → Security → App Passwords**.
3. Generate an App Password for "Mail".
4. Use that 16-character password as `SMTP_PASS`.

---

## Troubleshooting

| Problem                  | Solution                                                             |
| ------------------------ | -------------------------------------------------------------------- |
| Camera/mic not working   | Allow browser permissions; check HTTPS in production                 |
| WebRTC fails             | Check firewall; STUN servers require outbound UDP                    |
| CORS errors              | Ensure `FRONTEND_URL` matches your actual frontend origin exactly    |
| Emails not sending       | Verify SMTP credentials; use Gmail App Password not account password |
| MongoDB connection fails | Whitelist IP in Atlas; check connection string format                |
| Socket.IO disconnects    | Check that `VITE_SOCKET_URL` points to backend, not `/api`           |

---

## Tech Stack

| Layer         | Technology                                         |
| ------------- | -------------------------------------------------- |
| Frontend      | React 18, Vite, Tailwind CSS                       |
| Routing       | React Router DOM v6                                |
| State         | React Context API                                  |
| Forms         | React Hook Form                                    |
| Notifications | React Hot Toast                                    |
| HTTP Client   | Axios                                              |
| Icons         | Lucide React                                       |
| Real-time     | Socket.IO Client                                   |
| Video/Audio   | WebRTC (native browser API)                        |
| Backend       | Node.js, Express 4                                 |
| Database      | MongoDB Atlas + Mongoose                           |
| Auth          | JWT, bcryptjs                                      |
| Email         | Nodemailer                                         |
| Security      | Helmet, express-rate-limit, express-mongo-sanitize |
| Realtime      | Socket.IO Server                                   |
| Signaling     | WebRTC (STUN: Google)                              |
