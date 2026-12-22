"use client";

import { useState } from "react";
import axios from "axios";
import useSWR from "swr";
import { useSession } from "next-auth/react";
import { FiTrash2 } from "react-icons/fi";
import { ConfirmDialog, Empty, Notice, PageHeader, SkeletonRows, errorText, formatDate } from "../_components/ui";

type Role = "ADMIN" | "HELPER" | "CLIENT";
type User = { id: string; name: string | null; email: string; role: Role; createdAt: string };

const ROLE_LABEL: Record<Role, string> = { ADMIN: "Admin", HELPER: "Helper", CLIENT: "Client" };

export default function UsersPage() {
  const { data: session } = useSession();
  const { data, error, isLoading, mutate } = useSWR<{ data: User[] }>("/api/users");
  const [toDelete, setToDelete] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const users = data?.data ?? [];

  const changeRole = async (user: User, role: Role) => {
    setMessage("");
    try {
      await axios.patch(`/api/users/${user.id}`, { role });
      setMessage(`${user.name || user.email} is now ${ROLE_LABEL[role].toLowerCase()}.`);
      await mutate();
    } catch (err) {
      setMessage(errorText(err, "Couldn't change the role."));
    }
  };

  const remove = async () => {
    if (!toDelete) return;
    setBusy(true);
    try {
      await axios.delete(`/api/users/${toDelete.id}`);
      setMessage(`${toDelete.name || toDelete.email} removed.`);
      setToDelete(null);
      await mutate();
    } catch (err) {
      setMessage(errorText(err, "Couldn't remove the user."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Users"
        description="Accounts that have signed in. Only existing accounts can sign in, and only admins can open the dashboard."
      />

      {message && <Notice>{message}</Notice>}
      {error && <Notice tone="danger">Couldn&rsquo;t load users. Refresh to try again.</Notice>}

      <div className="d-table-wrap">
        <table className="d-table" style={{ minWidth: 560 }}>
          <thead>
            <tr>
              <th>User</th>
              <th>Role</th>
              <th>Joined</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {isLoading && <SkeletonRows cols={4} rows={2} />}
            {users.map((user) => {
              const isYou = user.email === session?.user?.email;
              const locked = user.role === "ADMIN";
              return (
                <tr key={user.id}>
                  <td>
                    <p style={{ margin: 0, fontWeight: 500 }}>
                      {user.name || "No name"} {isYou && <span className="d-badge d-badge-accent">You</span>}
                    </p>
                    <p className="d-small d-subtle" style={{ margin: 0 }}>
                      {user.email}
                    </p>
                  </td>
                  <td>
                    {locked ? (
                      <span className="d-badge">Admin</span>
                    ) : (
                      <select
                        className="d-select"
                        style={{ width: 120, height: 32 }}
                        value={user.role}
                        onChange={(e) => changeRole(user, e.target.value as Role)}
                        aria-label={`Role for ${user.email}`}
                      >
                        <option value="ADMIN">Admin</option>
                        <option value="HELPER">Helper</option>
                        <option value="CLIENT">Client</option>
                      </select>
                    )}
                  </td>
                  <td className="d-small d-muted">{formatDate(user.createdAt)}</td>
                  <td>
                    <div className="d-actions">
                      {!locked && (
                        <button
                          className="d-btn d-icon-btn d-danger"
                          aria-label={`Remove ${user.email}`}
                          title="Remove"
                          onClick={() => setToDelete(user)}
                        >
                          <FiTrash2 size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {data && users.length === 0 && <Empty title="No users" />}
      </div>

      {toDelete && (
        <ConfirmDialog
          title={`Remove ${toDelete.name || toDelete.email}?`}
          description="They won't be able to sign in again. This can't be undone."
          confirmLabel="Remove user"
          busy={busy}
          onConfirm={remove}
          onClose={() => setToDelete(null)}
        />
      )}
    </>
  );
}
