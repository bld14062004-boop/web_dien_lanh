import os

PG_URL = os.environ.get("DATABASE_URL", "postgres://dienlanh:dienlanh@127.0.0.1:5432/dienlanh")
HBASE_HOST = os.environ.get("HBASE_HOST", "localhost")
HBASE_PORT = int(os.environ.get("HBASE_PORT", "9090"))
API = os.environ.get("API_URL", "http://localhost:3000/api")

def hbase():
    import happybase
    return happybase.Connection(HBASE_HOST, HBASE_PORT)
