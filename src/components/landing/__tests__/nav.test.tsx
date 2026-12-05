import { render, screen } from "@testing-library/react";
import { Nav } from "@/components/landing/nav";

describe("Nav", () => {
  it("renders the brand and section links", () => {
    render(<Nav />);

    expect(screen.getByText("Verix")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Architecture" })).toHaveAttribute("href", "#architecture");
    expect(screen.getByRole("link", { name: "Live demo" })).toHaveAttribute("href", "#demo");
    expect(screen.getByRole("link", { name: "Try it" })).toHaveAttribute("href", "#demo");
  });
});
