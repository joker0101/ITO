import { rmSync, mkdirSync } from "node:fs";

// Тесты работают на временной встроенной БД, боевую не трогают.
const dir = "/tmp/sever-test-db";
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
process.env.SEVER_DATA_DIR = dir;
