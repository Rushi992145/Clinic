# Health Clinic Management System - Backend API

**Production-ready REST + WebSocket backend for in-clinic appointment management system.**

## 🏥 Overview

A comprehensive NestJS-based backend for managing a health clinic's operations including patient registration, doctor scheduling, appointment booking, consultations, prescriptions, and medical records. The system includes real-time updates via WebSocket, mobile OTP-based authentication, role-based access control, and multi-channel notifications (Email + WhatsApp).

### Key Features
- **Mobile OTP + JWT Authentication** - No password-based login
- **Role-Based Access Control (RBAC)** - PATIENT, DOCTOR, RECEPTIONIST, ADMIN
- **Real-time Updates** - WebSocket-based event broadcasting
- **Appointment Management** - Scheduling, slots, check-in, queue management
- **Medical Records** - Consultations, prescriptions, medical reports
- **Notifications** - Email (EmailJS) & WhatsApp (Twilio)
- **File Storage** - Cloudinary integration for medical documents
- **Audit Logging** - Track sensitive operations
- **Swagger/OpenAPI** - Full API documentation
- **MongoDB** - Flexible document-based database

## 🛠 Tech Stack

| Component | Technology |
|-----------|-----------|
| **Runtime** | Node.js v18+ |
| **Framework** | NestJS 11+ |
| **Language** | TypeScript |
| **Database** | MongoDB with Mongoose |
| **Authentication** | JWT + Passport |
| **Real-time** | Socket.io WebSockets |
| **API Docs** | Swagger/OpenAPI |
| **File Storage** | Cloudinary |
| **Email** | EmailJS |
| **SMS/WhatsApp** | Twilio |
| **Testing** | Jest |
| **Security** | Helmet, CORS, Rate Limiting |

## 📋 Prerequisites

- **Node.js**: v18+ or v24+ (tested with v24.9.0)
- **npm**: v11.6.0+
- **MongoDB**: Local or MongoDB Atlas connection string
- **Cloudinary** (optional): For medical document uploads
- **EmailJS** (optional): For email notifications
- **Twilio** (optional): For WhatsApp notifications

### No Docker Required
This backend runs directly without Docker. All setup is through `.env` configuration and standard Node.js installation.

## 🚀 Quick Start

### 1. Installation

```bash
npm install
```

### 2. Environment Configuration

Copy `.env.example` to `.env` and update with your values:

```bash
cp .env.example .env
```

**Minimum required .env variables:**

```env
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/clinic

JWT_ACCESS_SECRET=your-access-secret-min-32-chars
JWT_REFRESH_SECRET=your-refresh-secret-min-32-chars
```

**Optional integrations:**

```env
# Cloudinary (for medical file uploads)
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# EmailJS (for email notifications)
EMAILJS_SERVICE_ID=your-service-id
EMAILJS_TEMPLATE_ID=your-template-id
EMAILJS_PUBLIC_KEY=your-public-key
EMAILJS_PRIVATE_KEY=your-private-key
EMAILJS_ENABLED=true

# Twilio (for WhatsApp)
TWILIO_ACCOUNT_SID=your-account-sid
TWILIO_AUTH_TOKEN=your-auth-token
TWILIO_WHATSAPP_FROM=whatsapp:+1234567890
TWILIO_ENABLED=true
```

### 3. MongoDB Setup

**Option A: Local MongoDB**
```bash
# Install MongoDB Community Edition
# https://docs.mongodb.com/manual/installation/

# Verify MongoDB is running
mongo --version

# In .env, use:
MONGODB_URI=mongodb://127.0.0.1:27017/clinic
```

**Option B: MongoDB Atlas (Cloud)**
```
# Create a free cluster at https://www.mongodb.com/cloud/atlas

# In .env, use:
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/clinic
```

### 4. Development

```bash
# Start development server with hot-reload
npm run start:dev

# Server will be available at:
# API: http://localhost:3000/api/v1
# Swagger Docs: http://localhost:3000/api/docs
# WebSocket: ws://localhost:3000/ws
```

### 5. Seed Development Data

```bash
# Create seed admin user, doctors, specializations, and sample data
npm run seed

# Admin credentials (from .env SEED_ADMIN_MOBILE):
# Mobile: 9999999999
# Name: DEV System Admin
```

