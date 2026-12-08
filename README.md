# GloBai

Academic management web app. Spring Boot backend in `academiko`, React + Vite frontend in the project root, MySQL database `academiko_db`.

## Run

Backend (MySQL must be running on port 3306):
```
cd academiko
$env:DB_PASSWORD='your-mysql-password'
./mvnw spring-boot:run
```

Frontend:
```
npm install
npm run dev
```

Backend runs on http://localhost:8080 and frontend on http://localhost:5173. Tables are created automatically.

## Accounts and approval

- **Admin** account is created automatically on first start: username `admin`, password `123456`. Use **Login as admin** below the login form.
- New **Student** and **Teacher** registrations start as *Pending*. The admin approves or rejects them in the Admin page; only approved accounts can log in.
- Accounts that existed before the approval feature are treated as approved.

## Features

- Register and log in as Student or Teacher (admin approval required)
- Admin: approve, reject or revoke student and teacher registrations
- Teacher: manage own classes and student lists, gradebook with automatic grade computation, attendance, quizzes (auto and manual scoring), grade concerns
- Student: join classes by code, view own grades, attendance and quiz results, take quizzes, submit grade concerns
- Data privacy: every request needs a login token. Students only reach their own records, teachers only their own classes, and the admin only manages accounts.

## API

Base paths: `/user/api`, `/admin/api`, `/student/api`, `/teacher/api`, `/course/api`, `/enrollment/api`, plus attendance, grade, gradebook, quiz, quizbank, concern and notification.

All endpoints except `login` and `postNewUser` need the header `Authorization: Bearer <token>` (the token comes back in the login response).

Each one has `post...`, `getAll...s`, `put.../{id}` and `delete.../{id}`. Users also has `login`.