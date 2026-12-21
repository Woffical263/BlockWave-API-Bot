
require("dotenv").config();

const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  EmbedBuilder,
  Events
} = require("discord.js");

// ========================================
// CONFIGURATION
// ========================================

const TOKEN = process.env.DISCORD_TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID;

const API_BASE =
  "https://base44.app/api/apps/6ac97d89fbd68d5739cad09d/entities";

// ========================================
// VALIDATE CONFIGURATION
// ========================================

if (!TOKEN || !CLIENT_ID) {
  console.error("Missing DISCORD_TOKEN or CLIENT_ID.");
  process.exit(1);
}

// ========================================
// DISCORD CLIENT
// ========================================

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

// ========================================
// HELPERS
// ========================================

function validImageURL(value) {
  if (!value) return null;

  try {
    const url = new URL(value);

    if (url.protocol === "https:" || url.protocol === "http:") {
      return url.toString();
    }
  } catch {}

  return null;
}

function formatNumber(value) {
  const number = Number(value || 0);

  return Number.isFinite(number)
    ? number.toLocaleString("en-US")
    : "0";
}

// ========================================
// SLASH COMMANDS
// ========================================

const commands = [
  new SlashCommandBuilder()
    .setName("project")
    .setDescription("View a BlockWave project.")
    .addStringOption(option =>
      option.setName("id")
        .setDescription("Project ID")
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("latest")
    .setDescription("View the newest published projects.")
    .addIntegerOption(option =>
      option.setName("limit")
        .setDescription("Number of projects")
        .setMinValue(1)
        .setMaxValue(10)
    ),

  new SlashCommandBuilder()
    .setName("search")
    .setDescription("Search BlockWave projects.")
    .addStringOption(option =>
      option.setName("query")
        .setDescription("Search query")
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("featured")
    .setDescription("View featured projects.")
    .addIntegerOption(option =>
      option.setName("limit")
        .setDescription("Number of projects")
        .setMinValue(1)
        .setMaxValue(10)
    ),

  new SlashCommandBuilder()
    .setName("user")
    .setDescription("View a BlockWave user profile.")
    .addStringOption(option =>
      option.setName("user")
        .setDescription("Username or user ID")
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("user-projects")
    .setDescription("View a user's published projects.")
    .addStringOption(option =>
      option.setName("user")
        .setDescription("Username or user ID")
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("comments")
    .setDescription("View comments on an item.")
    .addStringOption(option =>
      option.setName("type")
        .setDescription("Item type")
        .setRequired(true)
        .addChoices(
          { name: "Project", value: "project" },
          { name: "Profile", value: "profile" },
          { name: "Post", value: "post" }
        )
    )
    .addStringOption(option =>
      option.setName("id")
        .setDescription("Item ID")
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("post")
    .setDescription("View a BlockWave community post.")
    .addStringOption(option =>
      option.setName("id")
        .setDescription("Post ID")
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("help")
    .setDescription("View BlockWave Bot commands."),

  new SlashCommandBuilder()
    .setName("about")
    .setDescription("Learn about BlockWave Bot."),

  new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Check bot response latency.")
].map(command => command.toJSON());

// ========================================
// REGISTER COMMANDS
// ========================================

async function registerCommands() {
  const rest = new REST({ version: "10" }).setToken(TOKEN);

  try {
    console.log("Registering slash commands...");

    if (GUILD_ID) {
      await rest.put(
        Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
        { body: commands }
      );

      console.log("Guild slash commands registered.");
    } else {
      await rest.put(
        Routes.applicationCommands(CLIENT_ID),
        { body: commands }
      );

      console.log("Global slash commands registered.");
    }
  } catch (error) {
    console.error("Slash command registration failed:", error);
  }
}

// ========================================
// PROJECT API
// ========================================

async function getProject(projectID) {
  const url =
    `${API_BASE}/Project/${encodeURIComponent(projectID)}`;

  const response = await fetch(url, {
    headers: {
      Accept: "application/json"
    },
    signal: AbortSignal.timeout(10000)
  });

  if (!response.ok) {
    if (response.status === 404) return null;

    throw new Error(
      `BlockWave API returned HTTP ${response.status}`
    );
  }

  return await response.json();
}

// ========================================
// PROJECT EMBED
// ========================================

function createProjectEmbed(project) {
  const embed = new EmbedBuilder()
    .setColor("#5865F2")
    .setTitle(project.title || "Untitled Project")
    .setDescription(
      project.description?.trim() ||
      "This project does not have a description."
    )
    .addFields(
      {
        name: "Author",
        value: project.author_username || "Unknown",
        inline: true
      },
      {
        name: "Category",
        value: project.category || "Uncategorized",
        inline: true
      },
      {
        name: "Type",
        value: project.kind || "Unknown",
        inline: true
      },
      {
        name: "Views",
        value: formatNumber(project.views),
        inline: true
      },
      {
        name: "Likes",
        value: formatNumber(project.likes_count),
        inline: true
      },
      {
        name: "Favorites",
        value: formatNumber(project.favorites_count),
        inline: true
      }
    )
    .setFooter({
      text: `BlockWave Project • ID: ${project.id}`
    })
    .setTimestamp();

  const thumbnail = validImageURL(project.thumbnail_url);

  if (thumbnail) {
    embed.setImage(thumbnail);
  }

  const avatar = validImageURL(project.author_avatar);

  if (avatar) {
    embed.setAuthor({
      name: project.author_username || "BlockWave User",
      iconURL: avatar
    });
  }

  return embed;
}

// ========================================
// HELP EMBED
// ========================================

function createHelpEmbed() {
  return new EmbedBuilder()
    .setColor("#5865F2")
    .setTitle("BlockWave Bot | Help")
    .setDescription("Available BlockWave Bot commands.")
    .addFields(
      {
        name: "Projects",
        value:
          "`/project` — View a project\n" +
          "`/latest` — Newest projects\n" +
          "`/search` — Search projects\n" +
          "`/featured` — Featured projects"
      },
      {
        name: "Users",
        value:
          "`/user` — View a user profile\n" +
          "`/user-projects` — View user projects"
      },
      {
        name: "Community",
        value:
          "`/comments` — View comments\n" +
          "`/post` — View a community post"
      },
      {
        name: "Bot",
        value:
          "`/help` — Show help\n" +
          "`/about` — About the bot\n" +
          "`/ping` — Check latency"
      }
    )
    .setFooter({ text: "BlockWave Bot" })
    .setTimestamp();
}

// ========================================
// INTERACTIONS
// ========================================

client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isChatInputCommand()) return;

  const command = interaction.commandName;

  try {

    // PROJECT

    if (command === "project") {
      const projectID = interaction.options.getString("id");

      await interaction.deferReply();

      let project;

      try {
        project = await getProject(projectID);
      } catch (error) {
        console.error("Project API error:", error);

        return interaction.editReply(
          "BlockWave's API is currently unavailable. Please try again later."
        );
      }

      if (!project) {
        return interaction.editReply(
          "I couldn't find a project with that ID."
        );
      }

      if (project.status !== "published") {
        return interaction.editReply(
          "This project is not publicly available."
        );
      }

      const embed = createProjectEmbed(project);

      return interaction.editReply({
        embeds: [embed]
      });
    }

    // PING

    if (command === "ping") {
      const embed = new EmbedBuilder()
        .setColor("#57F287")
        .setTitle("Pong!")
        .addFields(
          {
            name: "Bot latency",
            value: `${Date.now() - interaction.createdTimestamp}ms`,
            inline: true
          },
          {
            name: "Gateway latency",
            value: `${Math.round(client.ws.ping)}ms`,
            inline: true
          }
        )
        .setFooter({ text: "BlockWave Bot" });

      return interaction.reply({ embeds: [embed] });
    }

    // HELP

    if (command === "help") {
      return interaction.reply({
        embeds: [createHelpEmbed()]
      });
    }

    // ABOUT

    if (command === "about") {
      const embed = new EmbedBuilder()
        .setColor("#5865F2")
        .setTitle("About BlockWave Bot")
        .setDescription(
          "A Discord companion for the BlockWave community."
        )
        .addFields(
          {
            name: "Version",
            value: "1.0.0",
            inline: true
          },
          {
            name: "Commands",
            value: "11",
            inline: true
          }
        )
        .setFooter({ text: "BlockWave Bot" });

      return interaction.reply({ embeds: [embed] });
    }

    // REMAINING API COMMANDS

    const apiCommands = [
      "latest",
      "search",
      "featured",
      "user",
      "user-projects",
      "comments",
      "post"
    ];

    if (apiCommands.includes(command)) {
      return interaction.reply({
        content:
          "This command is registered. API integration is coming soon!",
        ephemeral: true
      });
    }

  } catch (error) {
    console.error(`Error in /${command}:`, error);

    const response = {
      content: "Something went wrong while running this command.",
      ephemeral: true
    };

    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(response).catch(console.error);
    } else {
      await interaction.reply(response).catch(console.error);
    }
  }
});

// ========================================
// DISCORD EVENTS
// ========================================

client.once(Events.ClientReady, readyClient => {
  console.log(
    `BlockWave Bot is online as ${readyClient.user.tag}`
  );

  registerCommands();
});

client.on(Events.Error, error => {
  console.error("Discord client error:", error);
});

process.on("unhandledRejection", error => {
  console.error("Unhandled rejection:", error);
});

// ========================================
// START BOT
// ========================================

console.log("Starting BlockWave Bot...");

client.login(TOKEN).catch(error => {
  console.error("Discord login failed:", error);
  process.exit(1);
});
