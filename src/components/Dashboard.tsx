"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Status = "SAVED" | "APPLIED" | "INTERVIEWING" | "OFFERED" | "REJECTED" | "WITHDRAWN";

type JobApplication = {
  id: number;
  companyName: string;
  jobTitle: string;
  jobUrl: string | null;
  location: string | null;
  status: Status;
  notes: string | null;
};

const STATUSES: Status[] = ["SAVED", "APPLIED", "INTERVIEWING", "OFFERED", "REJECTED", "WITHDRAWN"];

export default function Dashboard({ userEmail }: { userEmail: string }) {
  const router = useRouter();
  const [apps, setApps] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [companyName, setCompanyName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [location, setLocation] = useState("");
  const [status, setStatus] = useState<Status>("APPLIED");
  const [error, setError] = useState("");
  const [jobUrl, setJobUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [filter, setFilter] = useState<"ALL" | Status>("ALL");
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editNotes, setEditNotes] = useState("");

  async function loadApps() {
    setLoading(true);
    const res = await fetch("/api/applications");
    const data = await res.json();
    if (res.ok) setApps(data.applications ?? []);
    setLoading(false);
  }

  useEffect(() => {
    loadApps();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ companyName, jobTitle, jobUrl, location, status, notes }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not add application");
      return;
    }
    setCompanyName("");
    setJobTitle("");
    setLocation("");
    setJobUrl("");
    setNotes("");
    setApps((prev) => [data.application, ...prev]);
  }

  async function handleStatusChange(id: number, newStatus: Status) {
    const res = await fetch(`/api/applications/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    if (res.ok) {
      setApps((prev) => prev.map((a) => (a.id === id ? { ...a, status: newStatus } : a)));
    }
  }

  async function handleDelete(id: number) {
    // TODO: Call fetch(`/api/applications/${id}`, { method: "DELETE" })
    const res = await fetch(`/api/applications/${id}`, { method: "DELETE" });
    if (res.ok) {
      setApps((prev) => prev.filter((a) => a.id !== id));
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function handleSaveNotes(id: number) {
    // TODO: Send { notes: editNotes } in the body
    const res = await fetch(`/api/applications/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes: editNotes }), // <-- replace "" with editNotes
    });
    if (res.ok) {
      setApps((prev) => prev.map((a) => (a.id === id ? { ...a, notes: editNotes } : a)));
      setEditingId(null);
    }
  }

  function handleExportCsv() {
    const header = ["Company", "Role", "Location", "Status", "URL", "Notes"];
    const rows = visibleApps.map((a) =>
      [a.companyName, a.jobTitle, a.location ?? "", a.status, a.jobUrl ?? "", a.notes ?? ""]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",")
    );
    const csv = [header.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "job-applications.csv";
    link.click();
    URL.revokeObjectURL(url);
  }
  
  const q = search.trim().toLowerCase();
  const visibleApps = apps.filter((a) => {
    const matchesStatus = filter === "ALL" || a.status === filter;
    const matchesQuery =
      !q ||
      a.companyName.toLowerCase().includes(q) ||
      a.jobTitle.toLowerCase().includes(q) ||
      (a.location ?? "").toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (  
    <main className="min-h-screen bg-zinc-50 text-zinc-900 py-10 px-4">
      <div className="mx-auto max-w-4xl space-y-8">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">2027 Job Tracker</h1>
            <p className="text-sm text-zinc-500">Signed in as {userEmail}</p>
          </div>
          
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-zinc-200 px-3 py-1 text-xs font-medium">
                {apps.length} {apps.length === 1 ? "application" : "applications"}
            </span>
            <button
              onClick={handleLogout}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
              >
                Sign Out
              </button>
          </div>
        </header>

        {/* Add New Job Form */}
        <form onSubmit={handleAdd} className="rounded-xl bg-white p-6 shadow-sm border border-zinc-200 space-y-4">
          <h2 className="font-semibold text-zinc-800">Add Application</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Company (e.g. Paystack)"
              className="rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
            <input
              required
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="Role (e.g. Junior Software Engineer)"
              className="rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location (e.g. Lagos / Remote)"
              className="rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as Status)}
              className="rounded-lg border border-zinc-300 px-3 py-2 text-sm bg-white"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <input
               type="url"
               value={jobUrl}
               onChange={(e) => setJobUrl(e.target.value)}
               placeholder="Job URL (https://...)"
               className="rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
            <input
               value={notes}
               onChange={(e) => setNotes(e.target.value)}
               placeholder="Notes (e.g. Referral from..."
               className="rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
          >
            Add Job
          </button>
        </form>

      {/* Summary Stats */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total", value: apps.length },
          { label: "Applied", value: apps.filter((a) => a.status ==="APPLIED").length },
          { label: "Interviewing", value: apps.filter((a) => a.status === "INTERVIEWING").length },
          { label: "Offered", value: apps.filter((a) => a.status === "OFFERED").length },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl bg-white p-4 border border-zinc-200 shadow-sm">
            <p className="text-xs text-zinc-500">{stat.label}</p>
            <p className="mt-1 text-2xl font-bold text-zinc-900">{stat.value}</p>
          </div>
        ))}
      </section>  
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by company, role, or location..."
          className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"  
        />
        <button
          onClick={handleExportCsv}
          disabled={visibleApps.length === 0}
          className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
          >
            Export CSV
        </button>
      </div>
      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(["ALL", ...STATUSES] as const).map((tab) => (
          <button
           key={tab}
           onClick={() => setFilter(tab)}
           className={`rounded-full px-3 py-1 text-xs font-medium border ${
            filter === tab
              ? "bg-zinc-900 text-white border-zinc-900"
              : "bg-white text-zinc-700 border-zinc-300 hover:bg-zinc-100"
           }`}
          >
            {tab}
          </button>
        ))}
      </div>

        {/* Applications List */}
        <section className="space-y-3">
          {loading ? (
            <p className="text-sm text-zinc-500">Loading applications...</p>
          ) : visibleApps.length === 0 ? (
            <p className="text-sm text-zinc-500">No applications yet. Add your first one above!</p>
          ) : (
            visibleApps.map((app) => (
              <div
                key={app.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl bg-white p-5 shadow-sm border border-zinc-200"
              >
                <div>
                  <h3 className="font-semibold text-zinc-900">{app.jobTitle}</h3>
                  <p className="text-sm text-zinc-600">
                    {app.companyName} {app.location ? `• ${app.location}` : ""}
                  </p>
                  {app.notes && <p className="mt-1 text-xs text-zinc-500">{app.notes}</p>}
                  {editingId === app.id ? (
                    <div className="mt-2 flex gap-2">
                      <input
                        value={editNotes}
                        onChange={(e) => setEditNotes(e.target.value)}
                        placeholder="Update notes..."
                        className="rounded border border-zinc-300 px-2 py-1 text-xs flex-1 text-zinc-900"
                      />
                      <button
                        onClick={() => handleSaveNotes(app.id)}
                        className="rounded bg-zinc-900 px-2.5 py-1 text-xs text-white"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="rounded border border-zinc-300 px-2 py-1 text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        setEditingId(app.id);
                        setEditNotes(app.notes ?? "");
                      }}
                      className="mt-1 mr-3 inline-block text-xs text-zinc-500 hover:text-zinc-900 underline"
                    >
                      {app.notes ? "Edit notes" : "+ Add notes"}
                    </button>
                  )}
                  {app.jobUrl && (
                    <a
                      href={app.jobUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-block text-xs font-medium text-blue-600 hover:underline"
                    >
                      View Posting ↗
                    </a>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={app.status}
                    onChange={(e) => handleStatusChange(app.id, e.target.value as Status)}
                    className="rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs font-medium bg-white"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <button
                    onClick={() => handleDelete(app.id)}
                    className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      </div>
    </main>
  );
}