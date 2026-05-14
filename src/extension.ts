import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';

export function activate(context: vscode.ExtensionContext) {
    console.log('Phantom Pilot is now active!');

    const participant = vscode.chat.createChatParticipant('phantom-pilot.agent', async (request, context, response, token) => {
        const config = vscode.workspace.getConfiguration('phantomPilot');
        let agentsFolder = config.get<string>('agentsFolder');

        if (!agentsFolder) {
            response.markdown('Please configure the `phantomPilot.agentsFolder` setting to use agents. It should point to an absolute folder path containing markdown files, or configure via environment variable.');
            return;
        }

        // Handle path expansion if it has ~ or environment variables
        agentsFolder = agentsFolder.replace(/^~(?=$|\/|\\)/, process.env.HOME || process.env.USERPROFILE || '');
        agentsFolder = agentsFolder.replace(/%([^%]+)%/g, (_, n) => process.env[n] || '');
        agentsFolder = agentsFolder.replace(/\$([A-Z_]+[A-Z0-9_]*)/gi, (_, n) => process.env[n] || '');

        let files: string[] = [];
        try {
            files = fs.readdirSync(agentsFolder).filter(file => file.endsWith('.md'));
        } catch (e: any) {
            response.markdown(`Error reading agents folder \`${agentsFolder}\`: ${e.message}`);
            return;
        }

        if (files.length === 0) {
            response.markdown(`No markdown files found in the agents folder: \`${agentsFolder}\``);
            return;
        }

        const promptText = request.prompt.trim();
        const firstWord = promptText.split(' ')[0];
        
        let targetAgentFile = '';
        let userPrompt = promptText;

        // handle 'ls' command
        if (firstWord.toLowerCase() === 'ls') {
            const agentList = files.map(f => `- \`${f.replace('.md', '')}\``).join('\n');
            response.markdown(`Here are your available agents:\n${agentList}`);
            return;
        }

        // check if first word matches an agent
        const matchedFile = files.find(f => f.toLowerCase() === `${firstWord.toLowerCase()}.md` || f.toLowerCase() === firstWord.toLowerCase());
        
        if (matchedFile) {
            targetAgentFile = path.join(agentsFolder, matchedFile);
            userPrompt = promptText.substring(firstWord.length).trim();
        } else {
            // default to listing agents
            const agentList = files.map(f => `- \`${f.replace('.md', '')}\``).join('\n');
            response.markdown(`Please specify an agent as the first word. Available agents:\n${agentList}\n\nExample: \`@phantom agentName your prompt here\``);
            return;
        }

        if (!userPrompt) {
             response.markdown(`Please provide a prompt for the agent **${matchedFile.replace('.md', '')}**.\nExample: \`@phantom ${firstWord} your prompt here\``);
             return;
        }

        // Read the agent's markdown file
        let agentInstructions = '';
        try {
            agentInstructions = fs.readFileSync(targetAgentFile, 'utf-8');
        } catch (e: any) {
            response.markdown(`Error reading agent file \`${targetAgentFile}\`: ${e.message}`);
            return;
        }

        response.progress(`Consulting agent ${matchedFile.replace('.md', '')}...`);

        try {
            const [model] = await vscode.lm.selectChatModels({ vendor: 'copilot' });
            if (!model) {
                response.markdown('Error: Copilot chat model not found. Make sure GitHub Copilot Chat is installed and active.');
                return;
            }

            const messages = [
                vscode.LanguageModelChatMessage.User(`You are an AI assistant adopting the following persona/instructions:\n\n${agentInstructions}\n\nUser request: ${userPrompt}`)
            ];

            const chatResponse = await model.sendRequest(messages, {}, token);
            for await (const chunk of chatResponse.text) {
                response.markdown(chunk);
            }
        } catch (err: any) {
            response.markdown(`Error: ${err.message}`);
        }
    });

    participant.iconPath = new vscode.ThemeIcon('hubot');

    const reloadCommand = vscode.commands.registerCommand('phantomPilot.reloadAgents', () => {
        const config = vscode.workspace.getConfiguration('phantomPilot');
        let agentsFolder = config.get<string>('agentsFolder');

        if (!agentsFolder) {
            vscode.window.showErrorMessage('Phantom Pilot: Agents folder is not configured.');
            return;
        }

        // Handle path expansion
        agentsFolder = agentsFolder.replace(/^~(?=$|\/|\\)/, process.env.HOME || process.env.USERPROFILE || '');
        agentsFolder = agentsFolder.replace(/%([^%]+)%/g, (_, n) => process.env[n] || '');
        agentsFolder = agentsFolder.replace(/\$([A-Z_]+[A-Z0-9_]*)/gi, (_, n) => process.env[n] || '');

        try {
            const files = fs.readdirSync(agentsFolder).filter(file => file.endsWith('.md'));
            vscode.window.showInformationMessage(`Phantom Pilot: Successfully reloaded ${files.length} agents.`);
        } catch (e: any) {
            vscode.window.showErrorMessage(`Phantom Pilot: Error reading agents folder: ${e.message}`);
        }
    });

    context.subscriptions.push(participant, reloadCommand);
}

export function deactivate() {}
