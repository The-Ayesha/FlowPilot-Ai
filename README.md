# FlowPilot AI

FlowPilot AI is a backend-first, multi-tenant AI Agent SaaS platform built with Django, Django REST Framework, PostgreSQL, pgvector, Redis, Celery, and AI APIs.

The platform allows users to create AI agents, configure agent instructions, add knowledge sources, process knowledge asynchronously, perform vector similarity search, and generate context-aware responses using Retrieval-Augmented Generation (RAG).

---

## 1. Project Overview

FlowPilot AI provides an API-based platform for creating and managing AI support agents.

The main workflow is:

```text
User Registration
       ↓
Login
       ↓
Organization / Workspace
       ↓
Create AI Agent
       ↓
Configure Agent
       ↓
Add Knowledge
       ↓
Celery Processing
       ↓
Text Extraction
       ↓
Text Cleaning
       ↓
Text Chunking
       ↓
Embeddings
       ↓
PostgreSQL + pgvector
       ↓
Vector Similarity Search
       ↓
RAG
       ↓
LLM Response
       ↓
Conversation + Usage Tracking
```

---

## 2. Main Features

* User registration and authentication
* JWT authentication
* User profile
* Organization/workspace management
* Multi-tenant organization isolation
* AI agent creation and management
* Agent system prompt configuration
* AI model configuration
* Temperature configuration
* Agent status management
* Knowledge base management
* Website URL knowledge sources
* PDF document upload
* TXT document support
* Custom text knowledge
* Asynchronous document processing with Celery
* Text extraction and cleaning
* Text chunking
* Embedding generation
* PostgreSQL vector storage using pgvector
* Vector similarity search
* Retrieval-Augmented Generation (RAG)
* Conversation management
* Message history
* Usage tracking
* REST API
* OpenAPI schema
* Swagger API documentation
* Error handling
* Application logging
* Automated tests
* Docker-based development environment

---

## 3. Technology Stack

| Technology            | Purpose                              |
| --------------------- | ------------------------------------ |
| Python                | Backend programming                  |
| Django                | Web framework                        |
| Django REST Framework | REST APIs                            |
| PostgreSQL            | Primary database                     |
| pgvector              | Vector storage and similarity search |
| Redis                 | Message broker / cache               |
| Celery                | Asynchronous background processing   |
| OpenRouter            | AI model and embedding API           |
| JWT                   | Authentication                       |
| Docker                | Containerization                     |
| drf-spectacular       | OpenAPI / Swagger documentation      |

---

## 4. Project Architecture

The project follows a backend service-oriented structure.

```text
flowpilot-ai/
│
├── accounts/
│   ├── models.py
│   ├── serializers.py
│   ├── views.py
│   ├── urls.py
│   └── tests.py
│
├── agents/
│   ├── models.py
│   ├── serializers.py
│   ├── views.py
│   ├── urls.py
│   └── tests.py
│
├── conversations/
│   ├── models.py
│   ├── serializers.py
│   ├── views.py
│   ├── urls.py
│   └── tests.py
│
├── core/
│   ├── models.py
│   ├── serializers.py
│   ├── views.py
│   ├── urls.py
│   └── tests.py
│
├── knowledge/
│   ├── models.py
│   ├── serializers.py
│   ├── tasks.py
│   ├── views.py
│   ├── urls.py
│   └── tests.py
│
├── services/
│   ├── embedding_service.py
│   ├── retrieval_service.py
│   ├── rag_service.py
│   ├── llm_service.py
│   └── exception_handler.py
│
├── usage/
│   ├── models.py
│   ├── serializers.py
│   ├── views.py
│   ├── urls.py
│   └── tests.py
│
├── config/
│   ├── settings.py
│   └── urls.py
│
├── Dockerfile
├── docker-compose.yml
├── requirements.txt
├── .env
├── .env.example
├── .gitignore
├── manage.py
└── README.md
```

---

## 5. Multi-Tenancy

FlowPilot AI uses organization-based multi-tenancy.

Each organization owns its resources such as:

* Agents
* Knowledge bases
* Documents
* Conversations
* Usage records

Resources are filtered using the authenticated user's organization access.

Cross-organization access is prevented through API-level authorization and queryset filtering.

Agent knowledge retrieval is also scoped to the specific agent so that an agent retrieves knowledge only from its own knowledge base.

---

## 6. Knowledge Ingestion

Knowledge can be added using:

1. Website URL
2. PDF document
3. TXT document
4. Custom text

The ingestion process is asynchronous for document processing.

### Ingestion Pipeline

