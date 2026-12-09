// Browser mocking must never start during server rendering.
export const worker = {
  async start(): Promise<never> {
    throw new Error("The mock API worker can only start in a browser.");
  },
};
