module.exports = {
  "xiv-craftmanship-api": {
    input: {
      target: "./schemas/openapi.json",
    },
    output: {
      mode: "single",
      target: "./src/openapi/xiv-craftmanship-api.ts",
      client: "react-query",
      mock: true,
    },
  },
};
