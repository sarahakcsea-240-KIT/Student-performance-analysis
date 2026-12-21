// ---------- SETTINGS ----------
// If the page is opened from the Node server, use the same address.
// Otherwise (Live Server / GitHub Pages) try localhost:3000.
const API_URL = "http://localhost:3000/api/students";

let students = [];
let useBackend = true; // becomes false if backend is not reachable

// ---------- DATA FUNCTIONS (backend OR localStorage) ----------
async function loadStudents() {
  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error("Backend error");
    students = await res.json();
    useBackend = true;
  } catch (err) {
    // backend not running -> use browser storage instead
    useBackend = false;
    students = JSON.parse(localStorage.getItem("students") || "[]");
  }
  updateStatus();
  render();
}

async function saveStudent(student) {
  if (useBackend) {
    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(student)
      });
      if (!res.ok) throw new Error("Failed");
      return;
    } catch (err) {
      useBackend = false;
      updateStatus();
    }
  }
  // fallback: localStorage
  student.id = Date.now();
  students.push(student);
  localStorage.setItem("students", JSON.stringify(students));
}

async function removeStudent(id) {
  if (useBackend) {
    try {
      await fetch(API_URL + "/" + id, { method: "DELETE" });
      return;
    } catch (err) {
      useBackend = false;
      updateStatus();
    }
  }
  students = students.filter(s => s.id !== id);
  localStorage.setItem("students", JSON.stringify(students));
}

function updateStatus() {
  const el = document.getElementById("status");
  if (useBackend) {
    el.textContent = "✅ Backend connected";
  } else {
    el.textContent = "💾 Offline mode (data saved in your browser)";
  }
}

// ---------- CALCULATIONS ----------
function calculate(s) {
  const total = s.marks.reduce((a, b) => a + b, 0);
  const average = total / s.marks.length;
  const passed = s.marks.every(m => m >= 35); // pass mark = 35 in every subject

  let grade;
  if (average >= 90) grade = "A+";
  else if (average >= 80) grade = "A";
  else if (average >= 70) grade = "B";
  else if (average >= 60) grade = "C";
  else if (average >= 50) grade = "D";
  else grade = "F";

  return { total, average, grade, passed };
}

// ---------- SHOW ON PAGE ----------
function render() {
  const keyword = document.getElementById("search").value.toLowerCase();
  const filtered = students.filter(s =>
    s.name.toLowerCase().includes(keyword) ||
    s.rollNo.toLowerCase().includes(keyword)
  );

  renderTable(filtered);
  renderSummary();
  renderChart(filtered);
}

function renderTable(list) {
  const body = document.getElementById("tableBody");
  body.innerHTML = "";

  document.getElementById("emptyMsg").style.display = list.length ? "none" : "block";

  list.forEach(s => {
    const r = calculate(s);
    const tr = document.createElement("tr");

    const cells = [
      s.rollNo, s.name, ...s.marks,
      r.total, r.average.toFixed(1), r.grade
    ];
    cells.forEach(value => {
      const td = document.createElement("td");
      td.textContent = value; // textContent keeps it safe
      tr.appendChild(td);
    });

    const resultTd = document.createElement("td");
    resultTd.textContent = r.passed ? "Pass" : "Fail";
    resultTd.className = r.passed ? "pass" : "fail";
    tr.appendChild(resultTd);

    const actionTd = document.createElement("td");
    const btn = document.createElement("button");
    btn.textContent = "Delete";
    btn.className = "delete-btn";
    btn.onclick = async () => {
      await removeStudent(s.id);
      await loadStudents();
    };
    actionTd.appendChild(btn);
    tr.appendChild(actionTd);

    body.appendChild(tr);
  });
}

function renderSummary() {
  const total = students.length;
  document.getElementById("totalStudents").textContent = total;

  if (total === 0) {
    document.getElementById("classAverage").textContent = "0";
    document.getElementById("topper").textContent = "-";
    document.getElementById("passPercent").textContent = "0%";
    return;
  }

  let sumAvg = 0, passCount = 0, top = students[0], topAvg = -1;

  students.forEach(s => {
    const r = calculate(s);
    sumAvg += r.average;
    if (r.passed) passCount++;
    if (r.average > topAvg) {
      topAvg = r.average;
      top = s;
    }
  });

  document.getElementById("classAverage").textContent = (sumAvg / total).toFixed(1);
  document.getElementById("topper").textContent = top.name;
  document.getElementById("passPercent").textContent = Math.round((passCount / total) * 100) + "%";
}

function renderChart(list) {
  const chart = document.getElementById("chart");
  chart.innerHTML = "";

  list.forEach(s => {
    const avg = calculate(s).average;

    const group = document.createElement("div");
    group.className = "bar-group";

    const bar = document.createElement("div");
    bar.className = "bar";
    bar.style.height = avg * 1.7 + "px"; // 100 marks = 170px
    bar.textContent = Math.round(avg);

    const label = document.createElement("div");
    label.className = "bar-label";
    label.textContent = s.name.split(" ")[0];

    group.appendChild(bar);
    group.appendChild(label);
    chart.appendChild(group);
  });
}

// ---------- EVENTS ----------
document.getElementById("studentForm").addEventListener("submit", async function (e) {
  e.preventDefault();

  const student = {
    name: document.getElementById("name").value.trim(),
    rollNo: document.getElementById("rollNo").value.trim(),
    marks: [
      Number(document.getElementById("m1").value),
      Number(document.getElementById("m2").value),
      Number(document.getElementById("m3").value),
      Number(document.getElementById("m4").value),
      Number(document.getElementById("m5").value)
    ]
  };

  await saveStudent(student);
  this.reset();
  await loadStudents();
});

document.getElementById("search").addEventListener("input", render);

// ---------- START ----------
loadStudents();
