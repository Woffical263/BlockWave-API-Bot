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
  console.error("Missing DISCORD_TOKEN or CLIENT_ID in .env");
  process.exit(1);
}

// ========================================
// DISCORD CLIENT
// ========================================

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

// ========================================
// SLASH COMMANDS
// ========================================

const commands = [

  // PROJECTS

  new SlashCommandBuilder()
    .setName("project")
    .setDescription("View a BlockWave project.")
    .addStringOption(option =>
      option
        .setName("id")
        .setDescription("The project ID")
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("latest")
    .setDescription("View the newest published projects.")
    .addIntegerOption(option =>
      option
        .setName("limit")
        .setDescription("Number of projects to show")
        .setMinValue(1)
        .setMaxValue(10)
    ),

  new SlashCommandBuilder()
    .setName("search")
    .setDescription("Search BlockWave projects.")
    .addStringOption(option =>
      option
        .setName("query")
        .setDescription("What project are you looking for?")
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("featured")
    .setDescription("View featured BlockWave projects.")
    .addIntegerOption(option =>
      option
        .setName("limit")
        .setDescription("Number of projects to show")
        .setMinValue(1)
        .setMaxValue(10)
    ),

  // USERS

  new SlashCommandBuilder()
    .setName("user")
    .setDescription("View a BlockWave user profile.")
    .addStringOption(option =>
      option
        .setName("user")
        .setDescription("Username or user ID")
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("user-projects")
    .setDescription("View a user's published projects.")
    .addStringOption(option =>
      option
        .setName("user")
        .setDescription("Username or user ID")
        .setRequired(true)
    ),

  // COMMUNITY

  new SlashCommandBuilder()
    .setName("comments")
    .setDescription("View comments on a BlockWave item.")
    .addStringOption(option =>
      option
        .setName("type")
        .setDescription("What type of item?")
        .setRequired(true)
        .addChoices(
          { name: "Project", value: "project" },
          { name: "Profile", value: "profile" },
          { name: "Post", value: "post" }
        )
    )
    .addStringOption(option =>
      option
        .setName("id")
        .setDescription("The item's ID")
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("post")
    .setDescription("View a BlockWave community post.")
    .addStringOption(option =>
      option
        .setName("id")
        .setDescription("The post ID")
        .setRequired(true)
    ),

  // BOT INFORMATION

  new SlashCommandBuilder()
    .setName("help")
    .setDescription("View BlockWave Bot commands."),

  new SlashCommandBuilder()
    .setName("about")
    .setDescription("Learn about BlockWave Bot."),

  new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Check the bot's response latency.")

].map(command => command.toJSON());

// ========================================
// REGISTER SLASH COMMANDS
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

      console.log("Registered commands for test server.");
    } else {
      await rest.put(
        Routes.applicationCommands(CLIENT_ID),
        { body: commands }
      );

      console.log("Registered global slash commands.");
    }

  } catch (error) {
    console.error("Command registration failed:", error);
    throw error;
  }
}

// ========================================
// HELP COMMAND
// ========================================

function createHelpEmbed() {
  return new EmbedBuilder()
    .setColor("#5865F2")
    .setTitle("BlockWave Bot — Help")
    .setDescription("Here are the available commands.")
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
          "`/user-projects` — View a user's projects"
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
          "`/help` — Show this help page\n" +
          "`/about` — About the bot\n" +
          "`/ping` — Check bot latency"
      }
    )
    .setFooter({ text: "BlockWave Bot" })
    .setTimestamp();
}

// ========================================
// INTERACTION HANDLER
// ========================================

client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isChatInputCommand()) return;

  const command = interaction.commandName;

  try {

    // PING

    if (command === "ping") {
      const roundTrip =
        Date.now() - interaction.createdTimestamp;

      const embed = new EmbedBuilder()
        .setColor("#57F287")
        .setTitle("Pong!")
        .addFields(
          {
            name: "Bot latency",
            value: `${roundTrip}ms`,
            inline: true
          },
          {
            name: "Discord gateway",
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
          "BlockWave Bot is a Discord companion for the BlockWave community."
        )
        .addFields(
          {
            name: "Version",
            value: "1.0.0",
            inline: true
          },
          {
            name: "Platform",
            value: "Discord",
            inline: true
          },
          {
            name: "Commands",
            value: "11 slash commands",
            inline: true
          }
        )
        .setFooter({ text: "BlockWave Bot" });

      return interaction.reply({ embeds: [embed] });
    }

    // API COMMANDS — NEXT IMPLEMENTATION STAGE

    const apiCommands = [
      "project",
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
          "This command has been registered, but its API integration is not implemented yet.",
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
// BOT STARTUP
// ========================================

async function startBot() {
  try {
    await registerCommands();
    await client.login(TOKEN);
  } catch (error) {
    console.error("Bot startup failed:", error);
    process.exit(1);
  }
}

client.once(Events.ClientReady, readyClient => {
  console.log(
    `BlockWave Bot is online as ${readyClient.user.tag}`
  );
});

client.on(Events.Error, error => {
  console.error("Discord client error:", error);
});

process.on("unhandledRejection", error => {
  console.error("Unhandled promise rejection:", error);
});

startBot();