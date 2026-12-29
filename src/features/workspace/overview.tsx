import Link from "next/link";
import { A, entity, repository, isFunction, imports } from "@/analysis/sample/repository";
import { cycles } from "@/analysis/sample/paths";
import { demoHref } from "./routes";
import { BranchBadge } from "@/components/ui/developer";
import { Network, ArrowDown } from "lucide-react";
import { go } from "./links";
export function Overview() {
  const metrics = [
    ["Files", A.files.length, "code"],
    [
      "Nonblank lines",
      A.files.reduce((n, f) => n + f.code.split("\n").filter((x) => x.trim()).length, 0),
      "code",
    ],
    ["Functions", A.symbols.filter(isFunction).length, "architecture"],
    ["Classes", A.symbols.filter((n) => n.kind === "Class").length, "code"],
    ["Imports", imports(A).length, "dependencies"],
    ["API routes", A.symbols.filter((n) => n.kind === "Route").length, "api"],
    ["Test files", A.files.filter((f) => f.test).length, "tests"],
    ["Cycles", cycles(A).length, "dependencies"],
  ] as const;
  const ranked = A.files
    .map((f) => ({
      f,
      count: imports(A).filter((e) => e.to === f.id || e.from === f.id).length,
    }))
    .sort((a, b) => b.count - a.count);
  return (
    <div className="stack">
      <div className="bar spread">
        <div>
          <h2 className="bar">
            PaperTrade <BranchBadge name={repository.branch} />
          </h2>
          <p>{repository.description}</p>
        </div>
        <Link className="jump" href={demoHref("impact") + "?compare=1"}>
          Compare A → B
        </Link>
      </div>
      <div data-tour="overview" className="metrics">
        {metrics.map(([label, num, id]) => (
          <Link key={label} href={demoHref(id)}>
            <strong>{num}</strong>
            {label}
          </Link>
        ))}
      </div>
      <div className="split">
        <section className="stack">
          <div className="box">
            <h2>Most connected modules</h2>
            <p>Incoming and outgoing internal imports</p>
            {ranked.slice(0, 4).map(({ f, count }) => (
              <Link key={f.id} className="row" href={go("dependencies", f.id)}>
                <code>{f.path}</code>
                <b>{count}</b>
              </Link>
            ))}
          </div>
          <div className="box" data-tour="structure">
            <h2>Source structure</h2>
            {Array.from(new Set(A.files.map((f) => f.language))).map((l) => (
              <div key={l} className="row">
                {l}
                <b>{A.files.filter((f) => f.language === l).length} files</b>
              </div>
            ))}
            <div className="bar mt-4">
              {Array.from(
                new Set(A.files.map((f) => f.path.split("/").slice(0, -1).join("/"))),
              ).map((d) => (
                <Link
                  key={d}
                  className="jump"
                  href={go("code", A.files.find((f) => f.path.startsWith(d + "/"))!.id)}
                >
                  {d}/
                </Link>
              ))}
            </div>
          </div>
        </section>
        <section className="stack">
          <div className="box map-mini">
            <h2 className="bar">
              <Network size={17} />
              Request path
            </h2>
            <p>Entry points · first step inferred</p>
            {["ui", "route", "controller", "summary", "value"].map((id, i) => (
              <div key={id}>
                {!!i && <ArrowDown size={16} />}
                <Link className="pill" href={go("architecture", id)}>
                  {entity(A, id).name}
                </Link>
              </div>
            ))}
            <Link href={demoHref("architecture")} className="jump">
              Open architecture →
            </Link>
          </div>
          <Link href={demoHref("dependencies")} className="box jump">
            {A.diagnostics.length} unresolved sites · Inspect evidence →
          </Link>
        </section>
      </div>
    </div>
  );
}
