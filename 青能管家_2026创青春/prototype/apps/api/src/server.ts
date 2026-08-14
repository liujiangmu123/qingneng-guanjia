import "dotenv/config";
import { buildApp } from "./app.js";

function readPort(): number {
  const port = Number(process.env.PORT ?? "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT 必须是 1—65535 之间的整数。");
  }
  return port;
}

/**
 * 运行时状态持久化文件：默认 data/runtime-state.json（已被 .gitignore）。
 * 设为空字符串或 off 可关闭落盘，仅保存在内存中。
 */
function readRuntimeStateFile(): string | undefined {
  const configured = process.env.RUNTIME_STATE_FILE;
  if (configured === undefined) {
    return "data/runtime-state.json";
  }
  const trimmed = configured.trim();
  return trimmed === "" || trimmed.toLowerCase() === "off"
    ? undefined
    : trimmed;
}

const runtimeStateFile = readRuntimeStateFile();
const app = await buildApp({
  logger: true,
  ...(runtimeStateFile === undefined ? {} : { runtimeStateFile }),
});

async function shutdown(signal: string): Promise<void> {
  app.log.info({ signal }, "正在关闭青能管家仿真 API");
  await app.close();
  process.exit(0);
}

process.once("SIGINT", () => {
  void shutdown("SIGINT");
});

process.once("SIGTERM", () => {
  void shutdown("SIGTERM");
});

try {
  await app.listen({
    host: process.env.HOST ?? "0.0.0.0",
    port: readPort(),
  });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
