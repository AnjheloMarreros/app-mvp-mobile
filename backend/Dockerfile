FROM python:3.11-slim

# Evitar buffering de salida y archivos .pyc
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PORT=8080

WORKDIR /app

# Instalar herramientas esenciales del sistema para ChromaDB y SQLite
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Instalar dependencias de Python
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copiar el código fuente y las bases de datos locales iniciales
COPY . .

# Exponer el puerto de Cloud Run
EXPOSE 8080

# Comando de ejecución con shell form para resolver la variable $PORT de Google Cloud
CMD exec uvicorn main:app --host 0.0.0.0 --port ${PORT:-8080}
