# AI-Powered Independent Reviewer System

An AI-powered Independent Reviewer System designed to combat misinformation on social media platforms, specifically targeting users in Telangana and Andhra Pradesh. The system enables multiple stakeholders, including journalists, citizens, and political representatives, to report suspicious accounts while automatically scanning, archiving, and classifying content with Natural Language Processing (NLP) techniques to identify fake, abusive, or manipulated posts.

## 🚀 Features

### Core Functionality
- **Multi-Actor Reporting System**: Allow citizens, independent reviewers, and government representatives to report suspicious accounts and content
- **Automated Account Scanning**: Continuously monitor and analyze accounts for suspicious activity and potential misinformation
- **Tweet Archiving**: Automatically archive tweets associated with reported accounts for future reference and analysis
- **NLP-Based Detection**: Employ advanced NLP algorithms to detect misleading content, abusive language, and manipulative narratives
- **Independent Fact-Checking**: Establish a process for independent reviewers to confirm classifications and provide factual assessments
- **Real-Time Dashboard**: Provide users with a dashboard displaying real-time data on reported accounts, classifications, and system performance
- **Transparency & Audit**: Ensure all actions taken within the system are logged with timestamps for accountability and transparency
- **Twitter API Integration**: Seamlessly connect with Twitter to facilitate data retrieval and reporting
- **External Database Integration**: Allow cross-referencing with established fact-checking databases to enhance verification processes

### User Types
- **Citizens**: Report suspicious content and view transparency reports
- **Journalists**: Submit reports with enhanced verification tools
- **Government Representatives**: Access administrative features and bulk reporting
- **Independent Reviewers**: Review and verify automated classifications

## 🏗️ Technical Architecture

### Frontend
- **Framework**: React 18 with TypeScript
- **State Management**: Redux Toolkit with Redux Persist
- **Styling**: Tailwind CSS with Headless UI components
- **Build Tool**: Vite
- **Testing**: Vitest with React Testing Library

### Backend
- **Runtime**: Node.js with Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT with Passport.js
- **Caching**: Redis
- **NLP Processing**: TensorFlow.js and Natural.js
- **API Integration**: Twitter API v2
- **Testing**: Jest with Supertest

### Key Dependencies
- **NLP Libraries**: 
  - `@xenova/transformers` - ONNX-based transformer models
  - `ai4bharat/indic-bert` - Multilingual Indian language model
  - `cardiffnlp/twitter-roberta` - Social media hate speech detection
  - `natural`, `sentiment`, `compromise` - Rule-based NLP fallbacks
- **Security**: helmet, express-rate-limit, bcryptjs
- **Monitoring**: winston (logging), morgan (HTTP logging)
- **Background Jobs**: node-cron
- **File Uploads**: multer

## 📦 Project Structure

```
ai-misinformation-reviewer/
├── frontend/                 # React frontend application
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   ├── pages/           # Page components
│   │   ├── redux/           # Redux store and slices
│   │   ├── services/        # API service layer
│   │   ├── utils/           # Utility functions
│   │   └── styles/          # Global styles and themes
│   └── public/              # Static assets
├── backend/                 # Node.js backend API
│   ├── src/
│   │   ├── controllers/     # Route controllers
│   │   ├── middleware/      # Express middleware
│   │   ├── models/          # MongoDB schemas
│   │   ├── routes/          # API route definitions
│   │   ├── services/        # Business logic services
│   │   ├── nlp/             # NLP processing modules
│   │   └── utils/           # Backend utilities
│   └── tests/               # Backend tests
├── config/                  # Configuration files
├── docs/                    # Documentation
└── scripts/                 # Deployment and utility scripts
```

## 🚦 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (v5 or higher)
- Redis (v6 or higher)
- npm or yarn package manager

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/your-org/ai-misinformation-reviewer.git
cd ai-misinformation-reviewer
```

2. **Install dependencies**
```bash
npm run install:all
```

3. **Set up environment variables**
```bash
npm run setup:env
```
Then edit the `.env` files in both `backend/` and `frontend/` directories with your actual configuration values.

4. **Start the databases**
```bash
# Start MongoDB (varies by installation)
mongod

# Start Redis
redis-server
```

5. **Run the development servers**
```bash
npm run dev
```

This will start both the frontend (http://localhost:3000) and backend (http://localhost:3001) simultaneously.

### Environment Configuration

Copy `config/.env.example` to create environment files for both frontend and backend:

#### Required Environment Variables:
- **MongoDB Connection**: `MONGODB_URI`
- **Redis Connection**: `REDIS_URL`
- **JWT Secrets**: `JWT_SECRET`, `JWT_REFRESH_SECRET`
- **Twitter API Keys**: `TWITTER_BEARER_TOKEN`, `TWITTER_API_KEY`, etc.
- **SMTP Configuration**: For email notifications

## 🔧 Development

### Available Scripts

#### Root Level
- `npm run dev` - Start both frontend and backend in development mode
- `npm run build` - Build the frontend for production
- `npm run test` - Run tests for both frontend and backend
- `npm run lint` - Lint all code

#### Backend Specific
- `npm run dev:backend` - Start backend only
- `npm run seed` - Populate database with sample data
- `npm run migrate` - Run database migrations

#### Frontend Specific
- `npm run dev:frontend` - Start frontend only
- `npm run build` - Build for production
- `npm run preview` - Preview production build

## 🔒 Security Features

- **Authentication**: JWT-based authentication with refresh tokens
- **Authorization**: Role-based access control (RBAC)
- **Rate Limiting**: API rate limiting to prevent abuse
- **Input Validation**: Comprehensive input validation and sanitization
- **CORS Protection**: Configurable CORS policies
- **Security Headers**: Helmet.js for security headers
- **Data Encryption**: Bcrypt for password hashing
- **Audit Logging**: Comprehensive audit trail for all actions

## 📊 Database Schema

### Core Collections:
- **Users**: User accounts with role-based permissions
- **Reports**: Submitted reports of suspicious content
- **Classifications**: NLP analysis results and human reviews
- **AuditLogs**: Complete audit trail of system actions

See `backend/src/models/` for detailed schema definitions.

## 🤖 NLP Pipeline

### Hybrid Architecture

The system uses a **hybrid NLP pipeline** combining state-of-the-art transformer models with rule-based systems:

```
┌─────────────────────────────────────────┐
│         Input Tweet/Content             │
└──────────────┬──────────────────────────┘
               │
    ┌──────────┴──────────┐
    │                     │
