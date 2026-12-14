FROM python:3.12.10-slim
WORKDIR /study
COPY . .
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUTF8=1
CMD ["python", "reproduce.py", "--verify", "--out", "/tmp/ebre-results"]
