import os
import sqlite3
from pathlib import Path
from flask import Flask, jsonify, request, send_from_directory

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = os.environ.get("DB_PATH", str(BASE_DIR / "team.db"))

app = Flask(__name__, static_folder="static", static_url_path="/static")


def get_db():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database():
    os.makedirs(os.path.dirname(DB_PATH) or ".", exist_ok=True)

    with get_db() as db:
        db.execute("""
            CREATE TABLE IF NOT EXISTS team_members (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                role TEXT NOT NULL,
                available INTEGER NOT NULL DEFAULT 0
            )
        """)

        count = db.execute(
            "SELECT COUNT(*) FROM team_members"
        ).fetchone()[0]

        if count == 0:
            demo_members = [
                ("Ameena Nuha", "Project Manager", 1),
                ("Sarah", "UI/UX Designer", 1),
                ("Aisha", "Frontend Developer", 0),
                ("Rahul", "Backend Developer", 1),
                ("David", "Tester", 0)
            ]

            db.executemany("""
                INSERT INTO team_members (name, role, available)
                VALUES (?, ?, ?)
            """, demo_members)


def get_members():
    with get_db() as db:
        rows = db.execute("""
            SELECT id, name, role, available
            FROM team_members
            ORDER BY id DESC
        """).fetchall()

    return [dict(row) for row in rows]


@app.route("/")
def home():
    return send_from_directory(str(BASE_DIR), "index.html")


@app.route("/api/members", methods=["GET"])
def list_members():
    return jsonify(get_members())


@app.route("/api/members", methods=["POST"])
def add_member():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    role = str(data.get("role", "")).strip()

    if not name or not role:
        return jsonify({"error": "Name and role are required"}), 400

    with get_db() as db:
        cursor = db.execute("""
            INSERT INTO team_members (name, role, available)
            VALUES (?, ?, 0)
        """, (name, role))
        member_id = cursor.lastrowid

    return jsonify({
        "id": member_id,
        "name": name,
        "role": role,
        "available": 0
    }), 201


@app.route("/api/members/<int:member_id>", methods=["PUT"])
def update_member(member_id):
    data = request.get_json(silent=True) or {}

    with get_db() as db:
        existing = db.execute(
            "SELECT * FROM team_members WHERE id = ?",
            (member_id,)
        ).fetchone()

        if existing is None:
            return jsonify({"error": "Member not found"}), 404

        name = str(data.get("name", existing["name"])).strip()
        role = str(data.get("role", existing["role"])).strip()
        available = existing["available"]

        if "available" in data:
            if not isinstance(data["available"], bool):
                return jsonify({"error": "Availability must be true or false"}), 400
            available = int(data["available"])

        if not name or not role:
            return jsonify({"error": "Name and role are required"}), 400

        db.execute("""
            UPDATE team_members
            SET name = ?, role = ?, available = ?
            WHERE id = ?
        """, (name, role, available, member_id))

    return jsonify({
        "id": member_id,
        "name": name,
        "role": role,
        "available": available
    })


@app.route("/api/members/<int:member_id>", methods=["DELETE"])
def delete_member(member_id):
    with get_db() as db:
        cursor = db.execute(
            "DELETE FROM team_members WHERE id = ?",
            (member_id,)
        )

        if cursor.rowcount == 0:
            return jsonify({"error": "Member not found"}), 404

    return jsonify({"message": "Member deleted"})


initialize_database()


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)))
