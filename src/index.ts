import { readConfig, setUser } from "./config";
import { createUser, deleteAllUsers, getUserByName, getUsers } from "./db/queries/users";


type CommandHandler = (cmdName: string, ...args: string[]) => Promise<void>;

type CommandRegistry = Record<string, CommandHandler>;

function registerCommand(registry: CommandRegistry, cmdName: string, handler: CommandHandler) {
    if (registry[cmdName] === undefined) {
        registry[cmdName] = handler;
    }
}

async function runCommand(registry: CommandRegistry, cmdName: string, ...args: string[]) {
    if (registry[cmdName] !== undefined) {
        await registry[cmdName](cmdName, ...args);
    }
}

async function handlerLogin(cmdName: string, ...args: string[]): Promise<void> {
    const username = args[0];
    if (username === undefined) {
        throw Error('username is required');
    }
    const user = await getUserByName(username);
    if (user === undefined) {
        throw Error(`user '${username}' doesn't exist`);
    }
    const cfg = readConfig();
    setUser(cfg, username);
    console.log("User has been set to", username);
}

async function handlerRegister(cmdName: string, ...args: string[]): Promise<void> {
    const username = args[0];
    if (username === undefined) {
        throw Error('username is required');
    }
    const existingUser = await getUserByName(username);
    if (existingUser !== undefined) {
        throw Error(`user '${username}' already exists`);
    }
    const createdUser = await createUser(username);
    const cfg = readConfig();
    setUser(cfg, username);
    console.log(`user ${username} was created`);
    console.log(createdUser);
}

async function handlerReset(cmdName: string, ...args: string[]): Promise<void> {
    const results = await deleteAllUsers();
    if (results === undefined) {
        throw Error('database reset not successful')
    }
    console.log(`deleted ${results.length} records from the users table`);
};

async function handlerUsers(cmdName: string, ...args: string[]): Promise<void> {
    const results = await getUsers();
    if (results === undefined) {
        throw Error('reading users not successful')
    }
    const currentUser = readConfig().currentUserName;
    results.forEach((user) => {
        console.log('*', user.name, user.name === currentUser ? '(current)' : '');
    });
};

async function main() {
    const registry: CommandRegistry = {};
    registerCommand(registry, "login", handlerLogin);
    registerCommand(registry, "register", handlerRegister);
    registerCommand(registry, "reset", handlerReset);
    registerCommand(registry, "users", handlerUsers);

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
