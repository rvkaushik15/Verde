# Verde – Curated E-Commerce Marketplace

### Quality over Quantity. The Best Products. The Best Deals.

## About the Project

**Verde** is a Django-based product catalog and marketplace prototype built around a focused shopping experience. Instead of presenting thousands of unrelated products, it emphasizes a carefully curated electronics catalogue with useful search, filtering, sorting, and product comparison tools.

The project demonstrates backend API development, relational data modeling, validation, responsive storefront design, seed data management, and automated testing. It is designed as an educational and portfolio project.

## Key Objectives

- **Focused Selection:** Present a curated catalogue of products in one consistent marketplace.
- **Quality First:** Display meaningful specifications, ratings, availability, and pricing.
- **Competitive Pricing:** Surface discounts and compare product value.
- **Simplified Shopping:** Reduce decision fatigue with search, filters, and sorting.
- **Value for Money:** Help customers evaluate products by price, rating, category, and brand.

## Features

- Curated catalogue with a seeded collection of products.
- Product search and category, brand, price, rating, discount, and availability filters.
- Pagination and ascending ID ordering for catalogue APIs.
- Product detail view and storefront quick view.
- Grid and list display modes.
- Favorites and product comparison, stored locally in the browser.
- Account registration with server-side validation.
- Password hashing through Django.
- Postman collection for API testing.
- Responsive catalog interface.
- Offline Windows setup using bundled dependency wheels.

## Tech Stack

| Category | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Python, Django |
| API | Django REST Framework |
| Database | SQLite |
| Testing | Django Test Framework |
| API Tools | Postman |
| Version Control | Git and GitHub |

## Project Structure

```text
Verde/
├── accounts/                 # Account model, registration API, and tests
├── config/                   # Django project settings, ASGI, WSGI, and URLs
├── data/                     # Local SQLite database location
├── docs/
│   └── postman/              # Postman collection and environment
├── products/                 # Catalogue models, API, services, migrations, and tests
├── scripts/
│   └── windows/              # Windows setup and launcher scripts
├── static/catalog/           # Storefront CSS and JavaScript
├── templates/catalog/        # Storefront templates
├── vendor/wheels/            # Bundled offline Python dependencies
├── manage.py                 # Django management entry point
├── requirements.txt          # Pinned Python dependencies
└── README.md
```

## API Overview

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/register/` | Register a new account |
| `GET` | `/api/items/` | List catalogue products |
| `QUERY` | `/api/items/` | Filter catalogue products |
| `GET` | `/api/items/<id>/` | Retrieve a product |

The filtering API supports name, category, brand, price range, rating range, discount range, stock status, and availability.

## Getting Started

### Windows Quick Start

From the repository root, double-click [start.bat](start.bat), or run:

```powershell
.\start.bat
```

The launcher creates a virtual environment, installs the bundled dependency wheels, applies database migrations, seeds the sample catalogue, and starts the development server at <http://127.0.0.1:8000/>.

Additional Windows commands:

```powershell
.\run-server.bat
.\run-tests.bat
.\reset-database.bat
```

### Manual Setup

Python 3.11 or newer is required.

```bash
python -m venv .venv
```

Activate the environment:

```powershell
# Windows PowerShell
.venv\Scripts\Activate.ps1
```

```bash
# macOS or Linux
source .venv/bin/activate
```

Install dependencies and initialize the project:

```bash
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py seed_items
python manage.py runserver
```

Open <http://127.0.0.1:8000/> in your browser.

## Running Tests

```bash
python manage.py test
```

Windows users can also run:

```powershell
.\run-tests.bat
```

Tests run against an isolated test database and do not replace the local catalogue.

## Postman Collection

Import [verde.postman_collection.json](docs/postman/verde.postman_collection.json) and [local.postman_environment.json](docs/postman/local.postman_environment.json) into Postman. Select the **Verde Local** environment to test registration, catalogue listing, filtering, pagination, and product detail endpoints.

## Configuration

Local development defaults are provided in [config/settings.py](config/settings.py). The following environment variables are supported:

| Variable | Purpose |
|---|---|
| `DJANGO_SECRET_KEY` | Django secret key |
| `DJANGO_DEBUG` | Enable or disable debug mode |
| `DJANGO_ALLOWED_HOSTS` | Comma-separated list of allowed hosts |

For deployment, use a private randomly generated secret key, disable debug mode, configure production hosts, and replace SQLite with a production database. This project is a learning and portfolio application and should not be exposed publicly without additional authentication, authorization, security, and infrastructure hardening.

## Current Scope

- Account registration is implemented.
- Sign-in and authenticated shopping sessions are not currently implemented.
- Shopping cart and checkout flows are not currently implemented.
- Browser favorites and comparisons are stored locally.

## Future Enhancements

- User sign-in and account dashboards.
- Shopping cart and checkout functionality.
- Order management and tracking.
- AI-powered product recommendations.
- Automated price comparison.
- Historical price tracking.
- Product quality and specification scoring.
- Personalized deal notifications.
- Advanced product comparison tools.
- Production deployment configuration and payment integration.

## License

This project is developed for educational and portfolio purposes. Usage terms can be updated when a license is selected.

---

**Quality over Quantity. Always.**
