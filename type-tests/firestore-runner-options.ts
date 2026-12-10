// Compile-only public API test: this package currently exposes Core runner
// options as a type, not a runtime Firestore adapter.
import { Config } from '@migration-script-runner/core';
import type { IDB } from '@migration-script-runner/core';
import type { FirestoreRunnerOptions } from '@migration-script-runner/firestore';

interface TestDatabase extends IDB {
    readonly databaseName: string;
}

class TestConfig extends Config {
    readonly testSetting = true;
}

const defaultOptions: FirestoreRunnerOptions = {};
const typedOptions: FirestoreRunnerOptions<TestDatabase, TestConfig> = {
    config: new TestConfig()
};

const defaultConfig: Config | undefined = defaultOptions.config;
const typedConfig: TestConfig | undefined = typedOptions.config;

void defaultConfig;
void typedConfig;
