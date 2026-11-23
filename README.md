# Verde

Verde is a Django-powered product catalog with a responsive storefront and a small JSON API. It includes a seeded 20-item catalog, product browsing and filtering, pagination, item detail views, and account registration.

## Features

- Browse products in a responsive catalog with search, category and brand filters, sorting, and grid/list views.
- Open product details, save favorites, compare up to three products, and share items. Browser preferences and saved items are stored locally in the browser.
- Register an account through a validated API endpoint. Passwords are stored as Django password hashes; registration does not provide sign-in or authenticated API access.
- List, paginate, inspect, and filter catalog items through read-only API endpoints.
- Start the project on Windows using the included scripts and bundled Python wheels, including when package-index access is unavailable.

## Requirements

- Python 3.11 or newer. Use a Python version supported by the pinned Django release.
- Windows is required for the included `.bat` launchers. The Django app can also be run manually on macOS and Linux.
- Postman is optional; the collection and local environment are in [`postman/`](postman/).

## Quick start on Windows

From the repository folder, double-click `START_HERE.bat`, or run:

```powershell
.\START_HERE.bat
```

The launcher creates `.venv` if needed, installs the pinned dependencies from `wheels/`, applies migrations, ensures the sample catalog is present, and starts the server at <http://127.0.0.1:8000/>. The bundled wheels make the Windows setup work offline. `RUN_SERVER.bat` starts the server without opening the editor; `RUN_TESTS.bat` runs the test suite; and `RESET_DATABASE.bat` asks before deleting and recreating the local database.

### Manual setup

The same Django setup can be run on any supported platform with Python and package-index access:

```text
python -m venv .venv
```

Activate the environment (`.venv\Scripts\Activate.ps1` in PowerShell, or `source .venv/bin/activate` on macOS/Linux), then run:

```text
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py seed_items
python manage.py runserver
```

Open <http://127.0.0.1:8000/>. The seed command is safe to rerun: it adds the sample products only when the catalog is empty.

## Tests

Run the Django test suite with:

```text
python manage.py test
```

On Windows, `RUN_TESTS.bat` prepares the local environment and runs the same suite. Tests use an isolated test database and do not reset the local catalog.

## API

All routes are served from the same origin as the storefront. JSON request bodies use `Content-Type: application/json`. Invalid request data returns HTTP 400; item detail requests for missing IDs return HTTP 404.

| Method and path | Behavior |
| --- | --- |
| `POST /api/register/` | Validate and register an account |
| `GET /api/items/` | List catalog items, optionally paginated |
| `QUERY /api/items/` | Filter catalog items; read-only |
| `GET /api/items/<id>/` | Retrieve one item |

### Registration

`POST /api/register/` expects four JSON strings:

```json
{
  "name": "Madhu",
  "email": "madhu@example.com",
  "phone_number": "0987654321",
  "password": "Password@123"
}
```

Names are trimmed and must be 1-20 characters. Emails are validated, lowercased, limited to 100 characters, and unique without regard to case. Phone numbers must contain exactly 10 ASCII digits and be unique. Passwords must be 8-30 characters and include an uppercase letter, a lowercase letter, a digit, and a non-whitespace special character. Success returns HTTP 201 with the account ID, name, normalized email, phone number, and a message; the password is never returned.

### Listing and pagination

`GET /api/items/` returns an array ordered by ascending ID. With no pagination parameters it returns all items. Supplying either `page` or `page_size` enables pagination; omitted values default to page 1 and page size 10. Both values must be positive integers, and page size is capped at 100. Pages beyond the end return an empty array.

### Filtering

`QUERY /api/items/` accepts an optional JSON object. An omitted body or `{}` matches all products and returns `{"total": <count>, "items": [...]}`. Filters are combined:

| Field | Filter |
| --- | --- |
| `name` | Case-insensitive substring |
| `category`, `brand` | Case-insensitive exact match |
| `min_price`, `max_price` | Inclusive non-negative bounds, up to 2 decimal places |
| `min_rating`, `max_rating` | Inclusive bounds from 0 to 5, up to 2 decimal places |
| `min_discount`, `max_discount` | Inclusive whole-number percentages from 0 to 100 |
| `in_stock` | JSON boolean; true means quantity above zero |
| `is_available` | JSON boolean matching the availability field |

Unknown fields, non-object bodies, invalid values, and reversed ranges return HTTP 400. Results are ordered by ascending ID. For example:

```json
{
  "category": "Electronics",
  "min_price": 2000,
  "max_price": 10000,
  "min_rating": 4,
  "in_stock": true
}
```

### Item response

List, filter, and detail responses include `id`, `name`, `description`, `category`, `brand`, `price`, `discount_percentage`, `stock_quantity`, `rating`, `is_available`, `created_at`, and `updated_at`. Price and rating are JSON numbers; timestamps are ISO 8601 strings.

### Postman

Import [`Django_Backend_Assessment.postman_collection.json`](postman/Django_Backend_Assessment.postman_collection.json) and [`Local.postman_environment.json`](postman/Local.postman_environment.json) into Postman, then select the **Local** environment. The collection includes registration, listing, pagination, filtering, and detail requests.

## Project layout

| Path | Purpose |
| --- | --- |
| `accounts/` | Account model, registration validation, route, and tests |
| `products/` | Catalog model, API, filtering, seed data, migrations, and tests |
| `backend/` | Django settings and root URL configuration |
| `templates/`, `static/` | Storefront template, styles, and browser behavior |
| `postman/` | API request collection and local environment |
| `wheels/` | Pinned wheels used by the offline Windows setup |
| `data/` | Local SQLite database location; database files are not tracked |
| `manage.py` | Django management entry point |

## Configuration and deployment notes

Local defaults are intended for development. Settings can be overridden with environment variables:

- `DJANGO_SECRET_KEY` sets Django's secret key.
- `DJANGO_DEBUG` controls debug mode (`true`/`false`; defaults to `true` locally).
- `DJANGO_ALLOWED_HOSTS` is a comma-separated host list (defaults to `127.0.0.1,localhost,[::1]`).

For any deployment, set a private, randomly generated `DJANGO_SECRET_KEY`, disable debug mode, and configure allowed hosts for the deployment. This project is a learning/demo app, not a production-ready deployment: it uses SQLite, has no sign-in/authentication or authorization layer, and does not include production hardening such as Django security middleware, HTTPS configuration, or throttling. Do not expose it publicly without adding and reviewing those controls.

Static assets are served by Django during local development. For deployment, configure a production web server and run `python manage.py collectstatic` to gather assets in `staticfiles/`.