```text
Knowledge Source
      ↓
Django API
      ↓
Celery Task
      ↓
Document Processing
      ↓
Text Extraction
      ↓
Text Cleaning
      ↓
Chunking
      ↓
Embedding Generation
      ↓
PostgreSQL + pgvector
```

Document processing status can move through states such as:

```text
UPLOADED
   ↓
PROCESSING
   ↓
COMPLETED
```

If processing fails:

```text
PROCESSING
   ↓
FAILED
```

---

## 7. RAG Architecture

FlowPilot AI uses Retrieval-Augmented Generation.

The RAG pipeline is:

```text
User Question
      ↓
Query Embedding
      ↓
Vector Similarity Search
      ↓
Relevant Document Chunks
      ↓
Context Construction
      ↓
System Prompt
      +
Conversation History
      +
Retrieved Context
      +
User Question
      ↓
LLM
      ↓
AI Answer
      ↓
Save Assistant Message
```

### Retrieval

The user's question is converted into an embedding.

The system searches PostgreSQL/pgvector for the most relevant document chunks using vector distance.

Only chunks belonging to the authenticated organization and requested agent are retrieved.

### Prompt Construction

The final LLM request contains:

* Agent system prompt
* Conversation history
* Retrieved knowledge-base context
* Current user question

The model is instructed to use the provided knowledge context and avoid inventing information.

---

## 8. Conversation Flow

A chat request follows this flow:

```text
POST /api/agents/{agent_id}/chat/
        ↓
Authenticate User
        ↓
Verify Agent Access
        ↓
Create / Retrieve Conversation
        ↓
Save User Message
        ↓
Retrieve Conversation History
        ↓
Run RAG Pipeline
        ↓
Generate AI Response
        ↓
Save Assistant Message
        ↓
Create Usage Record
        ↓
Return Response + Sources
```

---

## 9. API Documentation

OpenAPI schema:

```text
/api/schema/
```

Swagger UI:

```text
/api/docs/
```

When the Django container is running, Swagger can be opened at:

```text
http://127.0.0.1:8000/api/docs/
```

---

## 10. Main API Endpoints

### Authentication

```text
POST /api/auth/register/
POST /api/auth/token/
POST /api/auth/token/refresh/
GET  /api/auth/me/
```

### Organizations

```text
GET  /api/organizations/
POST /api/organizations/
GET  /api/organizations/{id}/
```

### Agents

```text
GET    /api/agents/
POST   /api/agents/
GET    /api/agents/{id}/
PUT    /api/agents/{id}/
PATCH  /api/agents/{id}/
DELETE /api/agents/{id}/
```

### Agent Chat

```text
POST /api/agents/{agent_id}/chat/
```

### Knowledge

```text
GET  /api/knowledge/
POST /api/knowledge/
```

Knowledge base, source, and document endpoints are available through the documented REST API.

### Conversations

```text
GET  /api/conversations/
POST /api/conversations/
GET  /api/conversations/{id}/
```

### Usage

```text
GET /api/usage/
```

---

## 11. Docker Services

The application runs using Docker Compose.

Services:

```text
Django
PostgreSQL
Redis
Celery
```

Start the project:

```powershell
docker compose up -d
```

Check services:

```powershell
docker compose ps
```

Stop services:

```powershell
docker compose down
```

View Django logs:

```powershell
docker compose logs django
```

View Celery logs:

```powershell
docker compose logs celery
```

---

## 12. Django Commands

Run Django system checks:

```powershell
docker compose exec django python manage.py check
```

Run migrations:

```powershell
docker compose exec django python manage.py migrate
```

Run tests:

```powershell
docker compose exec django python manage.py test
```

Create migrations after model changes:

```powershell
docker compose exec django python manage.py makemigrations
```

Apply migrations:

```powershell
docker compose exec django python manage.py migrate
```

---

## 13. Environment Configuration

The project uses environment variables through `.env`.

A template is provided in:

```text
.env.example
```

Required configuration includes:

```text
DEBUG
SECRET_KEY

POSTGRES_DB
POSTGRES_USER
POSTGRES_PASSWORD
POSTGRES_HOST
POSTGRES_PORT

REDIS_HOST
REDIS_PORT

OPENROUTER_API_KEY
OPENROUTER_BASE_URL
OPENROUTER_EMBEDDING_MODEL
OPENROUTER_LLM_MODEL
```

Do not commit real API keys, passwords, or other secrets to source control.

---

## 14. Testing

The project includes automated Django REST Framework tests.

Run:

```powershell
docker compose exec django python manage.py test
```

The authentication test suite verifies:

* User registration
* User login
* JWT token generation

Multi-tenant access isolation has also been verified through API testing.

---

## 15. Error Handling and Logging

