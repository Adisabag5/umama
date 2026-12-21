// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import MenuLoading from "./loading";

it("keeps the menu page's shape while loading (U-15)", () => {
  const { container } = render(<MenuLoading />);
  expect(screen.getByRole("main")).toHaveAttribute("aria-busy", "true");
  expect(screen.getByText("Umama")).toBeInTheDocument();
  expect(container.querySelectorAll("li")).toHaveLength(2);
});