### 6. Run Tests

```bash
# Unit tests
npm run test

# Test coverage
npm run test:cov

# E2E tests (requires MongoDB running)
npm run test:e2e

# Watch mode
npm run test:watch
```

## 📚 API Documentation

Swagger/OpenAPI documentation is available at:
```
http://localhost:3000/api/docs
```

### API Versioning

All endpoints use URI-based versioning:
```
/api/v1/{resource}/{action}
```

## 🔐 Authentication Flow

### 1. Send OTP

**Endpoint:** `POST /api/v1/auth/send-otp`

```json
{
  "mobileNumber": "+919876543210"
}
```

**Response:**
```json
{
  "success": true,
  "message": "OTP sent successfully",
  "data": {
    "mobileNumber": "+919876543210",
    "expiresIn": 300
  }
}
```

### 2. Verify OTP & Get Tokens

**Endpoint:** `POST /api/v1/auth/verify-otp`

```json
{
  "mobileNumber": "+919876543210",
  "otp": "123456",
  "fullName": "John Doe"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Authentication successful",
  "data": {
    "user": {
      "_id": "user-id",
      "mobileNumber": "+919876543210",
      "fullName": "John Doe",
      "role": "PATIENT"
    },
    "accessToken": "eyJ...",
    "refreshToken": "eyJ...",
    "expiresIn": 900
  }
}
```

### 3. Refresh Token

**Endpoint:** `POST /api/v1/auth/refresh`

```json
{
  "refreshToken": "eyJ..."
}
```

### 4. Logout

**Endpoint:** `POST /api/v1/auth/logout`

Requires Bearer token. Revokes the refresh token.

### 5. Get Current User

**Endpoint:** `GET /api/v1/auth/me`

Requires Bearer token.

## 👥 Role-Based Access Control (RBAC)

| Feature | PATIENT | DOCTOR | RECEPTIONIST | ADMIN |
|---------|---------|--------|--------------|-------|
| Register | ✅ Self | ❌ | ❌ | ✅ |
| View Profile | ✅ Self | ✅ Self | ❌ | ✅ All |
| Update Profile | ✅ Self | ✅ Self | ❌ | ✅ All |
| Book Appointment | ✅ Self | ❌ | ✅ Any | ✅ Any |
| View Appointments | ✅ Self | ✅ Own | ✅ All | ✅ All |
| Check-in | ❌ | ✅ Own | ✅ | ✅ |
| Create Consultation | ❌ | ✅ Own | ❌ | ❌ |
| View Medical Records | ✅ Self | ✅ Patients | ✅ | ✅ All |
| Create Prescription | ❌ | ✅ | ❌ | ❌ |
| Upload Reports | ✅ Self | ✅ Own | ❌ | ✅ All |
| Manage Users | ❌ | ❌ | ❌ | ✅ |
| Access Admin Dashboard | ❌ | ❌ | ❌ | ✅ |

## 📡 WebSocket Real-time Updates

**Namespace:** `/ws`

**Authentication:** Bearer token in handshake

**Auto-joined rooms:**
- `user:{userId}` - Personal updates for any user
- `doctor:{doctorId}` - Doctor-specific updates (for doctors)
- `staff` - Staff-wide notifications (for receptionists/admins)

**Broadcast Events:**
```
appointment.created
appointment.confirmed
appointment.cancelled
appointment.rescheduled
appointment.checked_in
appointment.started
appointment.completed
queue.updated
notification.created
```

**Example Client Connection (Socket.io):**

```javascript
import io from 'socket.io-client';

const socket = io('http://localhost:3000/ws', {
  auth: {
    token: 'your-jwt-token'
  }
});

socket.on('connect', () => {
  console.log('Connected to WebSocket');
});

socket.on('appointment.created', (data) => {
  console.log('New appointment:', data);
});

socket.on('queue.updated', (data) => {
  console.log('Queue updated:', data);
});
```

## 📊 Database Schema Overview

### Core Collections

