# Phantom Pilot

Phantom Pilot is a VS Code extension that allows you to configure custom agents for GitHub Copilot Chat using simple Markdown files. 

## Features

- Create as many custom agents as you want.
- Define agent instructions and personas in `.md` files.
- Talk to your agents directly from GitHub Copilot Chat in VS Code.

## Setup

1. Create a folder anywhere on your machine (e.g. `D:/AgentsLocation` or `~/my-agents`) to store your agents.
2. Inside that folder, create markdown files (e.g., `reviewer.md`, `debugger.md`). The name of the file will become the name of the agent.
3. Open your VS Code Settings (UI or JSON).
4. Search for `Phantom Pilot: Agents Folder` or `phantomPilot.agentsFolder` and set it to the path of the folder you created in step 1. You can use environment variables like `$HOME` or `%USERPROFILE%`.

## Usage

In your Copilot Chat window, mention `@phantom` followed by the name of the agent you want to consult, and then your prompt.

**Example:**
```
@phantom reviewer Can you review this python script?
```

The extension will read `reviewer.md`, pass its contents as the system instruction to Copilot, and return the response!

## Requirements
- VS Code 1.90+
- GitHub Copilot Chat extension installed and activated.
