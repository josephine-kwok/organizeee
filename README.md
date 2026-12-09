# Planly

Planly is a productivity management application designed to help users organize their daily activities, manage habits, track tasks, and save notes. Planly also provides AI-powered task management and automated reminders to help users stay productive and manage their schedules efficiently.

## Tech Stack

- Node.js
- GraphQL
- MongoDB
- Mongoloquent ORM
- JSON Web Token (JWT)
- bcrypt
- Gemini API
- Nodemailer
- Node-cron

---

## Deployment

> The Planly API deployment information can be accessed through the following domain.

```text
DEPLOY USER URL = https://YOUR-DOMAIN.com
```

```text
BASE URL DEVELOPMENT = http://localhost:4000
```

```text
GRAPHQL ENDPOINT = [Confirm from server configuration]
```

---

## Authentication

> Authentication is required for accessing user-specific features. After successfully logging in, users receive a JWT access token that must be included in the request header.

**Request Header**

```text
{
  "Authorization": "Bearer <your access token>"
}
```

---

# AUTHENTICATION

### Mutation: register

> Register a new user account.

**Authentication**

```text
Not required
```

**Request**

```graphql
mutation Register($newUser: UserInput!) {
  register(newUser: $newUser)
}
```

**Variables**

```json
{
  "newUser": {
    "name": "Nadya",
    "email": "nadya@gmail.com",
    "password": "password123"
  }
}
```

**Response**

```json
{
  "data": {
    "register": "Register berhasil"
  }
}
```

---

### Mutation: login

> Login using email and password.

**Authentication**

```text
Not required
```

**Request**

```graphql
mutation Login($payload: LoginInput!) {
  login(payload: $payload)
}
```

**Variables**

```json
{
  "payload": {
    "email": nadya@gmail.com,
    "password": password123
  }
}
```

**Response**

```json
{
  "data": {
    "login": "your_jwt_token"
  }
}
```

> Note: The current GraphQL schema declares login as String, while the model returns an object containing access_token. The schema should be adjusted before using this exact response format.

---

### Query: getProfile

> Get the profile information of the currently authenticated user.

**Request Header**

```text
{
  "Authorization": "Bearer <your access token>"
}
```

**Request**

```graphql
query GetProfile {
  getProfile {
    _id
    email
    name
  }
}
```

**Response**

```json
{
  "data": {
    "getProfile": {
      "_id": "USER_ID",
      "email": "nadya@gmail.com",
      "name": "Nadya"
    }
  }
}
```

---

### Query: getUserById

> Get user information based on the user ID.

**Request Header**

```text
{
  "Authorization": "Bearer <your access token>"
}
```

**Request**

```graphql
query GetUserById($userId: ID) {
  getUserById(userId: $userId) {
    _id
    email
    name
  }
}
```

**Variables**

```json
{
  "userId": "USER_ID"
}
```

**Response**

```json
{
  "data": {
    "getUserById": {
      "_id": "USER_ID",
      "email": "nadya@gmail.com",
      "name": "Nadya"
    }
  }
}
```

---

# HABITS

> All habit operations require authentication.

**Request Header**

```text
{
  "Authorization": "Bearer <your access token>"
}
```

### Query: getAllHabits

> Get all habits belonging to the authenticated user.

**Request**

```graphql
query GetAllHabits($userId: ID) {
  getAllHabits(userId: $userId) {
    _id
    name
    isActive
    frequency
    reminderTime
    startDate
    completedDates
  }
}
```

**Variables**

```json
{
  "userId": "USER_ID"
}
```

**Response**

```json
{
  "data": {
    "getAllHabits": [
      {
        "_id": "HABIT_ID",
        "name": "Read a book",
        "frequency": "daily",
        "reminderTime": "20:00",
        "startDate": "2026-12-09",
        "isActive": true,
        "completedDates": []
      },
      {
        "_id": "HABIT_ID",
        "name": "Drink 2 liters of water",
        "frequency": "daily",
        "reminderTime": "10:00",
        "startDate": "2026-12-09",
        "isActive": true,
        "completedDates": []
      }
    ]
  }
}
```

---

### Mutation: createHabit

> Create a new habit.

**Request**

```graphql
mutation CreateHabit($newHabit: HabitInput!) {
  createHabit(newHabit: $newHabit)
}
```

**Variables**

```json
{
  "newHabit": {
    "name": "Drink 2 liters of water",
    "reminderTime": "10:00,
    "startDate": "2026-12-09"
  }
}
```

