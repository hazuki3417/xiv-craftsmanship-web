/** Never enable fixture interception in a production build. */
export const isMockApiEnabled =
  process.env.NODE_ENV === "development" &&
  process.env.NEXT_PUBLIC_API_MOCK === "1"
