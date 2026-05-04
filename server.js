const express = require("express");
const cors = require("cors");
const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

const db = new sqlite3.Database(path.join(__dirname, "office_data.db"), (err) => {
  if (err) {
    console.error("Database connection failed:", err.message);
  } else {
    console.log("Connected to SQLite database.");
  }
});

db.run(
  `
  CREATE TABLE IF NOT EXISTS employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    department TEXT NOT NULL,
    salary REAL NOT NULL,
    joining_date TEXT NOT NULL
  )
`,
  (err) => {
    if (err) {
      console.error("Failed to create employees table:", err.message);
    } else {
      console.log("Employees table is ready.");
    }
  }
);

db.run(
  `
  CREATE TABLE IF NOT EXISTS past_employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    original_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    department TEXT NOT NULL,
    salary REAL NOT NULL,
    joining_date TEXT NOT NULL,
    deleted_at TEXT NOT NULL
  )
`,
  (err) => {
    if (err) {
      console.error("Failed to create past_employees table:", err.message);
    } else {
      console.log("Past employees table is ready.");
    }
  }
);

app.post("/add", (req, res) => {
  const { name, email, department, salary, joining_date } = req.body;

  if (!name || !email || !department || !salary || !joining_date) {
    return res.status(400).json({ error: "All fields are required." });
  }

  const query =
    "INSERT INTO employees (name, email, department, salary, joining_date) VALUES (?, ?, ?, ?, ?)";
  const values = [name.trim(), email.trim(), department.trim(), Number(salary), joining_date];

  db.run(query, values, function onInsert(err) {
    if (err) {
      return res.status(500).json({ error: "Failed to add employee.", details: err.message });
    }

    return res.status(201).json({
      message: "Employee added successfully.",
      id: this.lastID
    });
  });
});

app.get("/records", (req, res) => {
  const query = "SELECT * FROM employees ORDER BY id DESC";

  db.all(query, [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: "Failed to fetch records.", details: err.message });
    }

    return res.json(rows);
  });
});

app.get("/past-records", (req, res) => {
  const query = "SELECT * FROM past_employees ORDER BY id DESC";

  db.all(query, [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: "Failed to fetch past records.", details: err.message });
    }

    return res.json(rows);
  });
});

app.put("/update/:id", (req, res) => {
  const { id } = req.params;
  const { name, email, department, salary, joining_date } = req.body;

  if (!name || !email || !department || !salary || !joining_date) {
    return res.status(400).json({ error: "All fields are required." });
  }

  const query =
    "UPDATE employees SET name = ?, email = ?, department = ?, salary = ?, joining_date = ? WHERE id = ?";
  const values = [name.trim(), email.trim(), department.trim(), Number(salary), joining_date, id];

  db.run(query, values, function onUpdate(err) {
    if (err) {
      return res.status(500).json({ error: "Failed to update employee.", details: err.message });
    }

    if (this.changes === 0) {
      return res.status(404).json({ error: "Employee not found." });
    }

    return res.json({ message: "Employee updated successfully." });
  });
});

app.delete("/delete/:id", (req, res) => {
  const { id } = req.params;
  const selectQuery = "SELECT * FROM employees WHERE id = ?";
  const insertPastQuery = `
    INSERT INTO past_employees (original_id, name, email, department, salary, joining_date, deleted_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;
  const deleteQuery = "DELETE FROM employees WHERE id = ?";

  db.get(selectQuery, [id], (selectErr, employee) => {
    if (selectErr) {
      return res.status(500).json({ error: "Failed to fetch employee.", details: selectErr.message });
    }

    if (!employee) {
      return res.status(404).json({ error: "Employee not found." });
    }

    db.serialize(() => {
      db.run("BEGIN TRANSACTION");

      db.run(
        insertPastQuery,
        [
          employee.id,
          employee.name,
          employee.email,
          employee.department,
          employee.salary,
          employee.joining_date,
          new Date().toISOString()
        ],
        (insertErr) => {
          if (insertErr) {
            db.run("ROLLBACK");
            return res.status(500).json({ error: "Failed to archive employee.", details: insertErr.message });
          }

          db.run(deleteQuery, [id], function onDelete(deleteErr) {
            if (deleteErr) {
              db.run("ROLLBACK");
              return res.status(500).json({ error: "Failed to delete employee.", details: deleteErr.message });
            }

            if (this.changes === 0) {
              db.run("ROLLBACK");
              return res.status(404).json({ error: "Employee not found." });
            }

            db.run("COMMIT");
            return res.json({ message: "Employee moved to past employees successfully." });
          });
        }
      );
    });
  });
});

app.use((req, res) => {
  res.status(404).json({ error: "Route not found." });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
