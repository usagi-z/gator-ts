import { exit } from "process";
import { readConfig, setUser } from "./config";


type CommandHandler = (cmdName: string, ...args: string[]) => Promise<void>;

type CommandRegistry = Record<string, CommandHandler>;

function registerCommand(registry: CommandRegistry, cmdName: string, handler: CommandHandler) {
    if (registry[cmdName] === undefined) {
        registry[cmdName] = handler;
    }
}

async function runCommand(registry: CommandRegistry, cmdName: string, ...args: string[]) {
    if (registry[cmdName] !== undefined) {
        registry[cmdName](cmdName, ...args);
    }
}

async function handlerLogin(cmdName: string, ...args: string[]): Promise<void> {
    const username = args[0];
    if (username === undefined) {
        throw Error('username is required');
    }
    const cfg = readConfig();
    setUser(cfg, username);
    console.log("User has been set to", username);
}

async function main() {
    const registry: CommandRegistry = {};
    registerCommand(registry, "login", handlerLogin);

    const args = process.argv.splice(2);

    const cmdName = args.shift()
    if (cmdName === undefined) {
        console.log('no command provided');
        process.exit(1);
    }

    try {
        await runCommand(registry, cmdName, ...args);
    } catch (e: any) {
        console.log(e.message);
        process.exit(1);
    }
    process.exit(0);
}

main();
