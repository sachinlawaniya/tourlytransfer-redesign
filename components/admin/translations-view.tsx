"use client";

import { useState } from "react";

interface LangMeta {
  code: string;
  name: string;
  flag: string;
  dir: "ltr" | "rtl";
}

export function TranslationsView({
  languages,
  initialDict,
}: {
  languages: Record<string, LangMeta>;
  initialDict: Record<string, Record<string, string>>;
}) {
  const [dict, setDict] = useState(initialDict);
  const [lang, setLang] = useState("de");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const current = dict[lang] || {};
  const keys = ["hero_title", "hero_subtitle", "cta_book", "cta_fleet", "badge_service", "meta_title"];

  const updateKey = (k: string, val: string) => {
    setDict((prev) => ({
      ...prev,
      [lang]: { ...(prev[lang] || {}), [k]: val },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    const res = await fetch("/api/admin/translations/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lang, entries: current }),
    });
    setSaving(false);
    if (res.ok) setNotice(`Translations for ${languages[lang]?.name} saved to database.`);
  };

  return (
    <>
      <div className="tt-page-header">
        <div>
          <h1>Multilingual Translations (6 Languages)</h1>
          <p>Manage core lexicon strings for DE, FR, IT, ES, AR, and ZH.</p>
        </div>
      </div>

      {notice && <div className="tt-alert tt-alert-success">{notice}</div>}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 12, marginBottom: 20 }}>
        {Object.values(languages).map((info) => (
          <button
            key={info.code}
            type="button"
            onClick={() => setLang(info.code)}
            style={{
              textAlign: "left",
              padding: 14,
              borderRadius: 12,
              border: `1px solid ${lang === info.code ? "var(--tt-azure)" : "var(--tt-border)"}`,
              background: lang === info.code ? "var(--tt-ink-deep)" : "var(--tt-white)",
              color: lang === info.code ? "#f4faff" : "var(--tt-ink)",
              cursor: "pointer",
            }}
          >
            <div style={{ fontSize: "1.4rem", marginBottom: 4 }}>{info.flag}</div>
            <div style={{ fontWeight: 600, fontSize: "0.86rem", color: lang === info.code ? "var(--tt-sky)" : "var(--tt-ink)" }}>
              {info.name}
            </div>
            <div style={{ fontSize: "0.72rem", color: lang === info.code ? "#b7d3e8" : "var(--tt-text-muted)" }}>/{info.code}/ · {info.dir.toUpperCase()}</div>
          </button>
        ))}
      </div>

      <div className="tt-card">
        <div className="tt-card-header">
          <div className="tt-card-title">
            {languages[lang]?.flag} Core Lexicon ({languages[lang]?.name})
          </div>
          <button type="button" className="tt-btn tt-btn-gold" disabled={saving} onClick={handleSave}>
            {saving ? "Saving..." : "Save Translations"}
          </button>
        </div>
        <div className="tt-card-body">
          {keys.map((k) => (
            <div className="tt-form-group" key={k}>
              <label className="tt-label">{k}</label>
              {k === "hero_subtitle" ? (
                <textarea
                  className="tt-textarea"
                  dir={languages[lang]?.dir}
                  value={current[k] || ""}
                  onChange={(e) => updateKey(k, e.target.value)}
                />
              ) : (
                <input
                  className="tt-input"
                  dir={languages[lang]?.dir}
                  value={current[k] || ""}
                  onChange={(e) => updateKey(k, e.target.value)}
                />
              )}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