**Response**

```json
{
  "data": {
    "createHabit": "Berhasil create habit"
  }
}
```

**Default Values**

- `frequency`: daily
- `reminderTime`: 13:00
- `startDate`: Current date in Jakarta timezone
- `isActive`: true
- `completedDates`: Empty array

---

### Mutation: checkHabit

> Mark a habit as completed or undo its completion for a specific date.

**Request**

```graphql
mutation CheckHabit($habitId: ID, $date: String!) {
  checkHabit(habitId: $habitId, date: $date) {
    _id
    name
    reminderTime
    startDate
    isActive
    frequency
    completedDates
  }
}
```

**Variables**

```json
{
  "habitId": "HABIT_ID",
  "date": "2026-12-09"
}
```

**Response**

```json
{
  "data": {
    "checkHabit": {
      "_id": "HABIT_ID",
      "name": "Read a Book",
      "reminderTime": "17:13",
      "startDate": "2026-12-08",
      "isActive": true,
      "frequency": "daily",
      "completedDates": [
        "2026-12-09"
      ]
    }
  }
}
```

---

### Mutation: updateHabit

> Update an existing habit.

**Request**

```graphql
mutation UpdateHabit($habitId: ID, $input: HabitUpdate) {
  updateHabit(habitId: $habitId, input: $input)
}
```

**Variables**

```json
{
  "habitId": "HABIT_ID",
  "input": {
    "isActive": null,
    "name": "Reading a novel",
    "reminderTime": "17:00,
    "startDate": "2026-12-09
  }
}
```

**Response**

```json
{
  "data": {
    "updateHabit": "Berhasil update habit"
  }
}
```

---

### Mutation: deleteHabit

> Delete an existing habit based on its ID.

**Request**

```graphql
mutation DeleteHabit($habitId: ID) {
  deleteHabit(habitId: $habitId)
}
```

**Variables**

```json
{
  "habitId": "HABIT_ID
}
```

**Response**

```json
{
  "data": {
    "deleteHabit": "Berhasil delete habit"
  }
}
```

---

# TASKS

> All task operations require authentication.

**Request Header**

```text
{
  "Authorization": "Bearer <your access token>"
}
```

### Query: getTasks

> Get all tasks belonging to the authenticated user.

**Request**

```graphql
query GetTasks {
  getTasks {
    _id
    title
    status
    dueDate
    reminderBefore
  }
}
```

**Response**

```json
{
  "data": {
    "getTasks": [
      {
        "_id": "TASK_ID",
        "title": "Finish project",
        "status": "pending",
        "dueDate": "2026-12-10T15:00:00.000Z",
        "reminderBefore": 30
      }
    ]
  }
}
```

---

### Mutation: addTask

> Create a new task.

**Request**

```graphql
mutation AddTask($payload: TaskInput!) {
  addTask(payload: $payload) {
    _id
    title
    status
    dueDate
    reminderBefore
  }
}
```

**Variables**

```json
{
  "payload": {
    "dueDate": "2026-12-10",
    "title": "Finish project"
  }
}
```

**Response**

```json
{
  "data": {
    "addTask": {
      "_id": "TASK_ID",
      "title": "Finish project",
      "status": "pending",
      "dueDate": "2026-12-10T15:00:00.000Z",
      "reminderBefore": 30
    }
  }
}
```

**Default Values**

- `status`: pending
- `reminderBefore`: 30 minutes

---

### Mutation: updateTaskById

> Update an existing task based on its ID.

**Request**

```graphql
mutation UpdateTaskById($taskId: ID, $payload: UpdateTaskInput) {
  updateTaskById(taskId: $taskId, payload: $payload) {
    _id
    title
    status
    dueDate
    reminderBefore
  }
}
```

**Variables**

```json
{
  "taskId": "TASK_ID",
  "payload": {
    "dueDate": "2021-12-10",
    "status": "complete",
    "title": "Finish project"
  }
}
```

**Response**

```json
{
  "data": {
    "updateTaskById": {
      "_id": "TASK_ID",
      "title": "Finish API documentation",
      "status": "completed",
      "dueDate": "2026-12-10T15:00:00.000Z"
    }
  }
}
```

**Available Status**

- `pending`
- `completed`

---

### Mutation: deleteTaskById

> Delete an existing task based on its ID.

**Request**

```graphql
mutation DeleteTaskById($taskId: ID) {
  deleteTaskById(taskId: $taskId)
}
```

**Variables**

