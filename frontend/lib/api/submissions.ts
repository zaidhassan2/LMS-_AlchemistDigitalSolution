import { apiFetch } from "./client";
import { signUpload, putToSignedUrl } from "./uploads";
import { Scope } from "./scope";
import { Submission } from "@/lib/types";

export async function listSubmissions(scope: Scope): Promise<Submission[]> {
  const res = await apiFetch<{ data: Submission[] }>("/submissions");
  return res.data;
}

export async function submitAssignment(
  scope: Scope,
  assignmentId: string,
  payload: {
    github_url?: string;
    file_name?: string;
    answers?: Record<string, number>;
    file?: File;
  },
  onProgress?: (pct: number) => void
): Promise<Submission> {
  if (payload.answers) {
    throw new Error("Quizzes must be submitted via submitQuizAttempt.");
  }

  // File submissions go direct to Storage (sign → upload → confirm) so the
  // ~4.5 MB serverless body limit is never hit. GitHub-only submissions keep
  // the JSON path.
  if (payload.file) {
    const sign = await signUpload({
      kind: "submission",
      file: payload.file,
      assignmentId,
    });
    if (sign.mode === "proxy") {
      // Local dev storage — legacy multipart path.
      const fd = new FormData();
      fd.append("assignment_id", assignmentId);
      if (payload.github_url) fd.append("github_url", payload.github_url);
      fd.append("file", payload.file);
      const res = await apiFetch<{ data: Submission }>("/submissions", {
        method: "POST",
        body: fd,
      });
      return res.data;
    }
    await putToSignedUrl(sign, payload.file, onProgress);
    const res = await apiFetch<{ data: Submission }>("/uploads/confirm", {
      method: "POST",
      body: JSON.stringify({
        kind: "submission",
        bucket: sign.bucket,
        path: sign.path,
        file_name: payload.file.name,
        file_size: payload.file.size,
        mime_type: payload.file.type || "application/octet-stream",
        assignment_id: assignmentId,
        github_url: payload.github_url,
      }),
    });
    return res.data;
  }

  const fd = new FormData();
  fd.append("assignment_id", assignmentId);
  if (payload.github_url) fd.append("github_url", payload.github_url);
  const res = await apiFetch<{ data: Submission }>("/submissions", {
    method: "POST",
    body: fd,
  });
  return res.data;
}

export async function gradeSubmission(
  scope: Scope,
  submissionId: string,
  score: number,
  feedback: string
): Promise<Submission> {
  const res = await apiFetch<{ data: Submission }>(
    `/submissions/${submissionId}/grade`,
    { method: "PATCH", body: JSON.stringify({ score, feedback }) }
  );
  return res.data;
}

export type QuizAttemptResult = {
  score: number;
  max_score: number;
  pass_score: number;
  passed: boolean;
  correct: Record<string, boolean>;
};

export async function submitQuizAttempt(
  scope: Scope,
  assignmentId: string,
  answers: Record<string, number>
): Promise<QuizAttemptResult> {
  const res = await apiFetch<{ data: QuizAttemptResult }>(
    `/assignments/${assignmentId}/quiz-attempt`,
    { method: "POST", body: JSON.stringify({ answers }) }
  );
  return res.data;
}

export async function submissionFileUrl(
  scope: Scope,
  submissionId: string
): Promise<string> {
  const res = await apiFetch<{ data: { url: string } }>(
    `/submissions/${submissionId}/file-url`
  );
  return res.data.url;
}
