import { useState } from "react";
import Link from "next/link";
import { SearchInput, Select } from "@/components/ui/fields";
import { entity } from "@/analysis/sample/repository";
import { go } from "./links";
import { Citation, Evidence, type ToolProps } from "./tools";
export default function Api({ s }: ToolProps) {
  const [q, search] = useState(""),
    [method, filter] = useState("All methods"),
    [open, toggle] = useState(true);
  const route = entity(s, "route");
  const match =
    route.name.toLowerCase().includes(q.toLowerCase()) &&
    route.name.startsWith(method === "All methods" ? "" : method);
  return (
    <div className="stack">
      <div className="bar">
        <SearchInput
          aria-label="Search endpoints"
          placeholder="Search paths…"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <Select
          value={method}
          aria-label="HTTP method"
          onChange={(e) => filter(e.target.value)}
        >
          {["All methods", "GET", "POST", "PUT", "PATCH", "DELETE"].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </Select>
      </div>
      {!match ? (
        <p>No matching endpoints in snapshot {s.revision}.</p>
      ) : (
        <>
          <button className="row" aria-expanded={open} onClick={() => toggle(!open)}>
            <span className="bar">
              <b className="text-primary">GET</b>
              <code>/portfolio</code>
            </span>
            {open ? "Hide details" : "Show details"}
          </button>
          {open && (
            <div className="split">
              <section className="box stack">
                <h2>Request chain · {s.revision}</h2>
                {["route", "controller", "auth", "summary", "model", "position"].map((x, i) => (
                  <div key={x}>
                    <h3>
                      {
                        [
                          "Registration",
                          "Controller",
                          "Session guard",
                          "Service",
                          "Data access",
                          "Inferred model",
                        ][i]
                      }{" "}
                      · {entity(s, x).name}
                    </h3>
                    <Citation s={s} id={x} />
                  </div>
                ))}
                <Link className="jump" href={go("architecture", "route", s)}>
                  Trace on architecture graph →
                </Link>
              </section>
              <aside className="box stack">
                <h2>Illustrative exchange</h2>
                <p>
                  No body. The controller reads req.session. No separate middleware is
                  registered in this sample.
                </p>
                <pre>GET /portfolio HTTP/1.1</pre>
                <p>JSON number for one unit at 1.234, after the sample service calculation</p>
                <pre>{s.revision === "A" ? "0.234" : "1.23"}</pre>
                <p>No request is sent. Database access is inferred from the ORM method.</p>
                <Evidence
                  s={s}
                  edges={s.links.filter(
                    (e) =>
                      e.type !== "IMPORTS" &&
                      ["route", "controller", "summary", "model"].includes(e.from),
                  )}
                />
              </aside>
            </div>
          )}
        </>
      )}
    </div>
  );
}
