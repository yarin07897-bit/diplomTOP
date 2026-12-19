#!/bin/sh
# Миграции создаются по моделям при первом запуске, потом применяются
python manage.py makemigrations accounts clients warehouse orders --noinput
python manage.py migrate --noinput
# Админ создаётся из DJANGO_SUPERUSER_* (если уже есть — ошибку игнорируем)
python manage.py createsuperuser --noinput || true
python manage.py runserver 0.0.0.0:8000
