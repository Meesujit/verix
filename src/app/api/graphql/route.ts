import type { NextRequest } from "next/server";
import { createYoga } from "graphql-yoga";
import { graphqlSchema } from "@/lib/graphql/schema";

const { handleRequest } = createYoga({
  schema: graphqlSchema,
  graphqlEndpoint: "/api/graphql",
  fetchAPI: { Response },
});

function handler(request: NextRequest) {
  return handleRequest(request, {});
}

export { handler as GET, handler as POST };
