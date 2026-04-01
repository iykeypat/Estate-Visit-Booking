# EstateVis Deployment Guide

This guide will help you deploy the EstateVis application with:
- **Frontend**: Vercel
- **Database**: Supabase (PostgreSQL)
- **Payments**: Stripe

## Prerequisites

1. [Vercel](https://vercel.com) account
2. [Supabase](https://supabase.com) account
3. [Stripe](https://stripe.com) account

## Step 1: Set Up Supabase

1. Create a new Supabase project
2. Go to the SQL Editor
3. Run the schema from `supabase/schema.sql`
4. Copy your project URL and service role key from Settings > API

## Step 2: Set Up Stripe

1. Go to Stripe Dashboard
2. Copy your Publishable key and Secret key
3. Set up a webhook endpoint (for production) pointing to `https://your-domain.com/api/webhook`
4. Copy the webhook signing secret

## Step 3: Deploy to Vercel

### Option A: Deploy via Vercel CLI

```bash
# Install Vercel CLI
npm i -g vercel

# Login to Vercel
vercel login

# Deploy
vercel
```

### Option B: Deploy via GitHub

1. Push your code to GitHub
2. Connect your GitHub repo to Vercel
3. Configure environment variables in Vercel dashboard

## Step 4: Configure Environment Variables

Add these environment variables in your Vercel project settings:

```
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=your-service-role-key
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLIC_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
JWT_SECRET=your-random-secret-key
```

For the frontend, also add:
```
VITE_STRIPE_PUBLIC_KEY=pk_test_...
VITE_API_URL=/api
```

## Step 5: Update Stripe Webhook URL

After deployment, update your Stripe webhook endpoint to:
```
https://your-vercel-domain.vercel.app/api/webhook
```

## Local Development

1. Copy `.env.example` to `.env` and fill in your credentials
2. Run `npm install`
3. Run `npm run dev:full` (starts both frontend and backend)

## Paid Services

The application supports two paid add-on services:

| Service | Price | ID |
|---------|-------|-----|
| Private Car Pickup | $5.00 | `private_car_pickup` |
| Escort Service | $3.00 | `escort_service` |

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login
- `GET /api/auth/verify` - Verify token

### Bookings
- `POST /api/bookings` - Create booking (with optional services)
- `POST /api/bookings/:id/payment` - Create payment for existing booking
- `GET /api/bookings` - List bookings (admin)
- `GET /api/bookings/:id` - Get booking details (admin)
- `PATCH /api/bookings/:id` - Update booking status (admin)
- `DELETE /api/bookings/:id` - Delete booking (admin)

### Statistics
- `GET /api/stats` - Get booking statistics (admin)

### Webhooks
- `POST /api/webhook` - Stripe webhook handler

## Default Admin Credentials

- **Username**: `admin`
- **Password**: `admin`

**Important**: Change the admin password after first login!

## Troubleshooting

### Database Connection Issues
- Verify Supabase URL and service key
- Check if Row Level Security policies are configured correctly

### Payment Issues
- Verify Stripe keys are correct
- Check webhook endpoint is configured
- Review Stripe dashboard for failed payments

### Build Errors
- Ensure all environment variables are set
- Check Node.js version (requires 18+)
