import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";

function mockApiResponse(url: string) {
  if (url.includes("/health")) {
    return {
      status: "healthy",
      app_name: "MSA Agent Reliability Lab",
      app_version: "0.2.0",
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

describe("MSA Agent Reliability Lab — Kinetic Signal Studio UI", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.setAttribute("data-theme", "light");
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

  it("renders MSA Agent Reliability Lab header, footer, and navigation across all 8 views and empty REAL state", async () => {
    render(<App />);

    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    const banner = screen.getByRole("banner");
    const contentinfo = screen.getByRole("contentinfo");
    expect(banner).toHaveTextContent("MSA Agent Reliability Lab");
    expect(contentinfo).toHaveTextContent("MSA Agent Reliability Lab");
    expect(screen.queryByText("Kinetic Lab")).not.toBeInTheDocument();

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

  it("toggles DEMO mode, Studio Dark/Ivory theme, and Command Palette cleanly", async () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "DEMO" }));
    await waitFor(() => {
      expect(screen.getByText(/DEMO MODE ACTIVE:/i)).toBeInTheDocument();
      expect(screen.getByText("12")).toBeInTheDocument();
    });

    const themeBtn = screen.getByRole("button", { name: /Switch to dark theme/i });
    fireEvent.click(themeBtn);
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");

    fireEvent.click(screen.getByRole("button", { name: /Switch to light theme/i }));
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");

    fireEvent.click(screen.getByRole("button", { name: /Open Quick Command Jump/i }));
    expect(screen.getByRole("dialog", { name: /Quick Navigation Command Palette/i })).toBeInTheDocument();
  });

  it("opens ConfirmationDialog inside Evidence Center before dataset purge", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Evidence Center" }));
    const purgeTrigger = await screen.findByRole("button", { name: /Purge REAL Records/i });
    fireEvent.click(purgeTrigger);

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirm Purge REAL" })).toBeDisabled();

    const input = screen.getByLabelText(/Type CONFIRM_DELETE_DATASET to confirm/i);
    fireEvent.change(input, { target: { value: "CONFIRM_DELETE_DATASET" } });
    expect(screen.getByRole("button", { name: "Confirm Purge REAL" })).not.toBeDisabled();
  });

  it("exposes Feasibility Lab interactive presets cleanly", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Feasibility Lab" }));
    const impossibleBtn = await screen.findByRole("button", { name: "Preset: Impossible" });
    fireEvent.click(impossibleBtn);
    expect(screen.getByLabelText("Task Title")).toHaveValue("Modify ChatGPT Internal Memory");
  });
});
