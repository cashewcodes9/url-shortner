export const config = {
  port: Number(process.env.PORT ?? 3000),
  host: process.env.HOST ?? "0.0.0.0",
  dataFile: process.env.DATA_FILE ?? "./data/urls.json",
} as const;
