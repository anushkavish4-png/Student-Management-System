const password = document.getElementById("password");
const confirmPassword = document.getElementById("confirmPassword");
const strength = document.getElementById("strength");
const matchMessage = document.getElementById("matchMessage");
const submitBtn = document.getElementById("submitBtn");
const form = document.getElementById("studentForm");
const logoutBtn = document.getElementById("logoutBtn");
const search = document.getElementById("searchStudent");


const params = new URLSearchParams(window.location.search);
const googleToken = params.get("token");

if (googleToken) {
    localStorage.setItem("token", googleToken);
}


const token = localStorage.getItem("token");
if (!token) {
    window.location.href = "/login";
}

let editIndex = -1;

document.getElementById("logoutBtn").addEventListener("click", async () => {
    localStorage.removeItem("token");
    window.location.href = "/logout";
});

function checkValidation() {

    if (password.value.length < 6) {
        strength.innerHTML = "Password Strength: Weak";
        strength.style.color = "red";

    } else if (password.value.length < 10) {
        strength.innerHTML = "Password Strength: Medium";
        strength.style.color = "orange";

    } else {
        strength.innerHTML = "Password Strength: Strong";
        strength.style.color = "green";
    }

    if (confirmPassword.value === "") {
        matchMessage.innerHTML = "";
        submitBtn.disabled = true;
    } else if (confirmPassword.value === password.value) {
        matchMessage.innerHTML = "✓ Passwords match";
        matchMessage.style.color = "green";
        submitBtn.disabled = false;
    } else {
        matchMessage.innerHTML = "✗ Passwords do not match";
        matchMessage.style.color = "red";
        submitBtn.disabled = true;

    }
}
password.addEventListener("keyup", checkValidation);
confirmPassword.addEventListener("keyup", checkValidation);

// Navbar Active
const navLinks = document.querySelectorAll(".nav-link");
navLinks.forEach(link => {
    link.addEventListener("click", function () {
        navLinks.forEach(item =>
            item.classList.remove("active")
        );
        this.classList.add("active");
    });
});

// Load Students
async function loadStudents() {
    const response = await fetch("/api/students", {
        headers: {
            Authorization: token
        }
    });
    if (!response.ok) {
        localStorage.removeItem("token");
        window.location.href = "/login";
        return;
    }
    const students = await response.json();
    const table = document.getElementById("studentTable");
    table.innerHTML = "";
    if (students.length === 0) {
        table.innerHTML = `
        <tr>
            <td colspan="4" class="text-center">
                No Students Found
            </td>
        </tr>`;
        return;
    }
    students.forEach((student) => {
        table.innerHTML += `
        <tr>
            <td>${student.name}</td>
            <td>${student.email}</td>
            <td>${student.phone}</td>
            <td>
            <button 
            class="btn btn-outline-primary btn-sm me-2"
            onclick="editStudent('${student._id}')">
            <i class="bi bi-pencil-square"></i>Edit
            </button>
            <button 
            class="btn btn-outline-danger btn-sm"
            onclick="deleteStudent('${student._id}')">
            <i class="bi bi-trash3"></i>
            Delete
            </button>
            </td>
        </tr>`;

    });
    document.getElementById("totalStudents").innerHTML =
        students.length;
}

// submit 
form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const student = {
        name: document.querySelector('input[name="name"]').value,
        email: document.querySelector('input[name="email"]').value,
        phone: document.querySelector('input[name="phone"]').value
    };
    if (password.value.trim() !== "") {
        student.password = password.value;
    }
    const url = editIndex === -1 ? "/api/students" : `/api/students/${editIndex}`;
    const method = editIndex === -1 ? "POST" : "PUT";
    const response = await fetch(url, {
        method,
        headers: {
            "Content-Type": "application/json", Authorization: token
        },
        body: JSON.stringify(student)
    });
    const data = await response.json();
    if (!data.success) {
        alert(data.message);
    } else {

        alert(data.message);
        
    }
    form.reset();
    editIndex = -1;
    submitBtn.innerHTML = "Submit";
    submitBtn.disabled = true;
    strength.innerHTML = "";
    matchMessage.innerHTML = "";
    loadStudents();
});

// Edit Student
async function editStudent(id) {
    const response = await fetch("/api/students", {
        headers: {
            Authorization: token
        }
    });
    const students = await response.json();
    const student = students.find(
        item => item._id === id
    );
    document.querySelector('input[name="name"]').value =
        student.name;
    document.querySelector('input[name="email"]').value =
        student.email;
    document.querySelector('input[name="phone"]').value =
        student.phone;
    password.value = "";
    confirmPassword.value = "";
    editIndex = id;
    submitBtn.innerHTML = "Update Student";
    submitBtn.disabled = false;
    checkValidation();
}

// Delete Student
async function deleteStudent(id) {
    if (!confirm("Are you sure you want to delete this student?")) {
        return;
    }
    await fetch(`/api/students/${id}`, {
        method: "DELETE",
        headers: { Authorization: token }
    });
    loadStudents();
}
// search
search.addEventListener("keyup", function () {
    const value = this.value.toLowerCase();
    document.querySelectorAll("#studentTable tr").forEach(row => {
        row.style.display =
            row.innerText.toLowerCase().includes(value)
                ? ""
                : "none";
    });
});

loadStudents(); 