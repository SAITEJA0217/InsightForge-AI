# Firebase Production Setup — InsightForge AI

## 1. Project & Authentication Setup
1. Create a Firebase project in the Firebase Console.
2. Enable **Authentication -> Sign-in method -> Email/Password**.
3. Register a Web App and copy the public config into `NEXT_PUBLIC_FIREBASE_*` environment variables.
4. Create a Service Account (**Project Settings -> Service Accounts -> Generate new private key**) and set `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY`.

## 2. Admin Role Configuration
Admin access (`/admin`, `/api/leads`, `/api/leads/[id]`) is granted server-side via:
- `ADMIN_EMAILS` (comma-separated list of admin emails), OR
- Firebase Auth Custom Claim `{ admin: true }` set via Admin SDK:
  ```js
  await getAdminAuth().setCustomUserClaims(uid, { admin: true });
  ```

## 3. Firestore Rules (`firestore.rules` & `firebase.json`)
- `users/{userId}`: Owner read/write; admin read (`request.auth.token.admin == true`).
- `users/{userId}/chats/{chatId}`: Owner read/write only.
- `leads/{leadId}`: Owner read/create/update/delete (`resource.data.userId == request.auth.uid`); admin read/update/delete.

## 4. Safe Rule Deployment Procedure (Requires Authorization)
Do **not** deploy rules without verifying the target project:
```bash
firebase login
firebase use <your-production-project-id>
firebase deploy --only firestore:rules
```
