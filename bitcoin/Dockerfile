FROM python:3.12-slim

WORKDIR /app
COPY . .
RUN pip install --no-cache-dir -e .

# default: run the showcase (HD wallet + mini-chain)
CMD ["python", "demo.py"]
