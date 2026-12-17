# Student Management System

A beginner-friendly full-stack CRUD project built with React, ASP.NET Core Web API, Entity Framework Core, and SQL Server.

## Features
- Add, view, edit, and delete students
- Search students by name, email, or course
- Filter by course and status
- Dashboard counts (total, active, inactive)
- Form validation and API error messages

## Requirements
- .NET 8 SDK
- Node.js (LTS)
- SQL Server (LocalDB, Express, or full SQL Server)
- Visual Studio / VS Code

## 1. Configure SQL Server
Open `backend/StudentManagementAPI/appsettings.json` and change `Server=...` if needed.

Default connection string:
`Server=(localdb)\\MSSQLLocalDB;Database=StudentManagementDB;Trusted_Connection=True;TrustServerCertificate=True;`

For SQL Server Express, a common server value is `localhost\\SQLEXPRESS`.

## 2. Run the backend
Open a terminal in `backend/StudentManagementAPI`:

```bash
dotnet restore
dotnet run
```

The API listens on `http://localhost:5132`. On startup, EF Core creates the database and Students table if they do not exist.

## 3. Run the frontend
Open another terminal in `frontend`:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

## API endpoints
- `GET /api/students`
- `GET /api/students/{id}`
- `POST /api/students`
- `PUT /api/students/{id}`
- `DELETE /api/students/{id}`

## How to explain it in an interview
1. React displays the form, dashboard, search, filters, and student table.
2. React sends HTTP requests to the ASP.NET Core Web API using `fetch`.
3. The controller receives requests and uses `StudentDbContext`.
4. Entity Framework Core translates C# operations into SQL queries.
5. SQL Server stores student records.

## Resume description
**Student Management System | React, ASP.NET Core Web API, Entity Framework Core, SQL Server**
- Developed a full-stack application to manage student records with CRUD operations.
- Built REST API endpoints using ASP.NET Core Web API and integrated SQL Server through Entity Framework Core.
- Implemented search, course/status filtering, dashboard statistics, and client-side form validation.
