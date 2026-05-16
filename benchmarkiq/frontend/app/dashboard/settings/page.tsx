// frontend/app/dashboard/settings/page.tsx
"use client";

import { useState } from "react";
import { useAuthSession } from "@/lib/session";
import { Settings, User, Sliders, AlertTriangle } from "lucide-react";

export default function SettingsPage() {
  const { userName, session } = useAuthSession();
  const [defaults, setDefaults] = useState({
    temperature: 0.7,
    maxTokens: 512,
  });
  const [saved, setSaved] = useState(false);
  const [showDanger, setShowDanger] = useState(false);

  const handleSaveDefaults = () => {
    // Persist to localStorage for now (backend endpoint in future)
    localStorage.setItem("benchmarkiq-defaults", JSON.stringify(defaults));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="max-w-2xl space-y-8 animate-fade-in">
      <h1 className="text-2xl font-bold">Settings</h1>

      {/* ── Profile ── */}
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex items-center gap-3 mb-6">
          <User className="w-5 h-5 text-accent-indigo" />
          <h2 className="text-lg font-semibold">Profile</h2>
        </div>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-muted mb-1">Display Name</label>
            <input
              type="text"
              defaultValue={userName}
              className="w-full px-4 py-3 bg-surface border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent-indigo transition-all"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-muted mb-1">Email</label>
            <input
              type="email"
              value={session?.user?.email || ""}
              readOnly
              className="w-full px-4 py-3 bg-surface border border-border rounded-lg text-sm text-muted cursor-not-allowed"
            />
            <p className="text-xs text-muted-foreground mt-1">Email cannot be changed</p>
          </div>
        </div>
      </div>

      {/* ── Default Config ── */}
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex items-center gap-3 mb-6">
          <Sliders className="w-5 h-5 text-accent-emerald" />
          <h2 className="text-lg font-semibold">Default Config</h2>
        </div>
        <div className="space-y-5">
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium">Temperature</label>
              <span className="text-sm font-mono text-accent-indigo">
                {defaults.temperature.toFixed(1)}
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={defaults.temperature}
              onChange={(e) =>
                setDefaults({ ...defaults, temperature: parseFloat(e.target.value) })
              }
              className="w-full h-2 bg-surface rounded-full appearance-none cursor-pointer accent-accent-indigo"
            />
          </div>
          <div>
            <label className="text-sm font-medium block mb-2">Max Tokens</label>
            <input
              type="number"
              min={50}
              max={2000}
              value={defaults.maxTokens}
              onChange={(e) =>
                setDefaults({ ...defaults, maxTokens: parseInt(e.target.value, 10) || 512 })
              }
              className="w-full px-4 py-3 bg-surface border border-border rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-accent-indigo transition-all"
            />
          </div>
          <button
            onClick={handleSaveDefaults}
            className="px-5 py-2.5 bg-accent-indigo hover:bg-accent-indigo-hover text-white rounded-lg text-sm font-medium transition-colors cursor-pointer"
          >
            {saved ? "✓ Saved!" : "Save Defaults"}
          </button>
        </div>
      </div>

      {/* ── Danger Zone ── */}
      <div className="bg-card border border-accent-rose/20 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <AlertTriangle className="w-5 h-5 text-accent-rose" />
          <h2 className="text-lg font-semibold text-accent-rose">Danger Zone</h2>
        </div>
        <p className="text-sm text-muted mb-4">
          This action will permanently delete all your benchmark runs and results.
        </p>
        {!showDanger ? (
          <button
            onClick={() => setShowDanger(true)}
            className="px-4 py-2 border border-accent-rose/30 text-accent-rose rounded-lg text-sm hover:bg-accent-rose-muted transition-colors cursor-pointer"
          >
            Delete all my benchmark history
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                // Would call DELETE /api/users/me/data in production
                alert("This would delete all data. Not implemented in demo.");
                setShowDanger(false);
              }}
              className="px-4 py-2 bg-accent-rose text-white rounded-lg text-sm font-medium hover:bg-accent-rose/80 transition-colors cursor-pointer"
            >
              Yes, delete everything
            </button>
            <button
              onClick={() => setShowDanger(false)}
              className="px-4 py-2 bg-card border border-border rounded-lg text-sm text-muted hover:text-foreground transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
