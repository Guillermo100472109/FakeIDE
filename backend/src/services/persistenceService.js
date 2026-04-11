import fs from "node:fs/promises";
import path from "node:path";
import { config } from "../config.js";
import { createDefaultState, getStateSnapshot, replaceState } from "../store/state.js";

async function ensureDataDirectory() {
  await fs.mkdir(path.dirname(config.dataFile), { recursive: true });
}

export async function loadPersistedState() {
  await ensureDataDirectory();

  try {
    const fileContents = await fs.readFile(config.dataFile, "utf8");
    const parsed = JSON.parse(fileContents);
    replaceState(parsed);
  } catch (error) {
    if (error.code === "ENOENT") {
      replaceState(createDefaultState());
      await persistState();
      return;
    }

    throw error;
  }
}

export async function persistState() {
  await ensureDataDirectory();
  await fs.writeFile(config.dataFile, JSON.stringify(getStateSnapshot(), null, 2));
}
