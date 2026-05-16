// backend/src/services/llm/logger.ts

type LogLevel = "info" | "warn" | "error" | "debug";

class Logger {
  private prefix: string;

  constructor(prefix: string) {
    this.prefix = prefix;
  }

  private format(level: LogLevel, message: string, meta?: unknown): string {
    const ts = new Date().toISOString();
    const metaStr = meta ? ` ${JSON.stringify(meta)}` : "";
    return `[${ts}] [${level.toUpperCase()}] [${this.prefix}] ${message}${metaStr}`;
  }

  info(message: string, meta?: unknown): void {
    if (process.env.NODE_ENV !== "test") {
      process.stdout.write(this.format("info", message, meta) + "\n");
    }
  }

  warn(message: string, meta?: unknown): void {
    process.stderr.write(this.format("warn", message, meta) + "\n");
  }

  error(message: string, meta?: unknown): void {
    process.stderr.write(this.format("error", message, meta) + "\n");
  }

  debug(message: string, meta?: unknown): void {
    if (process.env.NODE_ENV === "development") {
      process.stdout.write(this.format("debug", message, meta) + "\n");
    }
  }
}

export function createLogger(prefix: string): Logger {
  return new Logger(prefix);
}
