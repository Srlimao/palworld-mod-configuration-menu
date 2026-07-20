import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getChangelogs } from './scraper.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Setup MCP Server
const server = new Server(
  {
    name: "mcm-mcp-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Register tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "get_steam_changelogs",
        description: "Fetch and parse changelogs from Steam Workshop for all discovered mods in the mods directory.",
        inputSchema: {
          type: "object",
          properties: {},
        },
      },
      {
        name: "export_changelog_to_web",
        description: "Scrape Steam Workshop changelogs and export them to the React web configurator's public directory.",
        inputSchema: {
          type: "object",
          properties: {},
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name } = request.params;
  try {
    if (name === "get_steam_changelogs") {
      const data = await getChangelogs();
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(data, null, 2),
          },
        ],
      };
    } else if (name === "export_changelog_to_web") {
      const data = await getChangelogs();
      const targetPath = path.resolve(__dirname, '../react-app/public/changelog.json');
      fs.writeFileSync(targetPath, JSON.stringify(data, null, 2), 'utf-8');
      return {
        content: [
          {
            type: "text",
            text: `Successfully exported combined changelogs to: ${targetPath}`,
          },
        ],
      };
    } else {
      throw new Error(`Tool not found: ${name}`);
    }
  } catch (error) {
    return {
      content: [
        {
          type: "text",
          text: `Error: ${error.message}`,
        },
      ],
      isError: true,
    };
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);
console.error("MCM MCP Server is running and listening on stdio.");
