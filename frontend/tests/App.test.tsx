import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";

function mockApiResponse(url: string) {
  if (url.includes("/health")) {
    return {
      status: "healthy",
      app_name: "MSA Agent Reliability Lab",
      app_version: "0.1.0",
      database_connected: true,
      applied_migrations_count: 2,
      ollama_configured_url: "http://127.0.0.1:11435",
      ollama_default_model: "qwen2.5:7b-instruct",
      deterministic_mode_ready: true,
    };
  }
  if (url.includes("/evidence/overview")) {
    const isDemo = url.includes("DEMO");
    return {
      dataset_mode: isDemo ? "DEMO" : "REAL",
      is_demo_dataset: isDemo,
      system_health: "healthy",
      active_model: "deterministic-engine",
      configured_ollama_url: "http://127.0.0.1:11435",
      total_evaluation_runs: isDemo ? 1 : 0,
      passed_tests: isDemo ? 12 : 0,
      failed_tests: 0,
      instruction_adherence_rate: isDemo ? 1.0 : null,
      detected_loops: isDemo ? 1 : 0,
      recovery_attempts: isDemo ? 1 : 0,
      unverified_completion_claims: isDemo ? 1 : 0,
      feasibility_decisions: isDemo ? { NOT_FEASIBLE_WITH_CURRENT_CONSTRAINTS: 1 } : {},
      total_feasibility_assessments: isDemo ? 1 : 0,
      recent_regressions: 0,
      total_instructions: isDemo ? 2 : 0,
      active_instructions: isDemo ? 2 : 0,
      supplied_to_model_instructions: 0,
      open_instruction_conflicts: 0,
      total_execution_runs: isDemo ? 2 : 0,
    };
  }
  if (url.includes("/instructions/resolve")) {
    return {
      scope: "workspace",
      dataset_mode: "REAL",
      precedence_order: ["SECURITY", "TASK", "PROJECT", "SESSION", "GLOBAL", "PREFERENCE"],
      has_blocking_conflicts: false,
      active_instructions: [],
      overridden_instructions: [],
      open_conflicts: [],
      stored_count: 0,
      supplied_to_model_count: 0,
      summary: "Resolved 0 active instructions",
    };
  }
  return [];
}

describe("MSA Agent Reliability Lab Dashboard", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        return new Response(JSON.stringify(mockApiResponse(url)), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      })
    );
  });

  it("renders all 8 required navigation tabs and empty state without fake metrics", async () => {
    render(<App />);

    const expectedTabs = [
      "Overview",
      "Feasibility Lab",
      "Loop Monitor",
      "Instruction Vault",
      "Evaluation Studio",
      "Execution History",
      "Evidence Center",
      "Settings",
    ];

    for (const label of expectedTabs) {
      expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
    }

    await waitFor(() => {
      expect(screen.getByText("No reliability records recorded yet")).toBeInTheDocument();
    });
  });

  it("toggles DEMO dataset cleanly and displays isolated DEMO banner", async () => {
    render(<App />);
    const demoButton = screen.getByRole("button", { name: "DEMO" });
    fireEvent.click(demoButton);

    await waitFor(() => {
      expect(screen.getByText(/DEMO MODE ACTIVE:/i)).toBeInTheDocument();
      expect(screen.getByText("12")).toBeInTheDocument();
    });
  });

  it("navigates across Feasibility Lab and Settings cleanly", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Feasibility Lab" }));
    expect(screen.getByText("Module A — Feasibility Gate")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    expect(screen.getByText("Model Adapter & Local Environment")).toBeInTheDocument();
  });

  it("shows clear error banner when API request fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ detail: "Backend unavailable" }), { status: 503 }))
    );
    render(<App />);
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Backend unavailable");
    });
  });
});