```json
{
  "taskId": "TASK_ID"
}
```

**Response**

```json
{
  "data": {
    "deleteTaskById": "Successful delete task"
  }
}
```

---

# AI TASK ASSISTANT

> Planly integrates Gemini AI to help users create and update tasks using natural-language instructions.

### Mutation: addTaskUsingAI

> Generate new tasks or update existing tasks using an AI-powered prompt.

**Request Header**

```text
{
  "Authorization": "Bearer <your access token>"
}
```

**Request**

```graphql
mutation AddTaskUsingAI($prompt: String!) {
  addTaskUsingAI(prompt: $prompt) {
    action
    message
    needsClarification
    tasks {
      _id
      title
      status
      dueDate
      reminderBefore
    }
  }
}
```

**Variables**

```json
{
  "prompt": "Create a task to finish my project tomorrow at 3 PM"
}
```

**Response (CREATE)**

```json
{
  "data": {
    "addTaskUsingAI": {
      "action": "CREATE",
      "message": "Your task has been created successfully.",
      "needsClarification": false,
      "tasks": [
        {
          "_id": "TASK_ID",
          "title": "Finish my project",
          "status": "pending",
          "dueDate": "2026-12-10T08:00:00.000Z"
        }
      ]
    }
  }
}
```

### Mutation: updateTaskUsingAI

> Update existing tasks based on the user's instructions.

**Request Header**

```text
{
  "Authorization": "Bearer <your access token>"
}
```

**Request**

```graphql
mutation AddTaskUsingAI($prompt: String!) {
  addTaskUsingAI(prompt: $prompt) {
    action
    message
    needsClarification
    tasks {
      _id
      title
      status
      dueDate
      reminderBefore
    }
  }
}
```

**Variables**

```json
{
  "prompt": "Change my Finish project deadline to tomorrow at 5 PM"
}
```

**Response (UPDATE)**

```json
{
  "data": {
    "addTaskUsingAI": {
      "action": "UPDATE",
      "message": "Task updated successfully",
      "needsClarification": false,
      "tasks": [
        {
          "_id": "TASK_ID",
          "title": "Finish project",
          "status": "pending",
          "dueDate": "2026-12-10T10:00:00.000Z"
        }
      ]
    }
  }
}
```

**Response (Needs Clarification)**

```json
{
  "data": {
    "addTaskUsingAI": {
      "action": "CREATE",
      "needsClarification": true,
      "message": "What time should I set for your task?",
      "tasks": []
    }
  }
}
```

**AI Features**

- CREATE: Generate new tasks based on the user's prompt.
- UPDATE: Update existing tasks based on the user's instructions.
- Clarification: Ask the user for additional information when required.
- Task ownership: Only tasks belonging to the authenticated user can be updated.

---

# NOTES

> All note operations require authentication.

**Request Header**

```text
{
  "Authorization": "Bearer <your access token>"
}
```

### Query: getNotes

> Get all notes belonging to the authenticated user.

**Request**

```graphql
query GetNotes {
  getNotes {
    _id
    title
    content
  }
}
```

**Response**

```json
{
  "data": {
    "getNotes": [
      {
        "_id": "NOTE_ID",
        "title": "Project Ideas",
        "content": "Ideas for my next project"
      }
    ]
  }
}
```

---

### Query: getNotesById

> Get a specific note based on its ID.

**Request**

```graphql
query GetNotesById($noteId: ID) {
  getNotesById(noteId: $noteId) {
    _id
    title
    content
  }
}
```

**Variables**

```json
{
  "noteId": "NOTES_ID"
}
```

**Response**

```json
{
  "data": {
    "getNotesById": {
      "_id": "NOTE_ID",
      "title": "Project Ideas",
      "content": "Ideas for my next project"
    }
  }
}
```

---

### Mutation: addNote

> Create a new note.

**Request**

```graphql
mutation AddNote($payload: NoteInput) {
  addNote(payload: $payload) {
    _id
    title
    content
  }
}
```

**Variables**

```json
{
  "payload": {
    "title": "Project Ideas",
    "content": "Ideas for my next project"
  }
}
```

**Response**

```json
{
  "data": {
    "addNote": {
      "_id": "NOTE_ID",
      "title": "Project Ideas",
      "content": "Ideas for my next project"
    }
  }
}
```

---

### Mutation: updateNote

> Update an existing note based on its ID.

**Request**

```graphql
mutation UpdateNote($noteId: ID, $payload: NoteInput) {
  updateNote(noteId: $noteId, payload: $payload) {
    _id
    title
    content
  }
}
```

