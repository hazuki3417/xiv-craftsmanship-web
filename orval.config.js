module.exports = {
  "xiv-craftsmanship-api": {
    input: {
      target: "./schemas/openapi.json",
    },
    output: {
      mode: "single",
      target: "./src/openapi/client.ts",
      client: "fetch",
      mock: false,
      override: {
        mutator: {
          path: "./src/infrastructure/api/fetchClient.ts",
          name: "apiFetch",
        },
      },
    },
  },
};
