"""Flask entry point. The React app calls these JSON routes."""
import pymysql
from flask import Flask, jsonify

from db.connection import get_connection


def create_app() -> Flask:
    app = Flask(__name__)

    @app.get("/api/health")
    def health():
        """Quick check that the server is up."""
        return jsonify(status="ok")

    @app.get("/api/breaches")
    def breaches():
        """List all synthetic breaches, newest first."""
        conn = get_connection()
        with conn, conn.cursor() as cur:
            cur.execute("SELECT id, name, breach_date, description, "
                        "data_classes, severity, contact_email "
                        "FROM breaches ORDER BY breach_date DESC")
            rows = cur.fetchall()
        for row in rows:
            row["breach_date"] = row["breach_date"].isoformat()
        return jsonify(rows)

    @app.errorhandler(pymysql.MySQLError)
    def database_error(_error):
        """Hide internal details from the browser."""
        return jsonify(error="Database unavailable"), 503

    return app


if __name__ == "__main__":
    create_app().run(port=5000)