| Collection | Purpose |
|-----------|---------|
| **users** | User accounts (all roles) |
| **patient_profiles** | Extended patient information |
| **doctor_profiles** | Doctor details & specialization |
| **appointments** | Appointment records |
| **appointment_slots** | Available time slots |
| **consultations** | Consultation notes |
| **prescriptions** | Medicine prescriptions |
| **medical_records** | Patient medical history |
| **medical_reports** | Uploaded medical documents |
| **notifications** | Notification log |
| **feedback** | Patient feedback |
| **audit_logs** | Operation audit trail |
| **clinics** | Clinic information |
| **doctor_schedules** | Working schedules |
| **specializations** | Medical specializations |
| **otps** | OTP verification records |
| **refresh_tokens** | JWT refresh tokens |

### Key Indexes

```
users: 
  - mobileNumber (unique)
  - role, isActive
  - fullName, mobileNumber, email (text search)

appointments:
  - doctorId, date, status
  - patientId, date, status
  - clinicId, date, status

notifications:
  - userId, createdAt
  - status

audit_logs:
  - actorId, createdAt
  - entityType, entityId
```

## 🔗 API Endpoints Reference

### Authentication (5 endpoints)

```
POST   /api/v1/auth/send-otp
POST   /api/v1/auth/verify-otp
POST   /api/v1/auth/refresh
POST   /api/v1/auth/logout
GET    /api/v1/auth/me
```

### Patients (6 endpoints)

```
GET    /api/v1/patients/me
PATCH  /api/v1/patients/me
GET    /api/v1/patients/me/appointments
GET    /api/v1/patients/me/prescriptions
GET    /api/v1/patients/me/medical-records
GET    /api/v1/patients/me/reports
GET    /api/v1/patients/:id  (admin/doctor only)
```

### Doctors (8 endpoints)

```
GET    /api/v1/doctors
GET    /api/v1/doctors/:id
GET    /api/v1/doctors/me  (doctor only)
POST   /api/v1/doctors  (admin only)
PATCH  /api/v1/doctors/:id  (admin/doctor only)
PATCH  /api/v1/doctors/:id/status  (admin only)
GET    /api/v1/doctors/:id/schedule
PATCH  /api/v1/doctors/:id/schedule  (admin/doctor only)
```

### Appointments (10 endpoints)

```
GET    /api/v1/appointments/available-slots?doctorId=...&date=...
POST   /api/v1/appointments
GET    /api/v1/appointments
GET    /api/v1/appointments/:id
PATCH  /api/v1/appointments/:id  (reschedule - admin/receptionist)
POST   /api/v1/appointments/:id/cancel
POST   /api/v1/appointments/:id/check-in  (receptionist/admin)
POST   /api/v1/appointments/:id/start  (doctor/admin)
POST   /api/v1/appointments/:id/complete  (doctor/admin)
GET    /api/v1/appointments/queue/:clinicId
```

### Consultations (3 endpoints)

```
POST   /api/v1/consultations  (doctor only)
GET    /api/v1/consultations/:id
PATCH  /api/v1/consultations/:id  (doctor only)
```

### Prescriptions (3 endpoints)

```
POST   /api/v1/prescriptions  (doctor only)
GET    /api/v1/prescriptions/:id
GET    /api/v1/patients/:patientId/prescriptions
```

### Medical Reports (3 endpoints)

```
POST   /api/v1/medical-reports/upload
GET    /api/v1/medical-reports/:id
DELETE /api/v1/medical-reports/:id  (owner/admin)
```

### Medical Records (2 endpoints)

```
GET    /api/v1/medical-records/patient/:patientId  (authorized only)
GET    /api/v1/medical-records/mine  (patient own records)
```

### Feedback (2 endpoints)

```
POST   /api/v1/feedback  (patient - after completed appointment)
GET    /api/v1/feedback  (admin/doctor)
```

### Notifications (2 endpoints)

```
GET    /api/v1/notifications
PATCH  /api/v1/notifications/:id/read
```

### Admin (5 endpoints)

```
GET    /api/v1/admin/dashboard
GET    /api/v1/admin/users
POST   /api/v1/admin/receptionists
PATCH  /api/v1/admin/users/:id/status
GET    /api/v1/admin/audit-logs
```

### Health (1 endpoint)

```
GET    /api/v1/health
```

## 💾 Database/File Management

### Cloudinary Integration

Medical reports are stored on Cloudinary (not in MongoDB):

