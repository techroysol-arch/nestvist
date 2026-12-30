export const authTitles = {
  signup: "Create account",
  signin: "Sign in",
  forgot: "Forgot password",
  reset: "Reset password",
  verify: "Verify email",
};

export const authMode = (hash) =>
  Object.hasOwn(authTitles, hash.slice(1)) ? hash.slice(1) : "";
