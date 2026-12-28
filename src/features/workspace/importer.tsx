"use client";
import type { Pair } from "@/analysis/revisions";
import { useRevisionJob } from "./revision-job";

import { useAccount } from "@/features/account";
import { useRef, useState } from "react";
import { FolderGit2, Upload, FileArchive, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/fields";
import { PageHeader, DemoLink } from "./common";
import { globalPages } from "./routes";
import { repository, A } from "@/analysis/sample/repository";
import { Inspect } from "./inspect";
import type { Project } from "@/ingestion/analyze";
import { Intake } from "./intake";
import { githubError, zipError } from "./validation";
export function ImportPage() {
  const [pair, showPair] = useState<Pair>(),
    [pr, enter] = useState("");
  const job = useRevisionJob();
  const checking = useAccount().account.state === "loading";
  const [tab, choose] = useState(0),
    [url, setUrl] = useState(""),
    [branch, setBranch] = useState(""),
    [file, setFile] = useState<File>(),
    [drag, setDrag] = useState(false);

  const [opened, open] = useState<Project & { memory?: boolean }>();
  const input = useRef<HTMLInputElement>(null);
  const error =
    tab === 0 && url ? githubError(url, branch) : tab === 1 && file ? zipError(file) : "";
  if (pair)
    return (
      <Inspect
        project={pair.head.project}
        initialVersion={pair.head.r}
        pair={pair}
        saved={false}
        close={() => showPair(undefined)}
      />
    );
  if (opened)
    return (
      <Inspect
        auto
        saved={!opened.memory}
        project={opened}
        returnToPage={opened.memory ? undefined : () => open(undefined)}
        returnLabel={opened.memory ? "import" : "repositories"}
        close={() => {
          if (!opened.memory) return location.assign(globalPages.repositories.href);
          if (window.confirm("Close this unsaved project? You’ll need to import it again."))
            open(undefined);
        }}
      />
    );
  return (
    <div className="ws-page lab">
      <PageHeader
        page={globalPages.import}
        description="Check a repository address or archive, or open the bundled demo."
      />
      {checking && <p>Checking workspace identity…</p>}
      <div className="split">
        <section className="box stack">
          <div className="seg">
            {["GitHub repository", "Upload ZIP", "Explore demo", "Pull request"].map((t, i) => (
              <button
                key={t}
                aria-pressed={tab === i}
                disabled={job.busy}
                onClick={() => choose(i)}
              >
                {t}
              </button>
            ))}
          </div>
          {tab === 3 ? (
            <>
              <h2>Public pull request</h2>
              <Input
                aria-label="Pull request URL"
                value={pr}
                disabled={job.busy}
                placeholder="https://github.com/owner/repo/pull/123"
                onChange={(e) => enter(e.target.value)}
              />
              <p>Read-only GitHub access. Two public revisions are analyzed in memory.</p>
              {job.busy ? (
                <Button onClick={job.cancel}>Cancel</Button>
              ) : (
                <Button
                  disabled={!pr || checking}
                  onClick={() =>
                    job.start({ kind: "pull", url: pr }, (data) => {
                      if (data.kind === "pull") showPair(data.pair);
                    })
                  }
                >
                  Analyze pull request
                </Button>
              )}
              <p role="status">{job.message}</p>
            </>
          ) : tab === 0 ? (
            <>
              <h2 className="bar">
                <FolderGit2 size={18} />
                Public GitHub repository
              </h2>
              <Field id="url" label="Repository URL">
                <div className="bar">
                  <Input
                    id="url"
                    disabled={checking}
                    autoComplete="off"
                    placeholder="https://github.com/…"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                  />
                  <Button variant="outline" onClick={() => setUrl("")}>
                    Clear
                  </Button>
                </div>
              </Field>
              <Field id="branch" label="Branch or revision (optional)">
                <Input
                  id="branch"
                  disabled={checking}
                  list="branches"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                />
                <datalist id="branches">
                  <option>main</option>
                  <option>master</option>
                </datalist>
              </Field>
            </>
          ) : tab === 1 ? (
            <>
              <div
                className="drop"
                data-drag={drag}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDrag(true);
                }}
                onDragLeave={() => setDrag(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDrag(false);
                  if (!checking) setFile(e.dataTransfer.files[0]);
                }}
              >
                <Upload size={24} />
                <h2>Drop a ZIP here</h2>
                <p>Up to 25 MB compressed</p>
                <input
                  ref={input}
                  type="file"
                  disabled={checking}
                  aria-label="Select archive"
                  hidden
                  accept=".zip"
                  onChange={(e) => {
                    setFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <Button
                  disabled={checking}
                  variant="outline"
                  onClick={() => input.current?.click()}
                >
                  Browse files
                </Button>
              </div>
              {file && (
                <div className="bar">
                  <FileArchive size={16} />
                  {file.name} · {file.size.toLocaleString()} bytes
                  <Button onClick={() => setFile(undefined)} variant="outline">
                    Remove
                  </Button>
                </div>
              )}
            </>
          ) : (
            <>
              <h2>PaperTrade · Demo</h2>
              <p>{repository.description}</p>
              <p>{A.files.length} files · TypeScript and TSX · Vitest examples</p>
              <DemoLink />
            </>
          )}
          {tab < 2 && (
            <>
              <p role="status" className={error ? "text-destructive" : "text-primary"}>
                {error ||
                  ((tab === 0 ? url : file)
                    ? "Format accepted locally. Contents and access are unverified."
                    : "")}
              </p>
              <p className="privacy-note">
                <ShieldCheck size={17} />
                ZIP files stay in this browser. Preview contacts GitHub directly. Save only on a
                trusted device.
              </p>
              {!error && (tab === 0 ? url : file) && (
                <Intake
                  open={open}
                  key={tab + url + branch + file?.name + file?.lastModified}
                  url={url}
                  branch={branch}
                  select={setBranch}
                  file={tab === 1 ? file : undefined}
                />
              )}
            </>
          )}
        </section>
        <aside className="stack">
          <section className="box">
            <h2>Import stages</h2>
            <ol className="steps">
              {[
                "Prepare repository",
                "Scan files",
                "Detect languages and frameworks",
                "Calculate statistics",
                "Review and save locally",
              ].map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ol>
            <p>
              Browser processing limits expansion to 50 MB, 500 source files and 500 KB per
              file.
            </p>
          </section>
          {tab !== 2 && <DemoLink />}
        </aside>
      </div>
    </div>
  );
}
