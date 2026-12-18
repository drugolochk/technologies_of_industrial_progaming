export function readConfig(env = {}) {
  const {
    API_HOST: host = "127.0.0.1",
    API_PORT: raw = "5505",
    DATABASE_URL: connectionString,
    ENABLE_DEBUG_RESET: reset = "false",
    NODE_ENV: environment = "development",
    LOG_LEVEL: logLevel = "info",
    RELEASE_VERSION: releaseVersion = "0.0.0-local",
  } = env;
  const port = Number(raw);
  if (!host || /\s/.test(host) || host.length > 255) throw Error("API_HOST");
  if (!/^\d+$/.test(raw) || !Number.isInteger(port) || port < 1024 || port > 65535)
    throw Error("API_PORT");
  if (!connectionString?.trim() || !/^postgres(?:ql)?:\/\//.test(connectionString))
    throw Error("DATABASE_URL");
  if (!["true", "false"].includes(reset) || (environment === "production" && reset === "true"))
    throw Error("ENABLE_DEBUG_RESET");
  if (!["development", "test", "production"].includes(environment)) throw Error("NODE_ENV");
  if (!["debug", "info", "warn", "error"].includes(logLevel)) throw Error("LOG_LEVEL");
  if (!/^[a-zA-Z0-9._-]{1,64}$/.test(releaseVersion)) throw Error("RELEASE_VERSION");
  return {
    host,
    port,
    connectionString,
    databaseUrl: connectionString,
    enableDebugReset: reset === "true",
    environment,
    logLevel,
    releaseVersion,
  };
}
export function loadConfig(env = process.env) {
  return readConfig(env);
}
