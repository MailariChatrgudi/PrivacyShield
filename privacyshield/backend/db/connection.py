"""One place that knows how to talk to MySQL."""
import pymysql
from pymysql.cursors import DictCursor

from config import Config

print("config: ", Config)
print("config.DB_HOST: ", Config.DB_HOST)

def get_connection(use_database: bool = True) -> pymysql.connections.Connection:
    """Open a connection. use_database=False is needed before the DB exists."""
    return pymysql.connect(
        host=Config.DB_HOST,
        port=Config.DB_PORT,
        user=Config.DB_USER,
        password=Config.DB_PASSWORD,
        database=Config.DB_NAME if use_database else None,
        charset="utf8mb4",
        cursorclass=DictCursor,
    )