```env
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key  
CLOUDINARY_API_SECRET=your-api-secret
CLOUDINARY_FOLDER=clinic-medical-reports
MAX_FILE_SIZE_MB=10
```

**Supported file types:** PDF, JPG, JPEG, PNG

**Metadata stored in MongoDB** with reference to Cloudinary:
```json
{
  "fileName": "prescription-2024-01-15.pdf",
  "fileUrl": "https://...",
  "publicId": "clinic-medical-reports/...",
  "fileSize": 512000,
  "mimeType": "application/pdf",
  "patientId": "...",
  "uploadedBy": "..."
}
```

## 🔔 Notifications

### EmailJS Integration

```env
EMAILJS_SERVICE_ID=your-service-id
EMAILJS_TEMPLATE_ID=your-template-id
EMAILJS_PUBLIC_KEY=your-public-key
EMAILJS_PRIVATE_KEY=your-private-key
EMAILJS_ENABLED=true
```

### Twilio WhatsApp Integration

```env
TWILIO_ACCOUNT_SID=your-account-sid
TWILIO_AUTH_TOKEN=your-auth-token
TWILIO_WHATSAPP_FROM=whatsapp:+1234567890
TWILIO_ENABLED=true
```

### Supported Notification Events

- OTP delivery
- Appointment booked
- Appointment confirmed
- Appointment cancelled
- Appointment rescheduled
- Appointment reminder (24h & 1h before)
- Prescription available
- Medical report available

## 🏗 Project Structure

```
src/
├── app.module.ts                 # Root module
├── main.ts                       # Application entry point
├── config/                       # Configuration
│   ├── configuration.ts
│   └── validation.ts
├── common/                       # Shared utilities
│   ├── decorators/              # @CurrentUser, @Roles, @Public
│   ├── guards/                  # JWT & Roles guards
│   ├── filters/                 # Global exception filter
│   ├── interceptors/            # Response transformation
│   ├── enums/                   # Role, Status enums
│   ├── utils/                   # Helper functions
│   ├── pipes/                   # Validation pipes
│   └── dto/                     # Pagination, etc
├── auth/                         # Authentication module
│   ├── auth.service.ts
│   ├── auth.controller.ts
│   ├── otp.service.ts
│   ├── strategies/              # JWT strategy
│   ├── guards/
│   ├── schemas/                 # OTP, RefreshToken
│   └── dto/
├── users/                        # User management
│   ├── users.service.ts
│   ├── schemas/                 # User schema
│   └── dto/
├── patients/                     # Patient operations
├── doctors/                      # Doctor operations
├── appointments/                 # Appointment management
│   ├── appointments.service.ts
│   ├── appointment-reminder.service.ts
│   ├── gateways/               # WebSocket gateway
│   └── schemas/
├── consultations/               # Consultation records
├── prescriptions/               # Prescription management
├── medical-records/             # Medical history
├── medical-reports/             # Report uploads
├── notifications/               # Notification system
│   ├── notifications.service.ts
│   ├── providers/              # Email & WhatsApp providers
│   └── schemas/
├── feedback/                    # Feedback collection
├── audit-logs/                  # Audit trail
├── admin/                       # Admin operations
├── clinics/                     # Clinic management
├── schedules/                   # Doctor schedules
├── specializations/             # Medical specializations
├── integrations/                # External services
│   ├── cloudinary/
│   ├── emailjs/
│   └── twilio/
├── health/                      # Health check endpoint
├── seed/                        # Development seed script
└── database/                    # Database initialization
```

## 🧪 Testing

```bash
# Run all tests
npm run test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:cov

# Run E2E tests
npm run test:e2e
```

### Test Files

- `src/auth/otp.service.spec.ts` - OTP verification logic
- `src/appointments/appointments.service.spec.ts` - Appointment booking
- `src/prescriptions/prescriptions.service.spec.ts` - Prescriptions
- `src/notifications/notifications.service.spec.ts` - Notifications
- `test/app.e2e-spec.ts` - End-to-end flows

## 🛡️ Security Features

