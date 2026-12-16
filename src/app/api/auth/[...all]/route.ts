import { auth } from "@/lib/auth";

// Better Auth's own endpoints: OAuth callbacks, email verification and
// password-reset links land here. The forms use Server Actions instead.
const handler = (request: Request) => auth().handler(request);

export { handler as GET, handler as POST };
