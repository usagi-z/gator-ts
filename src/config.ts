import fs from "fs";
import os from "os";
import path from "path";

type Config = {
    dbUrl: string;
    currentUserName: string;
}

function getConfigFilePath(): string {
    return path.join(os.homedir(), ".gatorconfig.json");
}

function writeConfig(cfg: Config) {
    const rawConfig = { db_url: cfg.dbUrl, current_user_name: cfg.currentUserName };
    fs.writeFileSync(getConfigFilePath(), JSON.stringify(rawConfig));
}

function validateConfig(rawConfig: any): Config {
    return {
        dbUrl: rawConfig.db_url,
        currentUserName: rawConfig.current_user_name,
    }
}

export function readConfig(): Config {
    const rawConfig = JSON.parse(
        fs.readFileSync(getConfigFilePath(), { encoding: 'utf-8' })
    );

    return validateConfig(rawConfig);
};

export function setUser(cfg: Config, user: string) {
    cfg.currentUserName = user;
    writeConfig(cfg);
};
