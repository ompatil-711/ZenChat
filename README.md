<img src="frontend/src/app/icon.svg" alt="ZenChat logo" width="72" height="72" />

# ZenChat

A private, real-time chat app for the browser. Sign in with a code sent to your email, send someone a chat request, and start talking once they accept.

**[Open the live app](https://zen-chat-lake.vercel.app)** · [How it works](#how-it-works) · [Run it locally](#run-it-locally)

![A ZenChat conversation in the dark theme: Om Patil explains how the project works](docs/screenshots/chat.png)

<sub>The screenshots show the real app running locally with made-up demo accounts.</sub>

## The problem

A chat app looks simple until things go wrong. Two people click at the same moment, an email provider is slow, a message appears on screen but was never saved, or a stranger starts messaging you. I built ZenChat to handle those cases properly, not only the happy path.

## What it does

- **Live messaging.** Text and images arrive instantly, with online status, a typing indicator, unread counts and read receipts. It works across several tabs at once.
- **You choose who can message you.** Nobody can write to you until you accept their request. The server checks this on every message, not just the page.
- **No passwords.** You sign in with a six-digit email code that expires in five minutes and stops working after five wrong tries.
- **Made for phones too.** A bottom tab bar on small screens, plus light and dark themes that follow your device.

| Sign in with an email code | Accept or decline chat requests |
| --- | --- |
| ![Sign-in page asking for an email address](docs/screenshots/sign-in.png) | ![Requests page with Accept and Decline buttons](docs/screenshots/requests.png) |

| Find people | On a phone, light and dark |
| --- | --- |
| ![People page showing who is online and who you can message](docs/screenshots/people.png) | <img src="docs/screenshots/phone-light.png" alt="Chat list on a phone in the light theme" width="48%" /> <img src="docs/screenshots/phone-dark.png" alt="Chat list on a phone in the dark theme" width="48%" /> |

## Try it

Open the [live app](https://zen-chat-lake.vercel.app), enter your email and type in the code you receive. To see messages arrive live, sign in with a second email in a private window, send a request from one account and accept it from the other.

Your name and email are visible to other signed-in users on the People page.

## How it works

```mermaid
flowchart LR
    Web["Website<br/>Next.js, React"]
    User["User service<br/>sign-in, profiles"]
    Chat["Chat service<br/>requests, messages, live events"]
    Mail["Mail worker"]
    DB[("PostgreSQL")]
    Redis[("Redis<br/>sign-in codes")]
    Queue[["RabbitMQ queue"]]
    Images["Cloudinary<br/>images"]
    Inbox["Your inbox"]

    Web -->|HTTP| User
    Web <-->|HTTP and Socket.IO| Chat
    User --> DB
    User --> Redis
    User -->|email job| Queue
    Queue --> Mail
    Mail --> Inbox
    Chat --> DB
    Chat --> Images
```

The backend is three small Node.js services. The User service handles sign-in, the Chat service holds the live connections, and the Mail worker sends emails in the background, so a slow email provider never slows down the app.

## Problems I solved

| Problem | What I did | Code |
| --- | --- | --- |
| Two people send each other a request at the same moment | One unique key per pair of users in the database, so there can only ever be one request and one conversation | [`request.ts`](BackEnd/Chat/src/controllers/request.ts) |
| A message shows up but was never saved | The message is saved in a database transaction first; live events go out only after that succeeds | [`chat.ts`](BackEnd/Chat/src/controllers/chat.ts) |
| The email provider fails for a while | Codes wait in a queue. The worker tries up to three times, then sets the job aside in a failed queue | [`consumer.ts`](BackEnd/Mail/src/consumer.ts) |
| Someone guesses codes, or uses one twice | A Redis script checks and deletes the code in one step and counts wrong tries. Only a keyed hash of the code is stored | [`otp.ts`](BackEnd/User/src/services/otp.ts) |
| Messages repeat or go missing while loading older ones | History loads from a time and ID marker instead of page numbers, so new messages do not shift the pages | [`chat.ts`](BackEnd/Chat/src/controllers/chat.ts) |
| Someone tries to read a chat they are not in | Every read, send and live room join checks membership, and the database itself rejects messages from non-members | [`socket.ts`](BackEnd/Chat/src/config/socket.ts) |

## Tests

24 automated tests cover sign-in codes, the email queue and its retries, database rules, and configuration. One of them runs the whole chat flow with three users over real sockets and a real PostgreSQL database: requests, accept and decline, messages, read receipts, and attempts to get into someone else's chat.

GitHub Actions builds the backend Docker images whenever the backend changes. Server errors can be reported to [TracePilot](https://github.com/ompatil-711/TracePilot), an error tracker I also built.

## Built with

| Part | Tools |
| --- | --- |
| Website | Next.js 16, React 19, TypeScript, Tailwind CSS 4 |
| Backend | Node.js, Express 5, Socket.IO, TypeORM |
| Data and messaging | PostgreSQL, Redis, RabbitMQ, Cloudinary |
| Hosting | Vercel (website), Render (services), Neon (PostgreSQL), LavinMQ (a hosted queue that works with RabbitMQ clients) |

## Run it locally

You need Node.js 22 or later, PostgreSQL, Redis and RabbitMQ (local or hosted), and a Gmail app password for sending codes. Cloudinary is only needed for sharing images.

```sh
git clone https://github.com/ompatil-711/ZenChat.git
cd ZenChat
```

1. Copy each `.env.example` to `.env` in `BackEnd/database`, `BackEnd/User`, `BackEnd/Chat` and `BackEnd/Mail`, and to `.env.local` in `frontend`. Fill in your own values. User and Chat must share the same `DATABASE_URL` and `JWT_SECRET`.
2. Install everything and create the tables:

   ```sh
   npm --prefix BackEnd/database ci
   npm --prefix BackEnd/database run build
   npm --prefix BackEnd/database run migration:run
   npm --prefix BackEnd/User ci
   npm --prefix BackEnd/Chat ci
   npm --prefix BackEnd/Mail ci
   npm --prefix frontend ci
   ```

3. Start all four parts together:

   ```sh
   node dev.mjs
   ```

Open http://localhost:3000. The [development guide](docs/DEVELOPMENT.md) has the full setup, the database tables and how to run the tests. The [deployment guide](docs/DEPLOYMENT.md) covers hosting.

## Project layout

| Folder | What is inside |
| --- | --- |
| `frontend` | The website |
| `BackEnd/User` | Sign-in, sessions and profiles |
| `BackEnd/Chat` | Chat requests, messages and live events |
| `BackEnd/Mail` | The worker that sends emails |
| `BackEnd/database` | Tables and migrations shared by User and Chat |

## Known limits

- One-to-one chats only; no groups yet.
- You cannot block someone or withdraw a request yet.
- Messages are protected in transit (HTTPS) and by access checks, but they are not end-to-end encrypted.
- The Chat service runs as a single instance, because online status is kept in its memory. Running more would need a shared Socket.IO adapter.

## Author

Built by **Om Patil** · [GitHub](https://github.com/ompatil-711)
