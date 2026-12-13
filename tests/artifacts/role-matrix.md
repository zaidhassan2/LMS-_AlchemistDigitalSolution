| # | Method | Path | Intended roles | noauth | invalid | expired | admin | instructor | student | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | GET | `/health` | public | 200 | 200 | 200 | 200 | 200 | 200 | PASS |
| 2 | GET | `/auth/me` | any auth | 401 | 401 | 401 | 200 | 200 | 200 | PASS |
| 3 | POST | `/auth/register` | public | 400 | 400 | 400 | 400 | 400 | 400 | PASS |
| 4 | POST | `/auth/register-student` | admin | 401 | 401 | 401 | 400 | 403 | 403 | PASS |
| 5 | POST | `/auth/register-instructor` | admin | 401 | 401 | 401 | 400 | 403 | 403 | PASS |
| 6 | GET | `/students` | any auth | 401 | 401 | 401 | 200 | 200 | 200 | PASS |
| 7 | GET | `/profiles` | any auth | 401 | 401 | 401 | 200 | 200 | 200 | PASS |
| 8 | PATCH | `/profile` | any auth | 401 | 401 | 401 | 400 | 400 | 400 | PASS |
| 9 | GET | `/batches` | any auth | 401 | 401 | 401 | 200 | 200 | 200 | PASS |
| 10 | POST | `/batches` | admin | 401 | 401 | 401 | 400 | 403 | 403 | PASS |
| 11 | GET | `/batches/:batchId/roster` | any auth | 401 | 401 | 401 | 200 | 200 | 200 | PASS |
| 12 | GET | `/enrollments` | any auth | 401 | 401 | 401 | 200 | 200 | 200 | PASS |
| 13 | GET | `/schedule` | any auth | 401 | 401 | 401 | 200 | 200 | 200 | PASS |
| 14 | POST | `/batches/:batchId/roster` | admin | 401 | 401 | 401 | 400 | 403 | 403 | PASS |
| 15 | DELETE | `/batches/:batchId/roster/:studentId` | admin | 401 | 401 | 401 | 404 | 403 | 403 | PASS |
| 16 | GET | `/batches/:batchId/attendance` | any auth | 401 | 401 | 401 | 200 | 200 | 200 | PASS |
| 17 | PUT | `/batches/:batchId/attendance` | admin, instructor | 401 | 401 | 401 | 400 | 400 | 403 | PASS |
| 18 | GET | `/payments` | admin, student | 401 | 401 | 401 | 200 | 403 | 200 | PASS |
| 19 | POST | `/payments/record` | admin | 401 | 401 | 401 | 400 | 403 | 403 | PASS |
| 20 | GET | `/payments/:id/receipt.pdf` | admin, student | 401 | 401 | 401 | 200 | 403 | 200 | PASS |
| 21 | GET | `/courses` | any auth | 401 | 401 | 401 | 200 | 200 | 200 | PASS |
| 22 | GET | `/courses/picker` | any auth | 401 | 401 | 401 | 200 | 200 | 200 | PASS |
| 23 | POST | `/courses` | admin, instructor | 401 | 401 | 401 | 400 | 400 | 403 | PASS |
| 24 | GET | `/courses/:courseId` | any auth | 401 | 401 | 401 | 200 | 200 | 200 | PASS |
| 25 | PATCH | `/courses/:courseId` | admin, instructor | 401 | 401 | 401 | 400 | 400 | 403 | PASS |
| 26 | POST | `/courses/:courseId/toggle-status` | admin, instructor | 401 | 401 | 401 | 404 | 404 | 403 | PASS |
| 27 | POST | `/courses/:courseId/instructor` | admin | 401 | 401 | 401 | 400 | 403 | 403 | PASS |
| 28 | POST | `/courses/:courseId/thumbnail` | admin, instructor | 401 | 401 | 401 | 400 | 400 | 403 | PASS |
| 29 | GET | `/modules` | any auth | 401 | 401 | 401 | 200 | 200 | 200 | PASS |
| 30 | POST | `/modules` | admin, instructor | 401 | 401 | 401 | 400 | 400 | 403 | PASS |
| 31 | PATCH | `/modules/:moduleId` | admin, instructor | 401 | 401 | 401 | 400 | 400 | 403 | PASS |
| 32 | DELETE | `/modules/:moduleId` | admin, instructor | 401 | 401 | 401 | 404 | 404 | 403 | PASS |
| 33 | PATCH | `/courses/:courseId/modules/reorder` | admin, instructor | 401 | 401 | 401 | 400 | 400 | 403 | PASS |
| 34 | GET | `/lessons` | any auth | 401 | 401 | 401 | 200 | 200 | 200 | PASS |
| 35 | GET | `/courses/:courseId/lessons` | any auth | 401 | 401 | 401 | 200 | 200 | 200 | PASS |
| 36 | POST | `/lessons` | admin, instructor | 401 | 401 | 401 | 400 | 400 | 403 | PASS |
| 37 | GET | `/lessons/:lessonId` | any auth | 401 | 401 | 401 | 200 | 200 | 200 | PASS |
| 38 | PATCH | `/lessons/:lessonId` | admin, instructor | 401 | 401 | 401 | 404 | 404 | 403 | PASS |
| 39 | DELETE | `/lessons/:lessonId` | admin, instructor | 401 | 401 | 401 | 404 | 404 | 403 | PASS |
| 40 | PATCH | `/courses/:courseId/lessons/reorder` | admin, instructor | 401 | 401 | 401 | 400 | 400 | 403 | PASS |
| 41 | POST | `/lessons/:lessonId/video` | admin, instructor | 401 | 401 | 401 | 400 | 400 | 403 | PASS |
| 42 | POST | `/lessons/:lessonId/resources` | admin, instructor | 401 | 401 | 401 | 404 | 404 | 403 | PASS |
| 43 | DELETE | `/lessons/:lessonId/resources/:resourceId` | admin, instructor | 401 | 401 | 401 | 404 | 404 | 403 | PASS |
| 44 | GET | `/lessons/:lessonId/video-url` | any auth | 401 | 401 | 401 | 400 | 400 | 400 | PASS |
| 45 | GET | `/lessons/:lessonId/resources/:resourceId/url` | any auth | 401 | 401 | 401 | 404 | 404 | 404 | PASS |
| 46 | GET | `/progress` | any auth | 401 | 401 | 401 | 200 | 200 | 200 | PASS |
| 47 | POST | `/progress/lessons/:lessonId/complete` | student | 401 | 401 | 401 | 403 | 403 | 404 | PASS |
| 48 | GET | `/assignments` | any auth | 401 | 401 | 401 | 200 | 200 | 200 | PASS |
| 49 | POST | `/assignments` | admin, instructor | 401 | 401 | 401 | 400 | 400 | 403 | PASS |
| 50 | DELETE | `/assignments/:assignmentId` | admin, instructor | 401 | 401 | 401 | 404 | 404 | 403 | PASS |
| 51 | GET | `/assignments/:assignmentId/questions` | any auth | 401 | 401 | 401 | 400 | 400 | 400 | PASS |
| 52 | POST | `/assignments/:assignmentId/quiz-attempt` | student | 401 | 401 | 401 | 403 | 403 | 400 | PASS |
| 53 | GET | `/submissions` | any auth | 401 | 401 | 401 | 200 | 200 | 200 | PASS |
| 54 | POST | `/submissions` | student | 401 | 401 | 401 | 403 | 403 | 400 | PASS |
| 55 | PATCH | `/submissions/:submissionId/grade` | admin, instructor | 401 | 401 | 401 | 400 | 400 | 403 | PASS |
| 56 | GET | `/submissions/:submissionId/file-url` | any auth | 401 | 401 | 401 | 404 | 404 | 404 | PASS |
| 57 | GET | `/certificates/me` | any auth | 401 | 401 | 401 | 200 | 200 | 200 | PASS |
| 58 | GET | `/certificates/:certificateId.pdf` | any auth | 401 | 401 | 401 | 200 | 200 | 200 | PASS |
| 59 | GET | `/public/verify/:certificateId` | public | 200 | 200 | 200 | 200 | 200 | 200 | PASS |
| 60 | GET | `/public/catalog` | public | 200 | 200 | 200 | 200 | 200 | 200 | PASS |
| 61 | POST | `/conversations` | any auth | 401 | 401 | 401 | 400 | 400 | 400 | PASS |
| 62 | GET | `/conversations` | any auth | 401 | 401 | 401 | 200 | 200 | 200 | PASS |
| 63 | GET | `/message-peers` | any auth | 401 | 401 | 401 | 200 | 200 | 200 | PASS |
| 64 | GET | `/conversations/:conversationId/messages` | any auth | 401 | 401 | 401 | 403 | 200 | 200 | PASS |
| 65 | POST | `/conversations/:conversationId/messages` | any auth | 401 | 401 | 401 | 400 | 400 | 400 | PASS |
| 66 | POST | `/conversations/:conversationId/read` | any auth | 401 | 401 | 401 | 403 | 200 | 200 | PASS |
| 67 | GET | `/announcements` | any auth | 401 | 401 | 401 | 200 | 200 | 200 | PASS |
| 68 | POST | `/announcements` | admin, instructor | 401 | 401 | 401 | 400 | 400 | 403 | PASS |
| 69 | POST | `/announcements/:announcementId/read` | any auth | 401 | 401 | 401 | 404 | 404 | 404 | PASS |
| 70 | GET | `/announcements/unread-count` | any auth | 401 | 401 | 401 | 200 | 200 | 200 | PASS |
| 71 | GET | `/notifications/unread` | any auth | 401 | 401 | 401 | 200 | 200 | 200 | PASS |
| 72 | GET | `/analytics/admin` | admin | 401 | 401 | 401 | 200 | 403 | 403 | PASS |
| 73 | GET | `/analytics/instructor` | instructor, admin | 401 | 401 | 401 | 200 | 200 | 403 | PASS |
