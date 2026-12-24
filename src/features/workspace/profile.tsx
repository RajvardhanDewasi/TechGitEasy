"use client";
import { useState } from "react";
import Link from "next/link";
import { z } from "zod";
import { useTheme } from "next-themes";
import { accountLabel, useAccount, Avatar, sessionChanged } from "@/features/account";
import { preferences } from "@/lib/metadata";
import { Confirm } from "./device";
import { cloud, cloudMessage } from "./cloud";
import { useCollapsed, toggleCollapsed } from "./preferences";
import { useOptions, saveOptions } from "./options";
export function Profile() {
  const { user, account, logout, refresh, name } = useAccount();
  const { theme, setTheme } = useTheme();
  const options = useOptions(),
    collapsed = useCollapsed();
  const [notice, tell] = useState("");
  const [pending, wait] = useState(false);
  async function sync(action: "save" | "restore" | "delete") {
    if (!user || pending) return;
    wait(true);
    tell("");
    try {
      if (action === "delete") {
        await cloud(user.id, "account", "DELETE", { confirm: true });
        sessionChanged();
        location.replace("/workspace");
        return;
      }
      if (action === "save") {
        const values = preferences.parse({
          ...options,
          collapsed,
          appearance: theme ?? "dark",
        });
        await cloud(user.id, "profile/preferences", "PATCH", values);
        tell("Preferences saved to your account.");
      } else {
        const { preferences: values } = z
          .object({ preferences: preferences.nullable() })
          .parse(await cloud(user.id, "profile"));
        if (!values) {
          tell("No saved preferences yet.");
          return;
        }
        const { appearance, collapsed: rail, ...tools } = values;
        saveOptions(tools);
        setTheme(appearance);
        if (collapsed !== rail) toggleCollapsed();
        tell("Account preferences applied to this browser.");
      }
    } catch (e) {
      tell(cloudMessage(e));
    } finally {
      wait(false);
    }
  }
  return (
    <section className="ws-setting">
      <h2>Account</h2>
      <div className="stack">
        <div className="bar">
          <Avatar size={36} />
          <div>
            <strong>{name}</strong>
            <p role="status">{accountLabel[account.state]}</p>
          </div>
        </div>
        {user && account.state === "authenticated" ? (
          <>
            <p>
              GitHub · @{user.login} · {user.email ?? "Email not public"}
            </p>
            <p>
              Joined {new Date(user.createdAt).toLocaleDateString()} · Session expires{" "}
              {new Date(account.expires).toLocaleString()}
            </p>
            <div className="bar">
              <Link href="/workspace/repositories" className="jump">
                Manage cloud metadata →
              </Link>
              <button className="pill" onClick={logout}>
                Sign out
              </button>
            </div>
            <p>
              Browser settings apply until you restore them. Saving replaces your account’s
              theme, sidebar, editor, graph, density and motion preferences.
            </p>
            <div className="bar">
              <button className="pill" disabled={pending} onClick={() => sync("save")}>
                Save preferences to account
              </button>
              <button className="pill" disabled={pending} onClick={() => sync("restore")}>
                Restore account preferences
              </button>
            </div>
            {account.fresh ? (
              <Confirm
                label="Delete account"
                description="Permanently remove your account, sessions, settings and all cloud metadata. Browser copies will remain and become inaccessible through this account. Clear local workspace first if needed."
                action={() => sync("delete")}
              />
            ) : (
              <p>Sign out, sign back in and confirm deletion within ten minutes.</p>
            )}
            <p role="status">{notice}</p>
          </>
        ) : account.state === "error" ? (
          <button className="pill" onClick={refresh}>
            Retry session
          </button>
        ) : (
          account.state !== "loading" && (
            <Link className="jump" href="/login">
              {account.state === "unavailable" ? "Sign-in availability" : "Sign in with GitHub"}{" "}
              →
            </Link>
          )
        )}
      </div>
    </section>
  );
}
