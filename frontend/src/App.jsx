import { useEffect, useMemo, useState } from "react";
import Papa from "papaparse";
import Login from "./Login";

const API_URL = "https://studentmanagementsystem-v5m8.onrender.com/api/Students";
const IMAGE_URL = "https://studentmanagementsystem-v5m8.onrender.com";
function getAuthHeaders(extraHeaders = {}) {
  const token =
    localStorage.getItem("sms_admin_token") ||
    sessionStorage.getItem("sms_admin_token");

  return {
    ...extraHeaders,
    Authorization: `Bearer ${token}`
  };
}

const PAGE_SIZE = 5;

const emptyStudent = {
  name: "",
  email: "",
  phone: "",
  course: "",
  address: "",
  status: "Active"
};

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    const token =
      localStorage.getItem("sms_admin_token") ||
      sessionStorage.getItem("sms_admin_token");

    return Boolean(token);
  });

  // NOTIFICATION STATES
  const [notifications, setNotifications] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("sms_notifications") || "[]");
    } catch {
      return [];
    }
  });

  // ADMIN ACTIVITY LOG STATE
  const [activityLogs, setActivityLogs] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("sms_activity_logs") || "[]");
    } catch {
      return [];
    }
  });

  const [showNotifications, setShowNotifications] = useState(false);

  const [readNotifications, setReadNotifications] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("sms_read_notifications") || "[]");
    } catch {
      return [];
    }
  });

  const [students, setStudents] = useState([]);
  const [form, setForm] = useState(emptyStudent);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  // CHANGE PASSWORD STATES
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");

  // SAVE NOTIFICATIONS
  useEffect(() => {
    localStorage.setItem(
      "sms_notifications",
      JSON.stringify(notifications)
    );
  }, [notifications]);

  // SAVE READ NOTIFICATIONS
  useEffect(() => {
    localStorage.setItem(
      "sms_read_notifications",
      JSON.stringify(readNotifications)
    );
  }, [readNotifications]);

  // SAVE ADMIN ACTIVITY LOGS
  useEffect(() => {
    localStorage.setItem(
      "sms_activity_logs",
      JSON.stringify(activityLogs)
    );
  }, [activityLogs]);

  // NOTIFICATION FUNCTION
  function addNotification(text, type = "success", studentId = null) {
    const newNotification = {
      id: Date.now(),
      text,
      type,
      studentId,
      time: new Date().toLocaleTimeString()
    };

    setNotifications(prev => [newNotification, ...prev]);
  }

  // ADD ADMIN ACTIVITY
  function addActivityLog(action) {
    const newLog = {
      id: Date.now(),
      action: action,
      time: new Date().toLocaleString()
    };

    setActivityLogs(prev => [newLog, ...prev]);
  }

  // MARK NOTIFICATION AS READ
  function markAsRead(id) {
    setReadNotifications(prev =>
      prev.includes(id) ? prev : [...prev, id]
    );
  }

  // CLEAR ALL NOTIFICATIONS
  function clearNotifications() {
    setNotifications([]);
    setReadNotifications([]);
  }

  // CLEAR ADMIN ACTIVITY LOG
  function clearActivityLogs() {
    if (!window.confirm("Are you sure you want to clear all activity history?")) {
      return;
    }

    setActivityLogs([]);
  }

  // UNREAD NOTIFICATION COUNT
  const unreadCount = notifications.filter(
    item => !readNotifications.includes(item.id)
  ).length;

  // LOAD STUDENTS
  async function loadStudents() {
    setLoading(true);

    try {
      const response = await fetch(API_URL, {
        headers: getAuthHeaders()
      });

      if (!response.ok) {
        throw new Error("Could not load students. Check that the API is running.");
      }

      const data = await response.json();
      setStudents(data);

      setSelectedStudent(current => {
        if (!current) return null;
        return data.find(s => s.id === current.id) || null;
      });

    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (isLoggedIn) {
      loadStudents();
    }
  }, [isLoggedIn]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, courseFilter, statusFilter]);

  // UPDATE FORM
  function updateForm(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  // CHANGE PASSWORD FUNCTION
  function handleChangePassword(event) {
    event.preventDefault();
    setPasswordMessage("");

    const savedPassword =
      localStorage.getItem("sms_admin_password") || "admin123";

    if (currentPassword !== savedPassword) {
      setPasswordMessage("Current password is incorrect!");
      return;
    }

    if (newPassword.length < 6) {
      setPasswordMessage("New password must be at least 6 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordMessage("New passwords do not match!");
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordMessage("New password must be different from current password!");
      return;
    }

    localStorage.setItem("sms_admin_password", newPassword);

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");

    setPasswordMessage("Password updated successfully!");
  }
    // ADD / UPDATE STUDENT FUNCTION
  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");

    const isEditing = editingId !== null;

    const payload = { ...form, id: editingId ?? 0 };
    const url = editingId ? `${API_URL}/${editingId}` : API_URL;

    try {
      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: getAuthHeaders({
          "Content-Type": "application/json"
        }),
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        let errorText = "Unable to save student.";

        try {
          const data = await response.json();

          errorText =
            data.message ||
            Object.values(data.errors || {}).flat().join(" ") ||
            errorText;
        } catch {}

        throw new Error(errorText);
      }

      setMessage(
        isEditing
          ? "Student updated successfully."
          : "Student added successfully."
      );

      addNotification(
        isEditing
          ? `Student updated successfully: ${form.name}`
          : `New student added successfully: ${form.name}`,
        "success",
        isEditing
          ? editingId
          : students.find(student => student.email === form.email)?.id
      );

      addActivityLog(
        isEditing
          ? `Updated student: ${form.name}`
          : `Added new student: ${form.name}`
      );

      setForm(emptyStudent);
      setEditingId(null);
      setCurrentPage(1);

      await loadStudents();

    } catch (error) {
      setMessage(error.message);
    }
  }

  // EDIT STUDENT
  function editStudent(student) {
    setForm({
      name: student.name,
      email: student.email,
      phone: student.phone,
      course: student.course,
      address: student.address,
      status: student.status
    });

    setEditingId(student.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // VIEW STUDENT
  function viewStudent(student) {
    setSelectedStudent(student);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // CANCEL EDIT
  function cancelEdit() {
    setForm(emptyStudent);
    setEditingId(null);
  }

  // UPLOAD STUDENT PHOTO
  async function uploadStudentPhoto(event) {
    const file = event.target.files[0];

    if (!file || !selectedStudent) return;

    const allowedTypes = ["image/jpeg", "image/png"];

    if (!allowedTypes.includes(file.type)) {
      setMessage("Only JPG, JPEG and PNG photos are allowed.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage("Photo size must be less than 5 MB.");
      event.target.value = "";
      return;
    }

    const formData = new FormData();
    formData.append("photo", file);

    setUploading(true);
    setMessage("");

    try {
      const response = await fetch(
        `${API_URL}/${selectedStudent.id}/upload-photo`,
        {
          method: "POST",
          headers: getAuthHeaders(),
          body: formData
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Photo upload failed.");
      }

      setSelectedStudent(current => ({
        ...current,
        photoPath: data.photoPath
      }));

      setStudents(current =>
        current.map(student =>
          student.id === selectedStudent.id
            ? { ...student, photoPath: data.photoPath }
            : student
        )
      );

      setMessage("Student photo uploaded successfully.");

    } catch (error) {
      setMessage(error.message);
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  // DELETE STUDENT FUNCTION
  async function deleteStudent(id) {
    if (!window.confirm("Are you sure you want to delete this student?")) {
      return;
    }

    const studentToDelete = students.find(
      student => student.id === id
    );

    const studentName = studentToDelete?.name || `ID ${id}`;

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders()
      });

      if (!response.ok) {
        throw new Error("Unable to delete student.");
      }

      setMessage("Student deleted successfully.");

      addActivityLog(`Deleted student: ${studentName}`);

      addNotification("Student deleted successfully!");

      if (editingId === id) {
        cancelEdit();
      }

      if (selectedStudent?.id === id) {
        setSelectedStudent(null);
      }

      await loadStudents();

    } catch (error) {
      setMessage(error.message);
    }
  }

  // COURSE LIST
  const courses = useMemo(
    () => ["All", ...new Set(students.map(s => s.course).filter(Boolean))],
    [students]
  );

  // COURSE STATISTICS
  const courseStats = useMemo(() => {
    const counts = {};

    students.forEach(student => {
      const course = student.course || "Other";
      counts[course] = (counts[course] || 0) + 1;
    });

    return Object.entries(counts)
      .map(([course, count]) => ({ course, count }))
      .sort((a, b) => b.count - a.count);
  }, [students]);

  // RECENT STUDENTS
  const recentStudents = useMemo(() => {
    return [...students]
      .sort((a, b) => {
        const dateA = new Date(a.createdAt || 0).getTime();
        const dateB = new Date(b.createdAt || 0).getTime();

        return dateB - dateA || b.id - a.id;
      })
      .slice(0, 5);
  }, [students]);
    // FILTER STUDENTS
  const filteredStudents = students.filter(student => {
    const term = search.toLowerCase();

    const matchesSearch =
      (student.name || "").toLowerCase().includes(term) ||
      (student.email || "").toLowerCase().includes(term) ||
      (student.course || "").toLowerCase().includes(term);

    const matchesCourse =
      courseFilter === "All" || student.course === courseFilter;

    const matchesStatus =
      statusFilter === "All" ||
      student.status?.toLowerCase() === statusFilter.toLowerCase();

    return matchesSearch && matchesCourse && matchesStatus;
  });

  // PAGINATION
  const totalPages = Math.ceil(filteredStudents.length / PAGE_SIZE);

  const startIndex = (currentPage - 1) * PAGE_SIZE;

  const paginatedStudents = filteredStudents.slice(
    startIndex,
    startIndex + PAGE_SIZE
  );

  const startRecord =
    filteredStudents.length === 0 ? 0 : startIndex + 1;

  const endRecord = Math.min(
    startIndex + PAGE_SIZE,
    filteredStudents.length
  );

  useEffect(() => {
    if (totalPages > 0 && currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  // ACTIVE / INACTIVE COUNT
  const activeCount = students.filter(
    s => s.status === "Active"
  ).length;

  const inactiveCount = students.length - activeCount;

  // CHART COLORS
  const chartColors = [
    "#4f46e5",
    "#06b6d4",
    "#10b981",
    "#f59e0b",
    "#ef4444",
    "#8b5cf6",
    "#ec4899",
    "#64748b"
  ];

  const totalCourseStudents = courseStats.reduce(
    (total, item) => total + item.count,
    0
  );

  let currentPercentage = 0;

  const pieGradient = courseStats.length > 0
    ? `conic-gradient(${courseStats.map((item, index) => {
        const start = currentPercentage;
        const percentage = (item.count / totalCourseStudents) * 100;
        currentPercentage += percentage;

        return `${chartColors[index % chartColors.length]} ${start}% ${currentPercentage}%`;
      }).join(", ")})`
    : "#e5e7eb";

  // EXPORT CSV
  function exportCSV() {
    if (filteredStudents.length === 0) {
      alert("Export karne ke liye koi student record nahi hai.");
      return;
    }

    const headers = [
      "Student ID",
      "Name",
      "Email",
      "Phone",
      "Course",
      "Address",
      "Status"
    ];

    const rows = filteredStudents.map(student => [
      student.id,
      student.name,
      student.email,
      student.phone,
      student.course,
      student.address,
      student.status
    ]);

    const csvContent = [headers, ...rows]
      .map(row =>
        row.map(value =>
          `"${String(value ?? "").replace(/"/g, '""')}"`
        ).join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "StudentRecords.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }
    // IMPORT CSV
  async function importCSV(event) {
    const file = event.target.files[0];

    if (!file) return;

    let added = 0;
    let skipped = 0;
    let failed = 0;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,

      complete: async function (results) {
        try {
          if (results.errors.length > 0) {
            throw new Error("CSV file read karne mein problem hai.");
          }

          if (results.data.length === 0) {
            throw new Error("CSV file empty hai.");
          }

          for (const student of results.data) {
            const payload = {
              name: student.Name?.trim(),
              email: student.Email?.trim(),
              phone: student.Phone?.trim(),
              course: student.Course?.trim(),
              address: student.Address || "",
              status: student.Status || "Active"
            };

            if (
              !payload.name ||
              !payload.email ||
              !payload.phone ||
              !payload.course
            ) {
              failed++;
              continue;
            }

            try {
              const response = await fetch(API_URL, {
                method: "POST",
                headers: getAuthHeaders({
                  "Content-Type": "application/json"
                }),
                body: JSON.stringify(payload)
              });

              if (response.ok) {
                added++;
              } else if (response.status === 409) {
                skipped++;
              } else {
                failed++;
              }

            } catch {
              failed++;
            }
          }

          setCurrentPage(1);
          await loadStudents();

          const resultMessage =
            `Import Complete!\n\n` +
            `Added: ${added}\n` +
            `Skipped (Duplicate): ${skipped}\n` +
            `Failed: ${failed}`;

          setMessage(resultMessage.replace(/\n/g, " "));
          alert(resultMessage);

        } catch (error) {
          setMessage(error.message);
          alert("Import failed: " + error.message);

        } finally {
          event.target.value = "";
        }
      }
    });
  }

  // LOGIN CONDITION
  if (!isLoggedIn) {
    return <Login onLogin={() => setIsLoggedIn(true)} />;
  }

  return (
    <div className="app-layout">

      {/* SIDEBAR */}
      <aside className="sidebar">

        <div className="sidebar-logo">
          <h2>SMS</h2>
          <p>Student Portal</p>
        </div>

        <nav className="sidebar-menu">

          <p className="menu-heading">MAIN MENU</p>

          <a href="#dashboard" className="menu-item">
            🏠 Dashboard
          </a>

          <a href="#students" className="menu-item">
            👨‍🎓 Students
          </a>

          <a href="#analytics" className="menu-item">
            📊 Course Analytics
          </a>

          <a href="#add-student" className="menu-item">
            ➕ Add Student
          </a>

          <p className="menu-heading">OTHER</p>

          <a href="#settings" className="menu-item">
            ⚙️ Settings
          </a>

        </nav>

        <div className="sidebar-footer">
          <p>Admin Panel</p>
          <small>Student Management System</small>
        </div>

        <button
          className="logout-btn"
          type="button"
          onClick={() => {
            localStorage.removeItem("sms_admin_token");
            localStorage.removeItem("sms_admin_username");

            sessionStorage.removeItem("sms_admin_token");
            sessionStorage.removeItem("sms_admin_username");

            setIsLoggedIn(false);
          }}
        >
          🚪 Logout
        </button>

      </aside>

      {/* MAIN CONTENT */}
      <main className="container">

        {/* STUDENT DETAILS */}
        {selectedStudent && (
          <section className="panel">

            <div className="section-heading">
              <div>
                <h2>Student Details</h2>
                <p>Complete student information</p>
              </div>

              <button
                className="secondary"
                type="button"
                onClick={() => setSelectedStudent(null)}
              >
                Close
              </button>
            </div>

            <div style={{ marginBottom: "25px" }}>

              {selectedStudent.photoPath ? (
                <img
                  src={`${IMAGE_URL}${selectedStudent.photoPath}`}
                  alt={selectedStudent.name}
                  style={{
                    width: "130px",
                    height: "130px",
                    objectFit: "cover",
                    borderRadius: "50%",
                    border: "3px solid #ddd",
                    marginBottom: "12px"
                  }}
                />
              ) : (
                <div
                  style={{
                    width: "130px",
                    height: "130px",
                    borderRadius: "50%",
                    background: "#e5e7eb",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: "12px",
                    fontSize: "40px"
                  }}
                >
                  👤
                </div>
              )}

              <div>
                <label>
                  <strong>Upload Profile Photo</strong>
                  <br />

                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                    onChange={uploadStudentPhoto}
                    disabled={uploading}
                    style={{ marginTop: "10px" }}
                  />
                </label>
              </div>

              {uploading && <p>Uploading photo...</p>}
            </div>

            <div className="form-grid">
              <p><strong>Student ID:</strong> {selectedStudent.id}</p>
              <p><strong>Name:</strong> {selectedStudent.name}</p>
              <p><strong>Email:</strong> {selectedStudent.email}</p>
              <p><strong>Phone:</strong> {selectedStudent.phone}</p>
              <p><strong>Course:</strong> {selectedStudent.course}</p>
              <p><strong>Address:</strong> {selectedStudent.address}</p>
              <p><strong>Status:</strong> {selectedStudent.status}</p>
            </div>

          </section>
        )}

        {/* HEADER */}
        <header className="topbar" id="dashboard">

          <div>
            <p className="eyebrow">ADMIN PANEL</p>
            <h1>Student Management System</h1>
            <p className="subtitle">
              Manage student records in one place.
            </p>
          </div>

          <div className="header-actions">

            <button
              type="button"
              className="notification-btn"
              onClick={() => setShowNotifications(!showNotifications)}
              title="Notifications"
            >
              🔔

              {unreadCount > 0 && (
                <span className="notification-count">
                  {unreadCount}
                </span>
              )}
            </button>

            <span className="tag">React + .NET API</span>

          </div>

        </header>
                {/* NOTIFICATION PANEL */}
        {showNotifications && (
          <div className="notification-panel">

            <div className="notification-header">

              <h3>Notifications</h3>

              <div style={{
                display: "flex",
                gap: "10px",
                alignItems: "center"
              }}>

                {notifications.length > 0 && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={clearNotifications}
                  >
                    Clear All
                  </button>
                )}

                <button
                  type="button"
                  className="secondary"
                  onClick={() => setShowNotifications(false)}
                >
                  Close
                </button>

              </div>

            </div>

            {notifications.length === 0 ? (
              <p className="no-notifications">
                No notifications yet.
              </p>
            ) : (
              <div className="notification-list">

                {notifications.map((item) => (
                  <div
                    className={`notification-item ${
                      readNotifications.includes(item.id)
                        ? "read"
                        : "unread"
                    }`}
                    key={item.id}
                    onClick={() => markAsRead(item.id)}
                  >

                    {!readNotifications.includes(item.id) && (
                      <span className="notification-dot"></span>
                    )}

                    <div>
                      <p>{item.text}</p>
                      <small>{item.time}</small>
                    </div>

                  </div>
                ))}

              </div>
            )}

          </div>
        )}

        {/* ADMIN ACTIVITY LOG */}
        <section className="panel">

          <div className="section-heading">

            <div>
              <h2>📋 Admin Activity Log</h2>
              <p>Recent activities performed by admin</p>
            </div>

            {activityLogs.length > 0 && (
              <button
                type="button"
                className="secondary"
                onClick={clearActivityLogs}
              >
                🗑️ Clear History
              </button>
            )}

          </div>

          {activityLogs.length === 0 ? (
            <p className="empty">No activity recorded yet.</p>
          ) : (
            <div className="notification-list">

              {activityLogs.map((log) => (
                <div className="notification-item" key={log.id}>
                  <div>
                    <p>{log.action}</p>
                    <small>{log.time}</small>
                  </div>
                </div>
              ))}

            </div>
          )}

        </section>

        {/* STATISTICS */}
        <section className="stats">
          <Stat title="Total Students" value={students.length} />
          <Stat title="Active Students" value={activeCount} />
          <Stat title="Inactive Students" value={inactiveCount} />
        </section>

        {/* COURSE ANALYTICS */}
        <section className="analytics-grid" id="analytics">

          <div className="analytics-card">
            <h2>Course Distribution</h2>
            <p>Students percentage by course</p>

            {courseStats.length === 0 ? (
              <p>No course data available.</p>
            ) : (
              <div className="chart-container">

                <div
                  className="pie-chart"
                  style={{ background: pieGradient }}
                />

                <div className="chart-legend">

                  {courseStats.map((item, index) => (
                    <div className="legend-item" key={item.course}>

                      <span
                        className="legend-color"
                        style={{
                          background:
                            chartColors[index % chartColors.length]
                        }}
                      />

                      <span>
                        {item.course} ({item.count})
                      </span>

                    </div>
                  ))}

                </div>

              </div>
            )}
          </div>

          <div className="analytics-card">
            <h2>Course Statistics</h2>
            <p>Student count by course</p>

            {courseStats.length === 0 ? (
              <p>No course data available.</p>
            ) : (
              <div className="course-stat-list">

                {courseStats.map((item, index) => (
                  <div className="course-stat-item" key={item.course}>

                    <div className="course-stat-info">
                      <strong>{item.course}</strong>
                      <span>{item.count} Students</span>
                    </div>

                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${
                            (item.count / totalCourseStudents) * 100
                          }%`,
                          background:
                            chartColors[index % chartColors.length]
                        }}
                      />
                    </div>

                  </div>
                ))}

              </div>
            )}
          </div>

        </section>
                {/* RECENT STUDENTS */}
        <section className="panel">

          <div className="section-heading">
            <div>
              <h2>Recent Students</h2>
              <p>Latest 5 student records</p>
            </div>
          </div>

          {recentStudents.length === 0 ? (
            <p className="empty">No recent students available.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Student ID</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Course</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {recentStudents.map(student => (
                    <tr key={student.id}>
                      <td>{student.id}</td>
                      <td><strong>{student.name}</strong></td>
                      <td>{student.email}</td>
                      <td>{student.course}</td>
                      <td>
                        <span className={`status ${(student.status || "").toLowerCase()}`}>
                          {student.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

        </section>

        {/* ADD / UPDATE STUDENT */}
        <section className="panel" id="add-student">

          <div className="section-heading">
            <div>
              <h2>{editingId ? "Update Student" : "Add New Student"}</h2>
              <p>Enter the student details below.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="form-grid">

            <label>
              Full Name
              <input
                name="name"
                value={form.name}
                onChange={updateForm}
                required
                maxLength="80"
                placeholder="Enter full name"
              />
            </label>

            <label>
              Email Address
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={updateForm}
                required
                placeholder="name@example.com"
              />
            </label>

            <label>
              Phone Number
              <input
                name="phone"
                value={form.phone}
                onChange={updateForm}
                required
                maxLength="15"
                placeholder="Enter phone number"
              />
            </label>

            <label>
              Course
              <select
                name="course"
                value={form.course}
                onChange={updateForm}
                required
              >
                <option value="">Select course</option>
                <option>BCA</option>
                <option>MCA</option>
                <option>B.Tech</option>
                <option>M.Tech</option>
                <option>C</option>
                <option>C++</option>
                <option>C#</option>
                <option>Python</option>
                <option>Dot Net Full Stack</option>
                <option>Java</option>
                <option>Other</option>
              </select>
            </label>

            <label className="wide">
              Address
              <input
                name="address"
                value={form.address}
                onChange={updateForm}
                placeholder="Enter address"
                maxLength="200"
              />
            </label>

            <label>
              Status
              <select
                name="status"
                value={form.status}
                onChange={updateForm}
              >
                <option>Active</option>
                <option>Inactive</option>
              </select>
            </label>

            <div className="form-actions">
              <button className="primary" type="submit">
                {editingId ? "Update Student" : "Add Student"}
              </button>

              {editingId && (
                <button
                  className="secondary"
                  type="button"
                  onClick={cancelEdit}
                >
                  Cancel
                </button>
              )}
            </div>

          </form>

          {message && (
            <div className="message" role="status">
              {message}
            </div>
          )}

        </section>

        {/* STUDENT RECORDS */}
        <section className="panel" id="students">

          <div className="section-heading table-heading">
            <div>
              <h2>Student Records</h2>
              <p>{filteredStudents.length} record(s) found</p>
            </div>

            <div className="form-actions">

              <button
                className="secondary"
                type="button"
                onClick={exportCSV}
              >
                Export CSV
              </button>

              <label className="secondary" style={{ cursor: "pointer" }}>
                Import CSV

                <input
                  type="file"
                  accept=".csv"
                  onChange={importCSV}
                  style={{ display: "none" }}
                />
              </label>

              <button
                className="secondary"
                type="button"
                onClick={loadStudents}
              >
                Refresh
              </button>

            </div>
          </div>

          <div className="filters">

            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search name, email or course..."
            />

            <select
              value={courseFilter}
              onChange={e => setCourseFilter(e.target.value)}
            >
              {courses.map(course => (
                <option key={course}>{course}</option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
            >
              <option>All</option>
              <option>Active</option>
              <option>Inactive</option>
            </select>

          </div>

          <div className="table-wrap">
            <table>

              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Course</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>

                {loading ? (
                  <tr>
                    <td colSpan="6" className="empty">
                      Loading records...
                    </td>
                  </tr>
                ) : filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="empty">
                      No students found.
                    </td>
                  </tr>
                ) : (
                  paginatedStudents.map(student => (
                    <tr key={student.id}>
                      <td>
                        <strong>{student.name}</strong>
                        <small>{student.address}</small>
                      </td>

                      <td>{student.email}</td>
                      <td>{student.phone}</td>
                      <td>{student.course}</td>

                      <td>
                        <span className={`status ${(student.status || "").toLowerCase()}`}>
                          {student.status}
                        </span>
                      </td>

                      <td className="actions">

                        <button
                          className="secondary"
                          type="button"
                          onClick={() => viewStudent(student)}
                        >
                          View
                        </button>

                        <button
                          className="edit"
                          type="button"
                          onClick={() => editStudent(student)}
                        >
                          Edit
                        </button>

                        <button
                          className="delete"
                          type="button"
                          onClick={() => deleteStudent(student.id)}
                        >
                          Delete
                        </button>

                      </td>
                    </tr>
                  ))
                )}

              </tbody>
            </table>
          </div>

          {/* PAGINATION */}
          {!loading && filteredStudents.length > 0 && (
            <div className="pagination">

              <p className="pagination-info">
                Showing {startRecord} to {endRecord} of {filteredStudents.length} students
              </p>

              <div className="pagination-buttons">

                <button
                  type="button"
                  className="secondary"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                >
                  Previous
                </button>

                {Array.from(
                  { length: totalPages },
                  (_, index) => index + 1
                ).map(page => (
                  <button
                    key={page}
                    type="button"
                    className={currentPage === page ? "primary" : "secondary"}
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </button>
                ))}

                <button
                  type="button"
                  className="secondary"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                >
                  Next
                </button>

              </div>
            </div>
          )}

        </section>

        {/* SETTINGS PANEL */}
        <section className="panel settings-panel" id="settings">

          <div className="section-heading">
            <div>
              <h2>Settings</h2>
              <p>Manage your admin account and application settings.</p>
            </div>
          </div>

          <div className="settings-content">

            {/* ADMIN PROFILE */}
            <div className="settings-card">
              <h3>👤 Admin Profile</h3>

              <p>
                <strong>Username:</strong>{" "}
                {localStorage.getItem("sms_admin_username") ||
                  sessionStorage.getItem("sms_admin_username")}
              </p>

              <p><strong>Role:</strong> Administrator</p>
              <p><strong>Access:</strong> Full Access</p>
              <p><strong>System:</strong> Student Management System</p>
            </div>

            {/* PASSWORD INFORMATION */}
            <div className="settings-card">
              <h3>🔐 Password Security</h3>

              <p>
                Admin password is securely managed by the backend.
              </p>

              <p>
                Contact the system administrator if you need to reset your password.
              </p>
            </div>

            {/* APPLICATION INFORMATION */}
            <div className="settings-card">
              <h3>ℹ️ Application Information</h3>

              <p><strong>Application:</strong> Student Management System</p>
              <p><strong>Frontend:</strong> React.js</p>
              <p><strong>Backend:</strong> ASP.NET Core Web API</p>
              <p><strong>Database:</strong> Microsoft SQL Server</p>
              <p><strong>Version:</strong> 1.0.0</p>
            </div>

          </div>

        </section>

        <footer>
          Student Management System · Built with React, ASP.NET Core and SQL Server
        </footer>

      </main>

    </div>
  );
}

// STAT COMPONENT
function Stat({ title, value }) {
  return (
    <article className="stat-card">
      <p>{title}</p>
      <strong>{value}</strong>
    </article>
  );
}