FROM python:3.12-slim

RUN useradd -u 10001 -m -s /usr/sbin/nologin fundtrack

WORKDIR /app
COPY backend/ backend/

ENV FUNDTRACK_API_HOST=0.0.0.0
ENV FUNDTRACK_DATA_DIR=/data/parsed_payloads
ENV FUNDTRACK_SORTER_DIR=/data/sorter

USER 10001
CMD ["python", "backend/api_server.py"]
