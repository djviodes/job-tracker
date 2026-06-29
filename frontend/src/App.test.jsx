import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, afterAll } from "vitest";
import App from "./App";
import { api } from "./api";

// These tests hit the real FastAPI backend running on localhost:8000 against
// a real Postgres instance -- no mocked fetch. The goal is to exercise the
// actual data flow (create, history, delete), not just component rendering.
//
// Known gap: dnd-kit's drag-and-drop relies on real getBoundingClientRect
// values for collision detection, which jsdom doesn't provide. The drag
// gesture itself isn't covered here -- verify that by hand in a real browser.

afterAll(async () => {
  const remaining = await api.listApplications();
  await Promise.all(
    remaining.filter((a) => a.company === "ClickHouse").map((a) => api.deleteApplication(a.id))
  );
});

describe("Job Tracker app", () => {
  it("renders all six status columns", async () => {
    render(<App />);
    for (const label of [
      "Applied",
      "Screening",
      "Interview",
      "Offer",
      "Rejected",
      "Withdrawn",
    ]) {
      expect(await screen.findByText(label)).toBeInTheDocument();
    }
  });

  it("adds a new application and shows it in the Applied column", async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText("Applied"); // wait for initial load

    await user.click(screen.getByRole("button", { name: "+ Add application" }));

    await user.type(screen.getByLabelText("Company"), "ClickHouse");
    await user.type(screen.getByLabelText("Role title"), "Postgres Backend Engineer");
    await user.type(screen.getByLabelText("Notes"), "Found via job board");

    await user.click(screen.getByRole("button", { name: "Add application" }));

    // modal should close and the card should appear
    await waitFor(() => expect(screen.queryByText("Add application")).not.toBeInTheDocument());
    expect(await screen.findByText("ClickHouse")).toBeInTheDocument();
    expect(screen.getByText("Postgres Backend Engineer")).toBeInTheDocument();
  });

  it("opens the detail panel and shows the Applied history event", async () => {
    const user = userEvent.setup();
    render(<App />);

    const card = await screen.findByText("ClickHouse");
    await user.click(card);

    const panel = (await screen.findByText("History")).closest(".panel");
    expect(within(panel).getByText("Postgres Backend Engineer")).toBeInTheDocument();
    expect(within(panel).getByText("Applied")).toBeInTheDocument();
  });

  it("rejects submission without required fields", async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText("Applied");
    await user.click(screen.getByRole("button", { name: "+ Add application" }));
    await user.click(screen.getByRole("button", { name: "Add application" }));

    expect(await screen.findByText("Company and role are required.")).toBeInTheDocument();
  });

  it("deletes an application from the detail panel", async () => {
    const user = userEvent.setup();
    render(<App />);

    const card = await screen.findByText("ClickHouse");
    await user.click(card);

    await user.click(await screen.findByRole("button", { name: "Delete application" }));

    await waitFor(() => expect(screen.queryByText("ClickHouse")).not.toBeInTheDocument());
  });
});
