Campus Workspace

A React single page application where university students sign in with their institutional email (@ac.bd) and keep private notes in the cloud.

Built for CSE-2340 Software Development I, Mini Project 5–6 (MP5: React SPA, MP6: Firebase Authentication and Firestore). It extends the earlier Secure Login Portal and Notes practical work.

Live site: https://campus-workspace.vercel.app (replace after deploying)
GitHub: https://github.com/Juhair71/campus-workspace

Features

MP5: React SPA
- Vite + React, client-side routing with React Router
- Routes: /, /login, /register, /dashboard, /notes and a * not-found page
- Shared layout (navbar + routing) and reusable components: Navbar, ProtectedRoute
- Props and React state drive forms, authentication, and note updates
- Active page highlighted in the navigation; responsive layout

MP6: Firebase
- Email/password registration and login with the Firebase Web SDK
- Only emails ending in ac.bd (including subdomains like student@ugrad.iiuc.ac.bd) can register or sign in
- A verification email is sent on registration; unverified users cannot enter the workspace
- Auth state is tracked with onAuthStateChanged, so a refresh keeps a valid user signed in
- /dashboard and /notes are protected; other users are redirected to /login
- Sign out from the navbar; private pages are blocked afterwards
- One Firestore collection, notes, with title, content, userId, createdAt
- Create, list, edit and delete notes; users only see their own notes
- Firestore Security Rules check sign-in, verified email, ac.bd domain and ownership

Project structure

src/
  App.jsx            Main application, routing, AuthContext, Navbar, ProtectedRoute, and pages
  firebase.js        Firebase initialization (Auth & Firestore)
  main.jsx           React entry point
index.html           HTML template
package.json         Dependencies and scripts
vite.config.js       Vite configuration
vercel.json          Vercel SPA rewrite configuration
README.md            Project documentation

Installation

Requirements: Node.js 20 or newer.

git clone https://github.com/Juhair71/campus-workspace.git
cd campus-workspace
npm install
npm run dev              # http://localhost:5173

Firebase configuration

1. Go to https://console.firebase.google.com and create a project.
2. Build → Authentication → Get started → Sign-in method: enable Email/Password.
3. Build → Firestore Database → Create database (production mode).
4. Project settings → Your apps → Add app → Web (</>), copy the config values into src/firebase.js.
5. Authentication → Settings → Authorized domains: add your live Vercel domain.

Firestore Security Rules

In short:
- the user must be signed in, have email_verified == true, and an email matching *@...ac.bd
- a note can be read, updated or deleted only if resource.data.userId == request.auth.uid
- a new note must use the user's own UID and the server time for createdAt
- only the fields title, content, userId, createdAt are allowed

rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /notes/{noteId} {
      function isValidInstitutionalUser() {
        return request.auth != null
          && request.auth.token.email_verified == true
          && request.auth.token.email.matches('.*@([a-zA-Z0-9-]+\\.)*ac\\.bd$');
      }

      allow create: if isValidInstitutionalUser()
        && request.resource.data.userId == request.auth.uid
        && request.resource.data.keys().hasAll(['title', 'content', 'userId', 'createdAt']);

      allow read, update, delete: if isValidInstitutionalUser()
        && resource.data.userId == request.auth.uid;
    }
  }
}

Deployment (Vercel)

1. Import https://github.com/Juhair71/campus-workspace into Vercel and click Deploy.
2. vercel.json rewrites every path to index.html, so refreshing /dashboard or /notes on the live site works.
3. Disable Vercel Authentication under Settings → Deployment Protection so the site is public.

Testing checklist (on the live site)

- Register with a non-ac.bd email → blocked with a message
- Register with an ac.bd email → verification email arrives
- Log in before verifying → blocked
- Log in after verifying → dashboard opens
- Refresh /dashboard and /notes → still signed in
- Add, edit, delete a note → changes appear and persist after refresh
- Sign out → visiting /notes redirects to /login
- Unknown URL → 404 page
- Check layout on a phone

Tech stack

React, Vite, React Router, Firebase Authentication, Cloud Firestore, Vercel.