**Variables**

```json
{
  "noteId": "NOTES_ID",
  "payload": {
    "title": "Updated Project Ideas",
    "content": "Updated note content"
  }
}
```

**Response**

```json
{
  "data": {
    "updateNote": {
      "_id": "NOTE_ID",
      "title": "Updated Project Ideas",
      "content": "Updated note content"
    }
  }
}
```

---

### Mutation: deleteNote

> Delete an existing note based on its ID.

**Request**

```graphql
mutation DeleteNote($noteId: ID) {
  deleteNote(noteId: $noteId)
}
```

**Variables**

```json
{
  "noteId": "NOTES_ID"
}
```

**Response**

```json
{
  "data": {
    "deleteNote": "Successful delete note"
  }
}
```

---

# NOTIFICATIONS

> All notification operations require authentication.

**Request Header**

```text
{
  "Authorization": "Bearer <your access token>"
}
```

### Query: getNotifications

> Get all notifications belonging to the authenticated user.

**Request**

```graphql
query {
  getNotifications {
    _id
    type
    title
    message
    refId
    isRead
    createdAt
  }
}
```

**Response**

```json
{
  "data": {
    "getNotifications": [
      {
        "_id": "NOTIFICATION_ID",
        "type": "habit",
        "title": "Waktunya habit!",
        "message": "Jangan lupa: Read a book",
        "refId": "HABIT_ID",
        "isRead": false,
        "createdAt": "2026-12-09T06:00:00.000Z"
      }
    ]
  }
}
```

**Notification Types**

- `habit`: Reminder for an active habit.
- `task`: Reminder for a pending task.

> The API returns a maximum of 50 notifications, sorted from newest to oldest.

---

### Mutation: readNotification

> Mark a specific notification as read.

**Request**

```graphql
mutation ReadNotification($notificationId: ID!) {
  readNotification(notificationId: $notificationId)
}
```

**Variables**

```json
{
  "notificationId": "NOTIFICATION_ID"
}
```

**Response**

```json
{
  "data": {
    "readNotification": "Berhasil tandai dibaca"
  }
}
```

---

### Mutation: readAllNotifications

> Mark all unread notifications belonging to the authenticated user as read.

**Request**

```graphql
mutation Mutation {
  readAllNotifications
}
```

**Response**

```json
{
  "data": {
    "readAllNotifications": "Berhasil tandai semua dibaca"
  }
}
```

---

# AUTOMATED REMINDERS & EMAIL NOTIFICATIONS

> Planly provides automated reminders using Node-cron and Nodemailer. These processes run in the background and do not require direct requests from the client.

## Habit Reminder

> Automatically remind users about their active habits.

**Features:**

- Runs every minute.
- Uses the Asia/Jakarta timezone.
- Checks active habits based on their reminder time.
- Only reminds users when the habit start date has arrived.
- Skips habits already completed on the current date.
- Creates an in-app notification.
- Sends one email per user containing the relevant habit reminders.

**Example notification:**

```json
{
  "type": "habit",
  "title": "Waktunya habit!",
  "message": "Jangan lupa: Read a book",
  "isRead": false
}
```

## Task Reminder

> Automatically remind users about upcoming task deadlines.

**Features:**

- Runs every minute.
- Checks tasks with `pending` status.
- Calculates reminder time based on the task deadline and reminder interval.
- Creates an in-app notification.
- Sends an email reminder before the deadline.

**Default reminder interval:**

```text
30 minutes before the deadline
```

**Example notification:**

```json
{
  "type": "task",
  "title": "Deadline segera!",
  "message": "Tugas \"Finish project\" jatuh tempo jam 15:00 WIB",
  "isRead": false
}
```

## Email Configuration

Planly supports three email modes through the `EMAIL_MODE` environment variable.

| Mode | Description |
|---|---|
| `test` | Sends test emails using Ethereal Email |
| `log` | Displays email content in the terminal |
| Production | Sends emails using Gmail SMTP |

Duplicate notifications are prevented using a unique `dedupeKey`, ensuring that the same reminder is not repeatedly created.

---

## Notes

- All user-specific operations use the authenticated user's ID to ensure data ownership.
- JWT authentication is required for protected operations.
- Passwords are hashed using bcrypt before being stored.
- AI task generation and updates are processed using Gemini API.
- Automated reminders run independently in the background.
- Notification records are stored in MongoDB.

---

**End of Documentation**