- **JWT Authentication** - Stateless, secure token-based auth
- **OTP Brute-force Protection** - Max 5 attempts per 60 seconds
- **Rate Limiting** - Global (100 req/min), OTP specific (5 req/min)
- **RBAC** - Role-based access on every endpoint
- **Helmet** - Sets security HTTP headers
- **CORS** - Configurable origins
- **Input Validation** - Global ValidationPipe
- **SQL/NoSQL Injection Prevention** - Mongoose schema validation
- **Token Refresh** - Secure refresh token rotation
- **Audit Logging** - Track sensitive operations
- **Soft Deletion** - Preserve data integrity

## 🚀 Production Deployment

### Environment Variables for Production

```env
NODE_ENV=production
PORT=3000

MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/clinic

JWT_ACCESS_SECRET=change-me-to-min-32-random-chars
JWT_REFRESH_SECRET=change-me-to-min-32-random-chars
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...

EMAILJS_ENABLED=true
EMAILJS_SERVICE_ID=...
EMAILJS_TEMPLATE_ID=...
EMAILJS_PUBLIC_KEY=...
EMAILJS_PRIVATE_KEY=...

TWILIO_ENABLED=true
TWILIO_ACCOUNT_SID=...
TWILIO_AUTH_TOKEN=...
TWILIO_WHATSAPP_FROM=...

CORS_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
FRONTEND_URL=https://yourdomain.com
```

### Build & Run

```bash
# Build for production
npm run build

# Start production server
npm run start:prod

# Or use Node directly
node dist/main.js
```

### Deployment Checklist

- [ ] Update all `.env` secrets
- [ ] Verify MongoDB Atlas connection
- [ ] Test Cloudinary integration
- [ ] Test EmailJS setup
- [ ] Test Twilio setup
- [ ] Run all tests
- [ ] Review lint errors: `npm run lint`
- [ ] Monitor application logs
- [ ] Set up database backups
- [ ] Configure CDN for Cloudinary files
- [ ] Test all API endpoints with Swagger

## 🔧 Development Commands

```bash
# Start development server
npm run start:dev

# Build TypeScript
npm run build

# Run linting
npm run lint

# Format code
npm run format

# Seed database
npm run seed

# Full test suite
npm run test:cov
```

## 🐛 Troubleshooting

### MongoDB Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:27017
```
**Solution:** Ensure MongoDB is running locally or update `MONGODB_URI` in `.env`

### OTP Not Sending
- Check `EMAILJS_ENABLED=true` and credentials
- Verify EmailJS service/template IDs
- Check Console logs for errors

### WebSocket Connection Failed
```
Error: 403 Forbidden
```
**Solution:** Ensure JWT token is valid and passed in handshake auth

### Cloudinary Upload Fails
- Verify `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET`
- Check file size (max 10MB default)
- Verify file type (PDF, JPG, PNG only)

### Tests Failing with Module Errors
```
Cannot find module '@nestjs/mongoose'
```
**Solution:** Run `npm install` again to resolve dependencies

## 📞 Support & Documentation

- **Swagger Docs**: `http://localhost:3000/api/docs`
- **MongoDB Docs**: https://docs.mongodb.com/
- **NestJS Docs**: https://docs.nestjs.com/
- **Mongoose Docs**: https://mongoosejs.com/
- **Socket.io Docs**: https://socket.io/docs/
- **Cloudinary Docs**: https://cloudinary.com/documentation
- **EmailJS Docs**: https://www.emailjs.com/docs/
- **Twilio Docs**: https://www.twilio.com/docs/

## 📝 License

Unlicensed - Internal Use Only

## 🎯 Next Steps for Frontend Integration

1. **Authentication Flow**
   - Implement OTP send/verify pages
   - Store JWT tokens securely
   - Refresh token on expiry
   - Implement logout

2. **Patient Dashboard**
   - Display booked appointments
   - Show prescriptions & medical records
   - View medical reports
   - Submit feedback
   - Update profile

3. **Doctor Dashboard**
   - View scheduled appointments
   - Manage consultation records
   - Create prescriptions
   - Upload medical reports
   - View patient history

4. **Receptionist Dashboard**
   - Register patients
   - Create/reschedule appointments
   - Check-in patients
   - Manage waiting queue

5. **Admin Dashboard**
   - User management
   - Create doctors/receptionists
   - View analytics
   - Monitor audit logs
   - System settings

---

**Last Updated**: 2024  
**Version**: 1.0.0  
**Status**: Production Ready
