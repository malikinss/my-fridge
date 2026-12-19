// A stand-in for src/auth/auth.ts in route tests.
// Every request counts as signed in as testUser, with no database.
export const testUser = {
  id: "test-user-id",
  name: "Test User",
  email: "test@example.com",
  emailVerified: true,
  image: null,
  createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
};

export function createAuth() {
  return {
    api: {
      getSession: () =>
        Promise.resolve({
          user: testUser,
          session: { id: "test-session-id", userId: testUser.id },
        }),
    },
  };
}
