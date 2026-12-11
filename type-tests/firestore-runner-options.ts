// Compile-only public API test for the Firestore runner and database contracts.
import { Config } from '@migration-script-runner/core';
import type { IDB } from '@migration-script-runner/core';
import { FirestoreConfig, FirestoreRunner, type FirestoreRunnerOptions } from '@migration-script-runner/firestore';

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
const firestoreOptions: FirestoreRunnerOptions = {config: new FirestoreConfig()};
const runnerFactory: typeof FirestoreRunner.getInstance = FirestoreRunner.getInstance;

const defaultConfig: Config | undefined = defaultOptions.config;
const typedConfig: TestConfig | undefined = typedOptions.config;

void defaultConfig;
void typedConfig;
void firestoreOptions;
void runnerFactory;