The application uses a custom DRF exception handler.

API errors are returned using structured HTTP responses.

Unexpected server-side exceptions are logged without exposing internal error details to API clients.

Application logging is configured for Django and service-layer components.

---

## 16. Security

The project includes:

* JWT authentication
* Authenticated access to protected resources
* Organization-level resource isolation
* Agent-level knowledge isolation
* API permission checks
* Environment-based secret configuration
* Safe internal server error responses

Production deployments should use secure secret values and should not expose development credentials.

---

## 17. Current RAG Knowledge Flow

Example:

```text
AI_in_education_Doc.pdf
          ↓
PDF extraction
          ↓
Text cleaning
          ↓
Text chunking
          ↓
83 document chunks
          ↓
1024-dimensional embeddings
          ↓
PostgreSQL + pgvector
          ↓
Vector retrieval
          ↓
RAG context
          ↓
LLM
```

---

## 18. Project Scope

### Included

* AI agents
* Multi-tenancy
* Authentication
* Knowledge bases
* PDF/TXT/text/URL ingestion
* Celery processing
* Embeddings
* Vector retrieval
* RAG
* Conversations
* Usage tracking
* REST APIs
* API documentation
* Error handling
* Logging
* Tests
* Docker

### Out of Scope

The following features are intentionally not included in the MVP:

* Google OAuth
* Stripe
* Shopify
* Advanced RBAC/team permissions
* React/Next.js frontend
* Production billing
* Advanced analytics
* Voice AI
* WhatsApp integration
* CRM integrations

---

## 19. Development Status

The backend MVP includes:

```text
Docker                         ✓
PostgreSQL                     ✓
pgvector                       ✓
Redis                          ✓
Celery                         ✓
Django                         ✓
Django REST Framework          ✓
JWT Authentication             ✓
Organizations                  ✓
Multi-tenancy                  ✓
AI Agents                      ✓
Knowledge Bases                ✓
PDF/TXT/Text/URL ingestion     ✓
Document processing            ✓
Embeddings                     ✓
Vector retrieval               ✓
RAG pipeline                   ✓
Conversations                  ✓
Usage tracking                 ✓
OpenAPI / Swagger              ✓
Error handling                 ✓
Logging                        ✓
Automated tests                ✓
```

---

## 20. External AI Dependency

FlowPilot AI uses OpenRouter for AI model and embedding API access.

The embedding pipeline requires a working embedding API configuration.

The final LLM response also requires an OpenRouter account/model with available API access and credits.

If the external AI provider returns an error, the API handles the error through the application's exception-handling layer.

---

## 21. Quick Start

Clone or open the project and configure the environment:

```text
.env
```

Install dependencies if running outside Docker:

```powershell
pip install -r requirements.txt
```

Start Docker services:

```powershell
docker compose up -d
```

Apply migrations:

```powershell
docker compose exec django python manage.py migrate
```

Check the project:

```powershell
docker compose exec django python manage.py check
```

Run tests:

```powershell
docker compose exec django python manage.py test
```

Open the API:

```text
http://127.0.0.1:8000/api/
```

Open Swagger:

```text
http://127.0.0.1:8000/api/docs/
```

---

## 22. Architecture Summary

```text
                         ┌─────────────────┐
                         │     Client      │
                         └────────┬────────┘
                                  │
                                  ▼
                         ┌─────────────────┐
                         │  Django + DRF   │
                         └───────┬─────────┘
                                 │
              ┌──────────────────┼──────────────────┐
              │                  │                  │
              ▼                  ▼                  ▼
       ┌────────────┐     ┌─────────────┐    ┌────────────┐
       │ PostgreSQL │     │    Redis    │    │ OpenRouter │
       │ + pgvector │     │             │    │  AI APIs   │
       └──────┬─────┘     └──────┬──────┘    └─────┬──────┘
              │                  │                  │
              │                  ▼                  │
              │           ┌─────────────┐          │
              │           │    Celery   │          │
              │           └──────┬──────┘          │
              │                  │                  │
              └──────────────────┼──────────────────┘
                                 │
                                 ▼
                        ┌─────────────────┐
                        │  RAG Services   │
                        │                 │
                        │ Embedding       │
                        │ Retrieval       │
                        │ RAG             │
                        │ LLM             │
                        └─────────────────┘
```

---

## 23. License

This project is developed as an academic/backend engineering MVP for the FlowPilot AI project.

````

After pasting, press **Ctrl + S**.

Then run:

```powershell
Get-ChildItem -Force | Select-Object Name
````

We should now have both:

```text
.env
.env.example
README.md
```

After that, we'll do the **final project verification** rather than adding unnecessary features.
