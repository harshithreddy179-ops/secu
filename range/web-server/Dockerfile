FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app.py meta.py ./
RUN echo "secret-internal-token-42" > /app/flag.txt
# default command is set per service in docker-compose.yml
CMD ["python", "app.py"]
