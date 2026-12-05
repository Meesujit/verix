import { render, screen } from "@testing-library/react";
import { Nav } from "@/components/landing/nav";

jest.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

describe("Nav", () => {
  it("renders the brand and mode-tab links", () => {
    render(<Nav />);

    expect(screen.getByText("Verix")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ask" })).toHaveAttribute("href", "/ask");
    expect(screen.getByRole("link", { name: "Talk" })).toHaveAttribute("href", "/talk");
    expect(screen.getByRole("link", { name: "Label Explorer" })).toHaveAttribute("href", "/label-explorer");
  });
});
