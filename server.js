// Simple beginner-level backend using Node.js + Express
// Data is stored in a plain file called students.json

const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(__dirname, "students.json");

app.use(cors());           // allows the frontend to talk to this server
app.use(express.json());   // lets us read JSON sent from the frontend
app.use(express.static(__dirname)); // also serves index.html, style.css, script.js

// ---------- helper functions ----------
function readStudents() {
  if (!fs.existsSync(DATA_FILE)) return [];
  const text = fs.readFileSync(DATA_FILE, "utf-8");
  return text ? JSON.parse(text) : [];
}

function writeStudents(students) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(students, null, 2));
}

// ---------- routes ----------

// GET all students
app.get("/api/students", (req, res) => {
  res.json(readStudents());
});

// POST add a new student
app.post("/api/students", (req, res) => {
  const { name, rollNo, marks } = req.body;

  if (!name || !rollNo || !Array.isArray(marks) || marks.length !== 5) {
    return res.status(400).json({ message: "Invalid student data" });
  }

  const students = readStudents();
  const newStudent = { id: Date.now(), name, rollNo, marks };
  students.push(newStudent);
  writeStudents(students);

  res.status(201).json(newStudent);
});

// DELETE a student by id
app.delete("/api/students/:id", (req, res) => {
  const id = Number(req.params.id);
  const students = readStudents().filter(s => s.id !== id);
  writeStudents(students);
  res.json({ message: "Deleted" });
});

// ---------- start server ----------
app.listen(PORT, () => {
  console.log("Server running at http://localhost:" + PORT);
});
