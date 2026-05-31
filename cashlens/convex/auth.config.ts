export default {
  providers: [
    {
      // Clerk issuer URL — set CLERK_JWT_ISSUER_DOMAIN in Convex environment variables
      domain: process.env.CLERK_JWT_ISSUER_DOMAIN,
      applicationID: "convex",
    },
  ],
};
