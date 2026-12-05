describe("Verix landing page", () => {
  beforeEach(() => {
    cy.visit("/");
  });

  it("renders the hero and nav", () => {
    cy.contains("Verix").should("be.visible");
    cy.contains("a", "Architecture").should("have.attr", "href", "#architecture");
    cy.contains("a", "Live demo").should("have.attr", "href", "#demo");
    cy.contains("h1", "Drug answers your").should("be.visible");
  });

  it("lets you pick an example question and shows the loading state", () => {
    cy.contains("button", "What are the boxed warnings for warfarin?").click();
    cy.get("textarea").should("have.value", "What are the boxed warnings for warfarin?");
    cy.contains("Looking up the FDA label and reasoning over it").should("be.visible");
  });

  it("shows the architecture and stack sections", () => {
    cy.contains("Three layers, same shape as the real thing").scrollIntoView().should("be.visible");
    cy.contains("What's actually under the hood").scrollIntoView().should("be.visible");
  });
});
