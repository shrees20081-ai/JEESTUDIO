# JEESTUDIO Student Locker Firestore Security Specification

## 1. Data Invariants
1. `users/{userId}` can only be read, created, or updated by the authenticated student whose `request.auth.uid == userId`. Listing and deleting profiles are denied. No plaintext password is ever stored in Firestore; password credentials live strictly in Firebase Auth.
2. `mobileNumber`, `studentClass` (`11th`, `12th`, `12th +`), `city`, `authProvider`, `passwordConfigured`, and `profileCompleted` are strictly type-, enum-, regex-, and length-validated in `isValidUserProfile`.
3. `users/{userId}/downloads/{downloadId}` and `users/{userId}/bookmarks/{bookmarkId}` require an existing parent `users/{userId}` document, bind `userId == request.auth.uid`, enforce `request.time` timestamps, and reject shadow keys or invalid `materialType` / `subject` / `examTrack` enums.
4. `material_requests/{requestId}` requires authentication, enforces `userId == request.auth.uid`, validates field lengths and enums, and disallows updates/deletes after submission.

## 2. Adversarial Test Vectors ("Dirty Dozen")
1. Unauthenticated read on `/users/student_a` -> `PERMISSION_DENIED`.
2. Cross-student read on `/users/student_b/bookmarks/bm_1` -> `PERMISSION_DENIED`.
3. Blanket query on `/users` -> `PERMISSION_DENIED`.
4. Shadow field injection (`isPremium: true` or `password: "secret"`) on `/users/student_a` -> `PERMISSION_DENIED`.
5. Invalid `studentClass: "10th"` or malformed `mobileNumber` on `/users/student_a` -> `PERMISSION_DENIED`.
6. Altering immutable `uid` or `createdAt` on profile update -> `PERMISSION_DENIED`.
7. Creating bookmark without parent `/users/{uid}` document -> `PERMISSION_DENIED`.
8. Spoofing `userId` inside `downloads` or `bookmarks` -> `PERMISSION_DENIED`.
9. Backdating `downloadedAt` or `savedAt` != `request.time` -> `PERMISSION_DENIED`.
10. Over-length or slash-containing document ID -> `PERMISSION_DENIED`.
11. Invalid `subject: "Biology"` enum in download or bookmark -> `PERMISSION_DENIED`.
12. Cross-student scraping on `/material_requests` without `where('userId', '==', uid)` -> `PERMISSION_DENIED`.
