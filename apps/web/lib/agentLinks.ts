/** Levra's public MCP server (BE-77). It holds no keys: it reads, and prepares actions that the user signs in the app. */
export const MCP_URL = "https://api.levra.finance/mcp";

/** The bot commands of BE-78, for a chat linked to a wallet in Settings. */
export const TELEGRAM_COMMANDS = ["/positions", "/session", "/open", "/close", "/add", "/alerts"];
