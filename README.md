# Restaurant Brand App

An AI-powered restaurant brand management and content generation application built with FastAPI backend and Next.js frontend.

## Features

- **User Authentication**: Secure user registration and login with Supabase
- **Brand Definition**: Upload brand images and define brand style through prompts
- **Content Generation**: AI-powered content creation using agentic architecture
- **Recommendations**: Get inspired with post ideas and manage saved content
- **Three-Tab Interface**: Organized workflow for brand management

## Architecture

### Backend (FastAPI)
- **Agentic Architecture**: Multiple collaborating AI agents
  - **Planner Agent**: Creates content strategy and planning
  - **Detailer Agent**: Refines plans with specific details
  - **Designer Agent**: Handles visual content creation and image processing
  - **Critic Agent**: Reviews and improves generated content
- **Authentication**: JWT-based authentication with Supabase
- **Database**: Supabase for user data, brands, and content storage

### Frontend (Next.js 20+)
- **Modern UI**: Pink/blue gradient color scheme with Tailwind CSS
- **Three Main Tabs**:
  1. **Brand & Account**: User registration, brand image upload, brand definition
  2. **Content Generation**: Upload images, provide instructions, generate branded content
  3. **Recommendations**: Post ideas, saved content, quick actions
- **Responsive Design**: Mobile-first approach with modern components

## Setup Instructions

### Prerequisites
- Python 3.8+
- Node.js 18+
- Supabase account
- OpenAI API key

### Backend Setup

1. Navigate to the backend directory:
```bash
cd Restaurant_Brand_App_v1/backend
```

2. Create and activate virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Set up environment variables:
```bash
cp env_example.txt .env
# Edit .env with your actual values
```

5. Run the backend:
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd Restaurant_Brand_App_v1/frontend
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp env_example.txt .env.local
# Edit .env.local with your actual values
```

4. Run the frontend:
```bash
npm run dev
```

### Supabase Setup

1. Create a new Supabase project
2. Set up the following tables:

```sql
-- Users table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    brand_image_url TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Brands table
CREATE TABLE brands (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    brand_prompt TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Content table
CREATE TABLE content (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    instructions TEXT NOT NULL,
    generated_content JSONB,
    processed_images JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Posts table
CREATE TABLE posts (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    caption TEXT NOT NULL,
    image_url TEXT,
    category VARCHAR(100),
    is_saved BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW()
);
```

3. Set up Supabase Storage for brand images:
   - Create a bucket named "brand-images"
   - Set appropriate permissions

## Usage

### 1. Account Creation & Brand Setup
- Register with username, password, and brand image
- Define your brand style through detailed prompts
- Upload a reference image that represents your brand

### 2. Content Generation
- Upload images you want to style according to your brand
- Provide specific instructions for content creation
- Generate posts with captions, hashtags, and styling recommendations

### 3. Recommendations
- Browse AI-generated post ideas
- Save interesting recommendations
- View your content generation history
- Get personalized suggestions based on your brand

## API Endpoints

### Authentication
- `POST /auth/register` - User registration
- `POST /auth/login` - User login

### Brand Management
- `POST /brand/create` - Create/update brand
- `GET /brand` - Get user's brand

### Content Generation
- `POST /content/generate` - Generate content
- `GET /content/history` - Get content history

### Recommendations
- `GET /recommendations` - Get recommendations

## Technology Stack

### Backend
- FastAPI
- Supabase
- OpenAI API
- JWT Authentication
- Pillow (Image Processing)

### Frontend
- Next.js 20+
- React 18+
- TypeScript
- Tailwind CSS
- Supabase Client
- React Dropzone
- React Hot Toast

## Development

The application follows a clean architecture with:
- Separation of concerns between frontend and backend
- Agentic AI architecture for content generation
- Modern React patterns with hooks and context
- Responsive design with Tailwind CSS
- Type-safe development with TypeScript

## License

This project is for demonstration purposes.