┌───▼────┐         ┌──────▼──────┐
│IndicBERT│        │Twitter      │
│         │        │RoBERTa      │
└───┬────┘         └──────┬──────┘
    │                     │
    │Misinformation       │Hate Speech
    │Score                │Score
    │                     │
    └─────────┬───────────┘
              │
      ┌───────▼────────┐
      │Ensemble Layer  │
      │(Weighted Avg)  │
      └───────┬────────┘
              │
      ┌───────▼────────┐
      │Classification  │
      │+ Explainability│
      └────────────────┘
```

### Primary Models

1. **IndicBERT (ai4bharat/indic-bert)**
   - Trained on 12 Indian languages (Telugu, Hindi, Tamil, etc.)
   - Handles code-mixing and transliteration
   - Primary engine for misinformation detection
   - Lightweight quantized version for production

2. **Twitter-RoBERTa (cardiffnlp)**
   - Pre-trained on 140M+ tweets
   - Specialized in hate speech and abusive tone detection
   - Excellent at detecting sarcasm and dog whistles

3. **Rule-Based Systems (Fallback)**
   - Pattern matching for regional slurs and threats
   - Source credibility analysis
   - Telugu/Hindi/English language patterns

### Processing Steps

1. **Content Ingestion**: Retrieve reported content via Twitter API
2. **Text Preprocessing**: 
   - Clean and normalize text
   - Handle transliteration (e.g., "Modi fake hai" → mixed script detection)
   - Extract regional features
3. **Parallel Model Inference**:
   - IndicBERT → Misinformation probability
   - Twitter-RoBERTa → Hate speech score
   - Rule-based → Fallback + context signals
4. **Ensemble Scoring**: Weighted combination of model outputs
5. **Risk Assessment**: Multi-dimensional risk calculation
6. **Human Review Routing**: High-risk content flagged for reviewers
7. **Explainability**: SHAP-like explanations for transparency
8. **Audit Logging**: Complete decision trail

### Ensemble Formula

```javascript
finalMisinfoScore = 
  indicBERT_score × 0.6 +
  ruleBased_score × 0.3 +
  emotionalManipulation × 0.1

overallRisk = 
  misinformationScore × 0.5 +
  hateSpeechScore × 0.35 +
  emotionalManipulation × 0.15
```

### Regional Features

- **Telugu Support**: Unicode detection, transliteration handling, regional slurs
- **Hindi Support**: Devanagari script, code-mixing patterns
- **Code-Mixing Detection**: Automatic detection of mixed-script text
- **Regional Context**: Telangana/Andhra Pradesh political keywords

See `/backend/src/nlp/README.md` for detailed technical documentation.

## 🌍 Localization

The system is designed for users in Telangana and Andhra Pradesh:
- **Language Support**: English, Telugu, and Hindi
- **Cultural Context**: Localized content analysis for regional context
- **Geographic Filtering**: Focus on region-specific social media patterns

## 📈 Monitoring and Analytics

- **Real-time Dashboard**: Live statistics and system health
- **Report Analytics**: Trends in reported content and classifications
- **Performance Metrics**: System response times and accuracy rates
- **Compliance Reports**: Transparency reports for regulatory compliance

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📋 API Documentation

API documentation is available at `/docs/api.md`. The backend exposes RESTful endpoints for:
- User authentication and management
- Report submission and retrieval
- Classification results and reviews
- Analytics and dashboard data
- Admin operations

## 🔍 Testing

### Backend Testing
```bash
cd backend
npm test                 # Run all tests
npm run test:watch      # Run tests in watch mode
```

### Frontend Testing
```bash
cd frontend
npm test                # Run tests
npm run test:coverage  # Run with coverage
```

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- Create an issue in the GitHub repository
- Contact the development team at [support@yourorg.com]
- Review the documentation in the `/docs` folder

## 🙏 Acknowledgments

- Twitter API for social media data access
- TensorFlow community for ML frameworks
- Open source fact-checking organizations
- Regional journalism and transparency advocates

---

**⚠️ Important Note**: This system is designed for transparency and fact-checking purposes only. It does not take direct punitive actions against users but focuses on reporting, verification, and maintaining audit trails for appropriate authorities.