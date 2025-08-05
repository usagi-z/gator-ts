import { exit } from "process";
import { readConfig, setUser } from "./config";


type CommandHandler = (cmdName: string, ...args: string[]) => void;

type CommandRegistry = Record<string, CommandHandler>;

function registerCommand(registry: CommandRegistry, cmdName: string, handler: CommandHandler) {
    if (registry[cmdName] === undefined) {
        registry[cmdName] = handler;
    }
}

function runCommand(registry: CommandRegistry, cmdName: string, ...args: string[]) {
    if (registry[cmdName] !== undefined) {
        registry[cmdName](cmdName, ...args);
    }
}

function handlerLogin(cmdName: string, ...args: string[]): void {
    const username = args[0];
    if (username === undefined) {
        throw Error('username is required');
    }
    const cfg = readConfig();
    setUser(cfg, username);
    console.log("User has been set to", username);
}

function main() {
    const registry: CommandRegistry = {};
    registerCommand(registry, "login", handlerLogin);

    const args = process.argv.splice(2);

    const cmdName = args.shift()
    if (cmdName === undefined) {
        console.log('no command provided');
        process.exit(1);
    }

    try {
        runCommand(registry, cmdName, ...args);
    } catch (e: any) {
        console.log(e.message);
        process.exit(1);
    }
}

main();
