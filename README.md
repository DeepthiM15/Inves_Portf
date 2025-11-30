# Investment Portfolio Tracker

A full-stack web application for tracking investment portfolios with support for stocks and cryptocurrencies. Users can add assets, log buy/sell transactions, and view portfolio performance with interactive charts.

## Features

- **User Authentication**: Secure signup/login with JWT tokens and refresh tokens
- **Password Reset**: Email-based OTP (One-Time Password) for password recovery
- **Asset Management**: Add and manage stocks and cryptocurrencies
- **Transaction Logging**: Record buy and sell transactions with dates and prices
- **Portfolio Analytics**: 
  - Real-time portfolio value calculation
  - Gain/loss tracking per asset and overall
  - Portfolio distribution charts (pie chart)
  - Performance over time charts (line chart)
- **Private Portfolios**: Each user has their own isolated portfolio

## Tech Stack

### Backend
- **Fastify**: Fast and low overhead web framework
- **Prisma**: Modern ORM for database management
- **PostgreSQL**: Database
- **JWT**: Access tokens and refresh tokens
- **Argon2id**: Secure password hashing
- **TypeScript**: Type-safe backend code

### Frontend
- **React**: UI library
- **Vite**: Build tool and dev server
- **TypeScript**: Type-safe frontend code
- **Tailwind CSS**: Utility-first CSS framework
- **Recharts**: Chart library for data visualization
- **React Router**: Client-side routing

## Project Structure

```
.
├── backend/
│   ├── prisma/
│   │   └── schema.prisma      # Database schema
│   ├── src/
│   │   ├── routes/            # API routes
│   │   ├── utils/             # Utility functions
│   │   └── index.ts          # Server entry point
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── components/        # React components
│   │   ├── pages/             # Page components
│   │   ├── lib/               # API clients and utilities
│   │   └── App.tsx            # Main app component
│   ├── package.json
│   └── vite.config.ts
└── README.md
```

## Setup Instructions

### Prerequisites

- Node.js (v18 or higher)
- PostgreSQL database
- npm or yarn

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the backend directory:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/portfolio_tracker?schema=public"
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"
JWT_REFRESH_SECRET="your-super-secret-refresh-jwt-key-change-this-in-production"
ACCESS_TOKEN_EXPIRY="15m"
REFRESH_TOKEN_EXPIRY="7d"
PORT=3001
NODE_ENV=development
FRONTEND_URL="http://localhost:5173"
```

4. Generate Prisma client:
```bash
npm run prisma:generate
```

5. Run database migrations:
```bash
npm run prisma:migrate
```

6. Start the development server:
```bash
npm run dev
```

The backend will be running on `http://localhost:3001`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the frontend directory (optional):
```env
VITE_API_URL=http://localhost:3001/api
```

4. Start the development server:
```bash
npm run dev
```

The frontend will be running on `http://localhost:5173`

## Database Schema

- **User**: User accounts with email and hashed passwords
- **Asset**: Investment assets (stocks/crypto) with symbol and name
- **Transaction**: Buy/sell transactions with quantity, price, and date
- **RefreshToken**: Stored refresh tokens for JWT authentication
- **OTP**: One-time passwords for password reset

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Create new user account
- `POST /api/auth/login` - Login user
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - Logout and invalidate refresh token
- `POST /api/auth/request-password-reset` - Request OTP for password reset
- `POST /api/auth/reset-password` - Reset password with OTP

### Assets
- `GET /api/assets` - Get all user assets
- `GET /api/assets/:id` - Get single asset
- `POST /api/assets` - Create new asset
- `PUT /api/assets/:id` - Update asset
- `DELETE /api/assets/:id` - Delete asset

### Transactions
- `GET /api/transactions` - Get all user transactions
- `GET /api/transactions/:id` - Get single transaction
- `GET /api/transactions/asset/:assetId` - Get transactions for an asset
- `POST /api/transactions` - Create new transaction
- `PUT /api/transactions/:id` - Update transaction
- `DELETE /api/transactions/:id` - Delete transaction

### Portfolio
- `GET /api/portfolio/summary` - Get portfolio summary with holdings
- `GET /api/portfolio/performance` - Get performance data over time
- `GET /api/portfolio/distribution` - Get portfolio distribution data

## Security Features

- **Password Hashing**: Argon2id for secure password storage
- **JWT Tokens**: Access tokens (15min expiry) and refresh tokens (7 days)
- **Refresh Token Storage**: Tokens stored in database for revocation
- **OTP for Password Reset**: Time-limited one-time passwords
- **User Isolation**: Each user can only access their own data

## Development Notes

- OTP codes are currently logged to console in development. In production, integrate with an email service (SendGrid, AWS SES, etc.)
- Current prices use the last transaction price. In production, integrate with a real-time price API (Alpha Vantage, CoinGecko, etc.)
- The frontend automatically refreshes access tokens when they expire

## Production Deployment

1. Set strong, unique values for `JWT_SECRET` and `JWT_REFRESH_SECRET`
2. Configure proper CORS origins in backend
3. Set up email service for OTP delivery
4. Integrate real-time price APIs for accurate portfolio valuation
5. Use environment variables for all sensitive configuration
6. Set up proper database backups
7. Configure HTTPS for production

## License

MIT

