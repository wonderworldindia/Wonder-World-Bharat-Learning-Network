# Firebase Integration Guide (Wonder World Class 10 Science)

1. Open [Firebase Console](https://console.firebase.google.com/) and select your existing project.
2. Go to **Project Settings** -> **Your apps** -> **Add app** -> **Web (`</>`)**.
3. Copy your `firebaseConfig` object (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`).
4. Enable **Authentication** (Email/Password or Google Sign-In) and **Cloud Firestore** in your Firebase Console.
5. Paste the `firebaseConfig` snippet into `wonder_world_class10.html` whenever you want to restrict access to selected students.
