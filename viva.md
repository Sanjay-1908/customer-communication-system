# Project Viva Essentials: Customer Communication System (CCS)

## 1. Problem Statement (Why are we doing this project?)

**The Problem:**
In today's digital landscape, businesses face immense challenges in efficiently managing customer interactions because communications are often scattered across disparate channels—such as separate email clients, phone logs, and standalone live chats. This fragmentation leads to delayed response times, lost interaction context, misplaced support tickets, and ultimately, poor customer satisfaction. Additionally, support agents lack a unified view of a customer's history.

**The Solution:**
Our Customer Communication System (CCS) is designed to solve this problem by providing a centralized, all-in-one platform. It brings together real-time live chat functionality, comprehensive ticket/issue tracking, a structured customer directory, and integrated email management into a single dashboard. 

**Why we made it:**
This project was built to empower support teams. By having a unified interface, agents can quickly access customer history, collaborate on resolving issues, and respond instantly. It eliminates context-switching between different apps, ensuring that no customer query is lost and significantly improving overall service efficiency.

---

## 2. Technologies Used & Their Explanations (The MERN Stack & Add-ons)

### Frontend (Client-side UI)
* **React 18:** A powerful JavaScript library used to build a dynamic, fast, and interactive user interface. We chose React for its component-based architecture, which allows us to write reusable UI elements.
* **Vite:** A modern, next-generation frontend build tool and development server. It significantly speeds up the local development process and optimizes the final production build compared to legacy tools like Create React App.
* **React Router v6:** A standard routing library for React. It handles client-side routing, allowing users to navigate between different views (Dashboard, Tickets, Chats) seamlessly without the web page reloading, resulting in a smooth Single Page Application (SPA) experience.
* **Tailwind CSS:** A utility-first CSS framework. Rather than writing separate CSS files, we use Tailwind's classes directly inside our React components to rapidly build responsive, modern, and consistent styling.

### Backend (Server-side Logic)
* **Node.js:** A JavaScript runtime environment that allows us to execute JavaScript on the server side instead of just the browser. Its non-blocking, event-driven architecture makes it perfect for building fast and scalable real-time applications.
* **Express.js:** A fast, minimal web framework for Node.js. It acts as the backbone of our backend, allowing us to easily set up our RESTful API endpoints (GET, POST, PUT, DELETE), handle HTTP requests, and manage authentication routes.

### Database (Data Storage)
* **MongoDB:** A popular NoSQL database. Instead of traditional tables and rows, it stores data in flexible, JSON-like documents (BSON). We chose it because it perfectly integrates with JavaScript and easily handles diverse, evolving data types (like nested chat messages or ticket threads).
* **Mongoose ODM:** An Object Data Modeling library. It provides a schema-based solution to model our MongoDB application data. Mongoose allows us to enforce structure (e.g., ensuring a User model has an email and password), run validations, and interact with the database using simple JavaScript methods.

### Real-Time Communication
* **Socket.io:** A comprehensive library that enables real-time, bi-directional, and event-based communication between the React frontend and the Node backend using WebSockets. 
  * *Why we used it:* It is the engine behind our Live Chat feature. It instantly pushes new messages, "typing..." indicators, and new ticket alerts to connected users without them needing to refresh the page.

### Authentication & Security
* **JWT (JSON Web Token):** A standard method for securely transmitting information between the client and server. 
  * *Why we used it:* It creates stateless authentication. When a user logs in, the server generates a JWT. The frontend stores this token and sends it with every subsequent request to prove the user's identity and access protected routes.
* **Bcrypt.js:** A cryptography library used to securely hash and salt user passwords before storing them in MongoDB. Even if the database is exposed, the raw passwords remain unreadable.

### Additional Utilities
* **Nodemailer:** A Node.js module that allows our backend server to seamlessly send real emails. It powers the email management and notification functionalities in our system.
