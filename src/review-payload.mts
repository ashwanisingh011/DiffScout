type PullRequest = { number: number; headSha: string };

type ChangedFile = {
  filename: string;
  patch?: string | null;
  addedLines: number[];
};

export function buildReviewPayload(
  pr: PullRequest,
  changedFiles: ChangedFile[],
  maxPatchBytes = 4096,
) {
  const files = [];
  const skipped = [];
  let patchBytes = 0;

  for (const { filename, patch, addedLines } of changedFiles) {
    if (!patch) {
      skipped.push({ filename, reason: "no-text-patch" });
      continue;
    }

    if (!filename.endsWith(".ts")) {
      skipped.push({ filename, reason: "unsupported-file" });
      continue;
    }

    const bytes = Buffer.byteLength(patch, "utf8");
    if (patchBytes + bytes > maxPatchBytes) {
      skipped.push({ filename, reason: "patch-budget-exceeded" });
      continue;
    }

    files.push({ filename, patch, addedLines });
    patchBytes += bytes;
  }

  return { ...pr, files, skipped, patchBytes };
}