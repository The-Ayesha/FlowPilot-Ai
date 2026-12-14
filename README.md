# FlowPilot AI

FlowPilot AI is a multi-tenant AI Agent SaaS platform for creating
AI-powered support agents, connecting knowledge sources, and deploying
assistants through an embeddable chat widget.

The platform combines a React + Vite frontend with a Django REST
Framework backend, PostgreSQL + pgvector, Redis, Celery, and
OpenRouter-powered language and embedding models.

## Table of Contents

1.  [Overview](#overview)
2.  [Features](#features)
3.  [Technology Stack](#technology-stack)
4.  [Architecture](#architecture)
5.  [Authentication and Accounts](#authentication-and-accounts)
6.  [Organizations and RBAC](#organizations-and-rbac)
7.  [AI Agent Management](#ai-agent-management)
8.  [Knowledge Base](#knowledge-base)
9.  [RAG Chat Pipeline](#rag-chat-pipeline)
10. [Chat Widget](#chat-widget)
11. [Conversations and Usage](#conversations-and-usage)
12. [Plans and Billing](#plans-and-billing)
13. [Project Structure](#project-structure)
14. [Environment Configuration](#environment-configuration)
15. [Docker Setup](#docker-setup)
16. [Frontend Setup](#frontend-setup)
17. [API Documentation](#api-documentation)
18. [Testing and Troubleshooting](#testing-and-troubleshooting)
19. [Security](#security)
20. [Development Notes](#development-notes)

## Overview

FlowPilot AI provides a workspace for users and teams to create,
configure, and manage AI agents.

``` text
Registration / Login
        |
        v
 Organization / Workspace
        |
        v
     AI Agent
        |
        v
 Configure Agent
        |
        v
 Add Knowledge (Text / URL / PDF / TXT)
        |
        v
 Celery Processing -> Extraction -> Chunking
        |
        v
 Embeddings -> PostgreSQL + pgvector
        |
        v
 Vector Retrieval + RAG + LLM
        |
        v
 AI Response -> Conversation History -> Usage
```

## Features

### Accounts and authentication

-   User registration and login
-   JWT authentication and token refresh
-   Google social login
-   GitHub social login
-   User profile viewing and editing
-   Logout
-   Forgot-password and password-reset flow
-   Change-password functionality

### Organizations and team access

-   Organization/workspace management
-   Multi-tenant organization isolation
-   Organization membership management
-   Role-based access control (Owner, Admin, Member)
-   Role-based restrictions for agent and knowledge-base management

### AI agents

-   Create, view, edit, and soft-delete agents
-   Restore soft-deleted agents
-   Configure system prompts, AI models, and temperature
-   Agent status management
-   Agent-specific knowledge retrieval
-   Agent chat testing

### Knowledge base and RAG

-   Custom text knowledge
-   Website URL ingestion
-   PDF document upload
-   TXT document upload
-   Asynchronous processing with Celery
-   Text extraction, cleaning, and chunking
-   Embedding generation
-   PostgreSQL vector storage with pgvector
-   Vector similarity retrieval
-   Context-aware LLM responses

### Conversations and usage

-   Conversation list and detail views
-   Conversation-specific message history
-   User and assistant messages
-   Usage tracking

### Widget and billing

-   Embeddable website chat widget
-   Agent-specific widget key
-   Widget appearance configuration
-   Free, Pro, and Business plans
-   Plan-based agent and organization quotas
-   Stripe Checkout for paid plans
-   Stripe webhook handling

## Technology Stack

  Technology                    Purpose
  ----------------------------- --------------------------------------
  Python                        Backend language
  Django                        Backend framework
  Django REST Framework         REST APIs
  React                         Frontend
  Vite                          Frontend tooling
  PostgreSQL                    Relational database
  pgvector                      Vector storage and similarity search
  Redis                         Celery broker / supporting cache
  Celery                        Background processing
  OpenRouter                    LLM and embedding API access
  SimpleJWT                     JWT authentication
  django-allauth                Social authentication integration
  Stripe                        Checkout and subscription payments
  Docker Compose                Local multi-service environment
  Bootstrap / Bootstrap Icons   Frontend styling and icons

## Architecture

``` text
                React + Vite
                    |
                    v
              Django REST API
                    |
        +-----------+-----------+
        |           |           |
        v           v           v
   PostgreSQL     Redis      OpenRouter
   + pgvector       |         AI APIs
        ^           v           ^
        |         Celery        |
        |           |           |
        +-----------+-----------+
                    |
                    v
                RAG Services
          Embedding / Retrieval / LLM
```

## Authentication and Accounts

The account system supports standard authentication and configured
social login providers: - Registration and login - JWT access and
refresh tokens - Google login - GitHub login - Profile editing -
Logout - Forgot-password and password reset - Password change

Protected API requests use JWT authentication.

## Organizations and RBAC

FlowPilot AI uses organization-based multi-tenancy. Users can access
organizations they own or belong to.

  Role     Access
  -------- ---------------------------------------------------------
  Owner    Full access to the owned organization and its resources
  Admin    Organization-level management permissions
  Member   Restricted access to permitted resources

Management actions are restricted to authorized roles. Members retain
access to permitted viewing and chat workflows.

Organization-scoped resources include agents, knowledge bases and
documents, conversations, and usage records. API permissions and
queryset filtering restrict access to resources available to the
authenticated user. Knowledge retrieval is scoped to the relevant agent.

## AI Agent Management

Agent configuration includes name, description, system prompt, AI model,
temperature, status, and widget appearance settings.

Agent lifecycle: - Create - View - Update - Soft delete - Restore

Soft-deleted agents are excluded from active listings and agent quota
counts. Restoring an agent is subject to the applicable plan limit.

## Knowledge Base

Knowledge can be added through: 1. Website URL 2. PDF document 3. TXT
document 4. Custom text

### Processing pipeline

``` text
Knowledge Source
      |
   Django API
      |
  Celery Task
      |
 Text Extraction
      |
 Text Cleaning
      |
 Text Chunking
      |
 Embedding Generation
      |
 PostgreSQL + pgvector
```

Processing statuses include `UPLOADED`, `PROCESSING`, `COMPLETED`, and
`FAILED`. Document processing is asynchronous where applicable.

Embedding generation depends on a valid OpenRouter embedding model and
available provider quota or credits.

## RAG Chat Pipeline

FlowPilot AI uses Retrieval-Augmented Generation to ground responses in
the knowledge assigned to an agent.

``` text
User Question
      |
Query Embedding
      |
Vector Similarity Search
      |
Relevant Knowledge Chunks
      |
Context Construction
      |
Agent Prompt + Conversation History + Question
      |
Language Model
      |
AI Response
      |
Save Assistant Message
```

The retrieval service searches relevant vector embeddings. Retrieved
context is supplied to the language model together with agent
instructions and conversation context.

## Chat Widget

Agents can be deployed on websites through an embeddable chat widget.
The backend serves the widget script at:

``` text
/static/agents/widget.js
```

The widget uses an agent-specific widget key and supports configurable
appearance settings. Use the embed code generated by the FlowPilot AI
frontend. Do not expose private API credentials in public website code.

## Conversations and Usage

Conversation history supports listing accessible conversations, viewing
conversation details, and viewing messages belonging to a specific
conversation. Message history is separated by conversation and access is
restricted by organization permissions.

The usage area exposes usage information through the backend usage API.
Usage records participate in the platform's organization and billing
logic.

## Plans and Billing

Configured plan limits:

  Plan         Agents / Chatbots   Organizations
  ---------- ------------------- ---------------
  Free                         1               1
  Pro                          2               2
  Business             Unlimited       Unlimited

Agent quotas are account-wide across organizations owned by the account.
Active and inactive agents count toward the quota; soft-deleted agents
do not. Restoring a deleted agent must respect the current quota.
Organization monthly request usage is tracked at the organization level.

Paid plan checkout uses Stripe Checkout. Subscription events are handled
through:

``` text
POST /api/billing/webhook/stripe/
```

The Free plan does not require Stripe checkout. Paid plan activation
depends on successful payment/subscription processing and webhook
handling.

## Project Structure

``` text
FlowPilot-Ai/
├── accounts/
├── agents/
├── conversations/
├── knowledge/
├── billing/
├── usage/
├── core/
├── services/
│   ├── embedding_service.py
│   ├── retrieval_service.py
│   ├── rag_service.py
│   ├── llm_service.py
│   └── exception_handler.py
├── config/
├── frontend/
│   └── src/
├── Dockerfile
├── docker-compose.yml
├── requirements.txt
├── manage.py
├── .env.example
├── .gitignore
└── README.md
```

The exact files may evolve as development continues.

## Environment Configuration

Create a local `.env` file using `.env.example` as a template. Configure
Django, PostgreSQL, Redis, OpenRouter, email, Google OAuth, GitHub
OAuth, and Stripe variables as required by the project settings.

Example placeholders:

``` env
# Django
DEBUG=True
SECRET_KEY=replace-with-a-local-secret-key

# Database
POSTGRES_DB=flowpilot
POSTGRES_USER=postgres
POSTGRES_PASSWORD=replace-me
POSTGRES_HOST=postgres
POSTGRES_PORT=5432

# Redis
REDIS_HOST=redis
REDIS_PORT=6379

# OpenRouter
OPENROUTER_API_KEY=your-openrouter-api-key
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
OPENROUTER_EMBEDDING_MODEL=your-embedding-model
OPENROUTER_LLM_MODEL=openai/gpt-4o-mini

# Email
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=your-gmail-app-password
DEFAULT_FROM_EMAIL=your-email@gmail.com

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# GitHub OAuth
GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret

# Stripe Test Mode
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key
STRIPE_WEBHOOK_SECRET=whsec_your_stripe_webhook_secret
```

These are placeholders, not working credentials. Use the exact variable
names expected by the project's settings. Never commit a real `.env`
file, API key, password, OAuth secret, or Stripe secret to GitHub.

## Docker Setup

Run commands from the project root.

Build and start:

``` powershell
docker compose up -d --build
```

Check containers:

``` powershell
docker compose ps
```

Apply migrations:

``` powershell
docker compose exec django python manage.py migrate
```

Run Django checks:

``` powershell
docker compose exec django python manage.py check
```

View backend logs:

``` powershell
docker logs --tail 100 flowpilot_django
```

View Celery logs:

``` powershell
docker logs --tail 100 flowpilot_celery
```

Stop services:

``` powershell
docker compose down
```

Container names may differ if the Compose configuration changes.

## Frontend Setup

The frontend uses React and Vite. From the frontend directory:

``` powershell
cd frontend
npm install
npm run dev
```

Vite prints the local development URL in the terminal.

For a production build:

``` powershell
npm run build
```

Configure the frontend API base URL to point to the running Django
backend.

## API Documentation

When the backend is running:

``` text
OpenAPI schema: /api/schema/
Swagger UI:     /api/docs/
```

Local Swagger URL:

``` text
http://127.0.0.1:8000/api/docs/
```

Common API route groups:

  Area                   Route
  ---------------------- --------------------------------
  Authentication         `/api/auth/`
  Organizations          `/api/organizations/`
  Organization members   `/api/organization-members/`
  Agents                 `/api/agents/`
  Conversations          `/api/conversations/`
  Usage                  `/api/usage/`
  Stripe webhook         `/api/billing/webhook/stripe/`

Use Swagger for the current request methods, parameters, and detailed
endpoint paths.

## Testing and Troubleshooting

Run backend tests:

``` powershell
docker compose exec django python manage.py test
```

Useful diagnostics:

``` powershell
docker compose ps
docker logs --tail 100 flowpilot_django
docker logs --tail 100 flowpilot_celery
```

### Knowledge processing stays pending or uploaded

Check that the Celery worker is running. Inspect Celery logs and verify
the embedding model and OpenRouter quota.

### OpenRouter returns HTTP 429

The provider's rate limit or quota has been reached. Wait for the
provider's reset or use a model/account configuration with available
quota.

### Social login configuration errors

Verify provider credentials, callback URLs, and Django social
application/site configuration.

### Stripe webhook errors

Verify the webhook signing secret and confirm the request uses the
expected HTTP method and signature.

## Security

The application uses authentication and permission checks to protect API
resources.

Security measures and considerations include: - JWT authentication for
protected endpoints - Organization-level access restrictions -
Role-based permissions for team operations - Agent-scoped knowledge
retrieval - Environment-based secret configuration - Stripe webhook
signature verification - Soft deletion for agent lifecycle management -
Structured API errors that avoid exposing internal exception details

Before production deployment: - Set `DEBUG=False` - Use a strong,
private Django secret key - Configure HTTPS - Restrict allowed hosts and
CORS origins - Store secrets securely - Configure production email
delivery - Set up database backups and monitoring - Verify OAuth
callback URLs and Stripe webhook configuration

## Development Notes

The project includes development workflows for account access,
organization and agent management, knowledge ingestion, RAG chat,
conversation history, usage tracking, and subscription-related
functionality.

External provider availability can affect workflows. Embedding and LLM
requests depend on the configured OpenRouter model and account quota.
Email, OAuth, and Stripe workflows also depend on valid external
credentials.

This README documents the current project direction and known workflows.
For exact endpoint behavior and current configuration, use the source
code, environment settings, and API schema as the technical reference.

## License

This project is developed as the FlowPilot AI SaaS platform.
