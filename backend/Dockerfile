FROM python:3.12-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
RUN useradd --system --create-home appuser && chown appuser /app
USER appuser
# Local demonstration image; use a production WSGI server for internet deployments.
EXPOSE 8000
CMD ["python", "manage.py", "runserver", "0.0.0.0:8000"]
