# MediQueue Backend

Express and MongoDB backend for the MediQueue hospital queue management application.

## Features

- Patient registration and queue management
- Doctor availability and dashboard APIs
- Department listings and visit history
- OTP authentication through email
- AI-assisted triage and report analysis
- File uploads
- Health and database status checks

## Tech Stack

- Node.js
- Express
- MongoDB with Mongoose
- Google Generative AI
- Brevo email service
- Multer

## Getting Started

### Requirements

- Node.js 18 or newer
- A MongoDB database
- A Google Gemini API key for AI endpoints
- Brevo credentials for OTP email delivery

### Installation

```bash
npm install
```

Create a `.env` file in the project root:

```env
PORT=5001
MONGODB_URI=mongodb://localhost:27017/mediqueue
FRONTEND_URL=http://localhost:3000
GEMINI_API_KEY=your_gemini_api_key
BREVO_API_KEY=your_brevo_api_key
BREVO_SENDER_EMAIL=noreply@example.com
EMAIL_FROM_NAME=MediCore OTP
```

Start the server:

```bash
npm start
```

For development with automatic restarts:

```bash
npm run dev
```

The API listens on `http://localhost:5001` by default.

## Environment Variables

| Variable | Description |
| --- | --- |
| `PORT` | HTTP port used by the server |
| `MONGODB_URI` | MongoDB connection string |
| `FRONTEND_URL` | Allowed frontend origin |
| `GEMINI_API_KEY` | Google Gemini API key |
| `BREVO_API_KEY` | Brevo API key for OTP email |
| `BREVO_SENDER_EMAIL` | Verified Brevo sender email |
| `EMAIL_FROM_NAME` | Display name used for OTP email |
| `NODE_ENV` | Set to `production` in production |

## API Routes

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Server and database health |
| `POST` | `/api/auth/send-otp` | Send an OTP |
| `POST` | `/api/auth/verify-otp` | Verify an OTP |
| `GET` | `/api/hospital/departments` | List departments |
| `POST` | `/api/hospital/patients` | Register a patient |
| `GET` | `/api/hospital/patients/:id` | Get patient details |
| `PATCH` | `/api/hospital/patients/:id` | Update a patient |
| `GET` | `/api/hospital/patients/:id/queue` | Get a patient's queue status |
| `GET` | `/api/hospital/doctor-dashboard` | Get doctor dashboard data |
| `PATCH` | `/api/hospital/doctors/:id` | Update a doctor |
| `GET` | `/api/hospital/visit-history` | List visit history |
| `POST` | `/api/hospital/visit-history` | Create a visit record |
| `GET` | `/api/hospital/patient-history` | Get patient history |
| `GET` | `/api/hospital/admin/daily-records` | Get daily administrative records |
| `GET` | `/api/hospital/admin/doctor-availability` | Get doctor availability |
| `GET` | `/api/hospital/admin/db-logs` | Get database activity logs |
| `POST` | `/api/triage-analysis` | Analyze patient triage information |
| `POST` | `/api/analyze-report` | Analyze a medical report |
| `POST` | `/api/upload` | Upload a file |

## Deployment

The repository includes `render.yaml` for deployment on Render. Configure the MongoDB, frontend, Gemini, and Brevo environment variables in the Render dashboard before starting the service.
