from flask import Flask, jsonify, request, send_from_directory
import sqlite3
import os

app = Flask(__name__)

DATABASE = os.environ.get("DB_PATH", "team.db")


def get_db():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn


def initialize_database():
    conn = get_db()

    conn.execute("""
        CREATE TABLE IF NOT EXISTS team_members (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            role TEXT NOT NULL,
            available INTEGER NOT NULL DEFAULT 0
        )
    """)

    count = conn.execute(
        "SELECT COUNT(*) FROM team_members"
    ).fetchone()[0]

    if count == 0:
        members = [
            ("Ameena Nuha", "Frontend Developer", 1),
            ("Sarah", "UI/UX Designer", 1),
            ("Aisha", "Backend Developer", 0),
            ("Rahul", "Project Manager", 1),
            ("David", "Data Analyst", 0)
        ]

        conn.executemany(
            """INSERT INTO team_members (name, role, available)
               VALUES (?, ?, ?)""",
            members
        )

    conn.commit()
    conn.close()


@app.route("/")
def home():
    return send_file( ".", "index.html")


@app.route("/api/members", methods=["GET"])
def get_members():
    conn = get_db()
    members = conn.execute(
        "SELECT * FROM team_members ORDER BY id"
    ).fetchall()
    conn.close()

    return jsonify([dict(member) for member in members])


@app.route("/api/members", methods=["POST"])
def add_member():
    data = request.get_json(silent=True) or {}

    name = str(data.get("name", "")).strip()
    role = str(data.get("role", "")).strip()

    if not name or not role:
        return jsonify({"error": "Name and role are required"}), 400

    conn = get_db()
    cursor = conn.execute(
        """INSERT INTO team_members (name, role, available)
           VALUES (?, ?, 0)""",
        (name, role)
    )

    member_id = cursor.lastrowid
    conn.commit()

    member = conn.execute(
        "SELECT * FROM team_members WHERE id = ?",
        (member_id,)
    ).fetchone()

    conn.close()

    return jsonify(dict(member)), 201


@app.route("/api/members/<int:member_id>", methods=["PUT"])
def update_member(member_id):
    data = request.get_json(silent=True) or {}

    conn = get_db()

    existing = conn.execute(
        "SELECT * FROM team_members WHERE id = ?",
        (member_id,)
    ).fetchone()

    if existing is None:
        conn.close()
        return jsonify({"error": "Team member not found"}), 404

    name = str(data.get("name", existing["name"])).strip()
    role = str(data.get("role", existing["role"])).strip()

    if not name or not role:
        conn.close()
        return jsonify({"error": "Name and role cannot be empty"}), 400

    available = existing["available"]

    if "available" in data:
        if not isinstance(data["available"], bool):
            conn.close()
            return jsonify({"error": "Availability must be true or false"}), 400
        available = int(data["available"])

    conn.execute(
        """UPDATE team_members
           SET name = ?, role = ?, available = ?
           WHERE id = ?""",
        (name, role, available, member_id)
    )

    conn.commit()

    updated = conn.execute(
        "SELECT * FROM team_members WHERE id = ?",
        (member_id,)
    ).fetchone()

    conn.close()

    return jsonify(dict(updated))


@app.route("/api/members/<int:member_id>", methods=["DELETE"])
def delete_member(member_id):
    conn = get_db()

    result = conn.execute(
        "DELETE FROM team_members WHERE id = ?",
        (member_id,)
    )

    conn.commit()
    conn.close()

    if result.rowcount == 0:
        return jsonify({"error": "Team member not found"}), 404

    return jsonify({"success": True})


initialize_database()


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port)
