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
export function Profile({ accountPage = false }: { accountPage?: boolean }) {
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
    <>
      <div className="pref-row identity">
        <Avatar size={44} />
        <div>
          <strong>{name}</strong>
          <p role="status">{accountLabel[account.state]}</p>
        </div>
      </div>
      {user && account.state === "authenticated" ? (
        accountPage ? (
          <>
            <div className="pref-row">
              <div>
                GitHub · @{user.login}
                <p>Session expires {new Date(account.expires).toLocaleString()}</p>
              </div>
              <button className="pill" disabled={pending} onClick={logout}>
                Sign out
              </button>
            </div>
            <div className="pref-row">
              <div>
                Repository metadata
                <p>Review the public project summaries linked to this account.</p>
              </div>
              <Link href="/workspace/repositories" className="jump">
                Manage cloud metadata →
              </Link>
            </div>
            <div className="pref-danger">
              <h3>Danger zone</h3>
              <p>
                Deleting your account removes cloud preferences, sessions and metadata
                permanently. Local copies stay on this device.
              </p>
              {account.fresh ? (
                <Confirm
                  label="Delete account"
                  description="Permanently remove your account, sessions, settings and all cloud metadata. Browser copies will remain and become inaccessible through this account. Clear local workspace first if needed."
                  action={() => sync("delete")}
                />
              ) : (
                <p>Sign out and back in to confirm deletion within ten minutes.</p>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="pref-row">
              GitHub identity <strong>@{user.login}</strong>
            </div>
            <div className="pref-row">
              Email <strong>{user.email ?? "Email not public"}</strong>
            </div>
            <div className="pref-row">
              Joined <strong>{new Date(user.createdAt).toLocaleDateString()}</strong>
            </div>
            <h3>Preference sync</h3>
            <p>
              Save this browser’s appearance, sidebar, editor and graph settings to your account
              or replace them with your saved preferences.
            </p>
            <div className="bar">
              <button className="pill" disabled={pending} onClick={() => sync("save")}>
                Save preferences to account
              </button>
              <button className="pill" disabled={pending} onClick={() => sync("restore")}>
                Restore account preferences
              </button>
            </div>
          </>
        )
      ) : account.state === "error" ? (
        <button className="pill" onClick={refresh}>
          Retry session
        </button>
      ) : (
        account.state !== "loading" && (
          <>
            <div className="pref-row">
              <div>
                GitHub sign-in
                <p>
                  Keep your preferences across browsers and manage public repository metadata.
                </p>
              </div>
              <Link className="pill" href="/login">
                {account.state === "unavailable"
                  ? "Sign-in availability"
                  : "Sign in with GitHub"}
              </Link>
            </div>
            <div className="pref-row">
              <div>
                Local workspace
                <p>
                  Import, analyze and explore repositories without an account. Guest projects
                  stay in this browser.
                </p>
              </div>
              <Link className="jump" href="/workspace/import">
                Import repository →
              </Link>
            </div>
          </>
        )
      )}
      {notice && <p role="status">{notice}</p>}
    </>
  );
}
