import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MessageSquareHeart, Send } from "lucide-react";
import { api } from "../api";
import { useWorkspace } from "../context/WorkspaceContext";
import { ModeBadge } from "../components/ModeBadge";
import type { CoachReply } from "../types";

interface ChatTurn {
  id: string;
  question: string;
  reply: CoachReply;
}

export function CoachPage() {
  const { workspace, refreshWorkspace } = useWorkspace();
  const navigate = useNavigate();

  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<CoachReply["suggestedActions"][number] | null>(null);
  const [actionResultMsg, setActionResultMsg] = useState<string | null>(null);

  if (!workspace) return null;
  const { business } = workspace;

  const quickPrompts = [
    "What should I promote this week?",
    `I only have ${business.currency}500 for marketing. What should I do?`,
    "Why is my campaign receiving clicks but no sales?",
    "What offer should I provide without losing money?",
    "Which customer group should I target?",
    `Create a WhatsApp promotion for ${business.name}.`,
  ];

  const handleAsk = async (qText?: string) => {
    const q = (qText ?? question).trim();
    if (q.length < 2) return;
    setLoading(true);
    setError(null);
    try {
      const { reply } = await api.askCoach(business.id, q);
      setTurns((prev) => [{ id: String(Date.now()), question: q, reply }, ...prev]);
      if (!qText) setQuestion("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reach AI Marketing Coach");
    } finally {
      setLoading(false);
    }
  };

  const executeConfirmedAction = async () => {
    if (!pendingAction) return;
    const action = pendingAction;
    setPendingAction(null);
    setActionResultMsg(null);
    try {
      if (action.actionType === "create_campaign_draft") {
        await api.generateCampaign({
          businessId: business.id,
          ...(action.prefill ?? {}),
        });
        await refreshWorkspace();
        setActionResultMsg("Campaign draft created! Opening Campaign Planner…");
        navigate("/campaigns");
      } else if (action.actionType === "create_content_draft") {
        await api.generateContent({
          businessId: business.id,
          platform: "WhatsApp Business",
          ...(action.prefill ?? {}),
        });
        await refreshWorkspace();
        setActionResultMsg("Promotional content draft saved! Opening AI Content Studio…");
        navigate("/content");
      } else {
        navigate(action.route);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to execute action");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div className="page-header">
        <div>
          <h1>AI Marketing Coach</h1>
          <p className="page-subtitle">
            Context-aware assistant connected to {business.name}’s profile, catalog ({workspace.products.length}{" "}
            products), segments, campaigns, and live analytics. Never publishes or spends money automatically.
          </p>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}
      {actionResultMsg && (
        <div className="alert alert-success" role="status">
          {actionResultMsg}
        </div>
      )}

      <div className="card">
        <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--text-muted)", marginBottom: "0.5rem" }}>
          Quick Context-Aware Questions:
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", marginBottom: "1rem" }}>
          {quickPrompts.map((p) => (
            <button
              key={p}
              type="button"
              className="btn btn-sm"
              onClick={() => handleAsk(p)}
              disabled={loading}
            >
              {p}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleAsk();
          }}
          style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}
        >
          <label htmlFor="coach-input" className="sr-only">
            Ask MarketMate AI Coach
          </label>
          <input
            id="coach-input"
            type="text"
            placeholder={`Ask anything about ${business.name}'s marketing, budget, offers, or performance…`}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            style={{ flex: 1, minWidth: 240 }}
          />
          <button type="submit" className="btn btn-primary" disabled={loading || question.trim().length < 2}>
            <Send size={16} aria-hidden="true" />
            {loading ? "Thinking…" : "Ask Coach"}
          </button>
        </form>
      </div>

      {turns.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "2rem" }}>
          <MessageSquareHeart size={28} color="var(--primary)" aria-hidden="true" />
          <h2 style={{ fontSize: "1.1rem", margin: "0.5rem 0 0.25rem" }}>
            Ready to coach {business.name}
          </h2>
          <p className="field-hint" style={{ maxWidth: 520, margin: "0 auto" }}>
            Click a quick question above or type your own. Every answer explains which business inputs influenced the
            recommendation and asks for explicit confirmation before saving any draft.
          </p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {turns.map((turn) => (
            <article key={turn.id} className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.5rem" }}>
                <strong style={{ color: "var(--primary)" }}>You asked: “{turn.question}”</strong>
                <ModeBadge mode={turn.reply.sourceMode} compact />
              </div>

              <p style={{ whiteSpace: "pre-line", margin: "0 0 0.75rem" }}>{turn.reply.answer}</p>

              <div
                style={{
                  background: "var(--surface-alt)",
                  borderRadius: 8,
                  padding: "0.75rem",
                  fontSize: "0.86rem",
                  marginBottom: "0.75rem",
                }}
              >
                <div>
                  <strong>Why this advice fits:</strong> {turn.reply.reasoningSummary}
                </div>
                <div className="field-hint" style={{ marginTop: "0.25rem" }}>
                  <strong>Context used:</strong> {turn.reply.influencingContext.join(" · ")}
                </div>
                <div className="field-hint" style={{ marginTop: "0.25rem" }}>
                  <strong>How to measure:</strong> {turn.reply.howToMeasure}
                </div>
              </div>

              {turn.reply.suggestedActions.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                  {turn.reply.suggestedActions.map((act) => (
                    <button
                      key={act.label}
                      type="button"
                      className={`btn btn-sm ${act.requiresConfirmation ? "btn-primary" : ""}`}
                      onClick={() => {
                        if (act.requiresConfirmation) {
                          setPendingAction(act);
                        } else {
                          navigate(act.route);
                        }
                      }}
                    >
                      {act.label}
                    </button>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Explicit Confirmation Modal for persistent mutations */}
      {pendingAction && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-coach-title">
          <div className="modal-dialog">
            <h2 id="confirm-coach-title" style={{ fontSize: "1.15rem", marginBottom: "0.5rem" }}>
              Confirm Action
            </h2>
            <p style={{ fontSize: "0.92rem", color: "var(--text-muted)" }}>
              MarketMate AI Coach will create and save a new draft in your workspace for{" "}
              <strong>{business.name}</strong> ({pendingAction.label}). No external posts or ad spend will occur.
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem", marginTop: "1rem" }}>
              <button type="button" className="btn" onClick={() => setPendingAction(null)}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={executeConfirmedAction}>
                Confirm & Create Draft
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
