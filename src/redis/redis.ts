import { createRequire } from "module";
import type { Redis as RedisType, RedisOptions } from "ioredis";

const require = createRequire(import.meta.url);
const RedisConstructor = require("ioredis") as new (options?: RedisOptions) => RedisType;

export const redis = new RedisConstructor({
  host: "127.0.0.1",
  port: 6379,
});