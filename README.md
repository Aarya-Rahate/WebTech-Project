<<<<<<< HEAD
# testUP

testUP is a self-paced student assessment and topic-tracking app built with React, Firebase Authentication, and Cloud Firestore.

## Run locally

1. Install dependencies with `npm install`.
2. Enable **Email/Password** authentication and Cloud Firestore in the Firebase project.
3. Configure the Firebase web app settings in `src/firebase.js`.
4. Publish the included Firestore rules in `firestore.rules` (the included `firebase.json` maps the rules file).
5. Start the development server with `npm run dev`.

New users choose a student or teacher role during sign-up, then sign in with their email and password. Teachers can create and manage assessments; students can complete each assessment once and see per-topic feedback.

Study documents are stored as Base64 in their test document and are limited to 750 KB before encoding. Firestore's 1 MiB document limit also applies, so unusually large test content may require a smaller attachment.

The client uses Firestore security rules for role and ownership checks. For production grading that must not reveal answer keys to a browser client, move grading to a trusted server or Cloud Function.

## Useful commands

- `npm run dev` — start Vite
- `npm run lint` — run ESLint
- `npm run build` — create a production build
=======
# WebTech-Project
>>>>>>> 90a8abad59e4a1670a4f07d96d086fb6efa10b9f
