"""Django settings for the Mechmark website backend.

Development works with no configuration (SQLite + files on local disk).

Production (Vercel) reads these environment variables:
  DJANGO_SECRET_KEY            required
  DATABASE_URL / POSTGRES_URL  Postgres (Neon); added by the Neon integration
  BLOB_READ_WRITE_TOKEN        Vercel Blob for uploaded files; added when the Blob store is connected
  CORS_ALLOWED_ORIGINS         the React site's address(es), e.g. https://mechmark-project.vercel.app
  DJANGO_ALLOWED_HOSTS / CSRF_TRUSTED_ORIGINS   only for extra domains (Vercel's own are added automatically)
  EMAIL_HOST / EMAIL_HOST_USER / EMAIL_HOST_PASSWORD / ENQUIRY_NOTIFY_EMAILS   enquiry emails (optional)
"""

import os
import warnings
from pathlib import Path

import dj_database_url
from django.core.exceptions import ImproperlyConfigured

BASE_DIR = Path(__file__).resolve().parent.parent
ON_VERCEL = os.environ.get("VERCEL") == "1"


def env_list(name, default=""):
    return [item.strip() for item in os.environ.get(name, default).split(",") if item.strip()]


DEBUG = os.environ.get("DJANGO_DEBUG", "0" if ON_VERCEL else "1") == "1"

SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY", "")
if not SECRET_KEY:
    if not DEBUG:
        raise ImproperlyConfigured("Set DJANGO_SECRET_KEY in production.")
    SECRET_KEY = "dev-only-mechmark-redesign-secret-key"

ALLOWED_HOSTS = env_list("DJANGO_ALLOWED_HOSTS", "127.0.0.1,localhost")

# Vercel tells each deployment its own addresses; trust exactly those (not all of *.vercel.app).
VERCEL_HOSTS = [
    os.environ[key]
    for key in ("VERCEL_URL", "VERCEL_BRANCH_URL", "VERCEL_PROJECT_PRODUCTION_URL")
    if os.environ.get(key)
]
ALLOWED_HOSTS += VERCEL_HOSTS

INSTALLED_APPS = [
    "catalog",  # first, so its admin templates override Django's defaults
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "corsheaders",
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "mechmark_api.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "mechmark_api.wsgi.application"

DATABASE_URL = os.environ.get("DATABASE_URL") or os.environ.get("POSTGRES_URL")
if DATABASE_URL:
    # Serverless: open a fresh connection per request (Neon's pooled URL handles the pooling).
    DATABASES = {
        "default": dj_database_url.parse(
            DATABASE_URL, conn_max_age=0, ssl_require=DATABASE_URL.startswith("postgres")
        )
    }
elif ON_VERCEL:
    raise ImproperlyConfigured("Connect a Postgres database (Neon) to this Vercel project.")
else:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": BASE_DIR / "db.sqlite3",
        }
    }

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "en-us"
TIME_ZONE = "Asia/Kolkata"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"

# Admin CSS/JS: WhiteNoise serves them straight from the installed apps, so Vercel needs no
# collectstatic build step.
WHITENOISE_USE_FINDERS = True
warnings.filterwarnings("ignore", message="No directory at")  # WhiteNoise: no collectstatic folder, by design

# Uploaded files: Vercel Blob in production, local disk in development.
if os.environ.get("BLOB_READ_WRITE_TOKEN"):
    DEFAULT_STORAGE = {"BACKEND": "catalog.storage.VercelBlobStorage"}
elif ON_VERCEL:
    raise ImproperlyConfigured("Connect a Vercel Blob store to this Vercel project.")
else:
    DEFAULT_STORAGE = {"BACKEND": "django.core.files.storage.FileSystemStorage"}
STORAGES = {
    "default": DEFAULT_STORAGE,
    "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
}

# Vercel functions accept request bodies up to 4.5 MB, so admin uploads there are capped at 4 MB.
UPLOAD_LIMIT_MB = 4 if ON_VERCEL else None

# Large uploads stream to a temp file; per-type size limits are enforced by the model validators.
FILE_UPLOAD_MAX_MEMORY_SIZE = 5 * 1024 * 1024

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# CORS: the React site calls /api/ from another origin in production.
CORS_ALLOWED_ORIGINS = env_list("CORS_ALLOWED_ORIGINS", "http://127.0.0.1:5173,http://localhost:5173")
CORS_URLS_REGEX = r"^/api/.*$"
CSRF_TRUSTED_ORIGINS = env_list("CSRF_TRUSTED_ORIGINS") + [f"https://{host}" for host in VERCEL_HOSTS]

# Enquiry notification emails. Without EMAIL_HOST, emails print to the console in development.
ENQUIRY_NOTIFY_EMAILS = env_list("ENQUIRY_NOTIFY_EMAILS")
if os.environ.get("EMAIL_HOST"):
    EMAIL_BACKEND = "django.core.mail.backends.smtp.EmailBackend"
    EMAIL_HOST = os.environ["EMAIL_HOST"]
    EMAIL_PORT = int(os.environ.get("EMAIL_PORT", "587"))
    EMAIL_HOST_USER = os.environ.get("EMAIL_HOST_USER", "")
    EMAIL_HOST_PASSWORD = os.environ.get("EMAIL_HOST_PASSWORD", "")
    EMAIL_USE_TLS = os.environ.get("EMAIL_USE_TLS", "1") == "1"
    DEFAULT_FROM_EMAIL = os.environ.get("DEFAULT_FROM_EMAIL", EMAIL_HOST_USER)
else:
    EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"
    DEFAULT_FROM_EMAIL = "website@mechmark.in"

if not DEBUG:
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    SECURE_CONTENT_TYPE_NOSNIFF = True
