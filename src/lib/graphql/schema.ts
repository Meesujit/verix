import { createSchema } from "graphql-yoga";
import { lookupDrugLabel, SECTION_LABELS } from "@/lib/openfda";

const typeDefs = /* GraphQL */ `
  type LabelSection {
    section: String!
    sectionLabel: String!
    text: String!
  }

  type DrugLabel {
    query: String!
    found: Boolean!
    brandName: String
    genericName: String
    manufacturer: String
    sourceUrl: String!
    sections: [LabelSection!]!
  }

  type Query {
    drugLabel(name: String!): DrugLabel!
  }
`;

export const graphqlSchema = createSchema({
  typeDefs,
  resolvers: {
    Query: {
      drugLabel: async (_parent: unknown, args: { name: string }) => {
        const result = await lookupDrugLabel(args.name);
        return {
          ...result,
          sections: result.sections.map((s) => ({
            section: s.section,
            sectionLabel: SECTION_LABELS[s.section],
            text: s.text,
          })),
        };
      },
    },
  },
});
