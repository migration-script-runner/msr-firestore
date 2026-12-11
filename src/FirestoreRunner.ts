import { MigrationScriptRunner } from '@migration-script-runner/core';
import type { Config, IDB, IRunnerDependencies, IRunnerOptions } from '@migration-script-runner/core';
import { FirestoreHandler } from './service/FirestoreHandler';
import type { IFirestoreDB } from './interface/IFirestoreDB';
import { FirestoreConfig } from './model/FirestoreConfig';

/**
 * Public configuration accepted by the Cloud Firestore runner factory.
 *
 * @template TDB - Database type extending Core's `IDB` contract.
 * @template TConfig - Configuration type extending Core's `Config` class.
 */
export type FirestoreRunnerOptions<
    TDB extends IDB = IFirestoreDB,
    TConfig extends Config = FirestoreConfig
> = IRunnerOptions<TDB, TConfig>;

/**
 * MSR Core migration runner backed by Cloud Firestore.
 *
 * Use `getInstance()` for asynchronous initialization and `close()` when finished.
 */
export class FirestoreRunner extends MigrationScriptRunner<IFirestoreDB, FirestoreHandler, FirestoreConfig> {
    private constructor(dependencies: IRunnerDependencies<IFirestoreDB, FirestoreHandler, FirestoreConfig>) {
        super(dependencies);
    }

    /**
     * Resolves configuration, opens the Firestore client, and creates the runner.
     *
     * @param options - Optional Firestore configuration and Core services.
     * @returns An initialized Firestore migration runner.
     * @throws If configuration, credentials, or handler initialization fails.
     * @example
     * ```ts
     * const config = new FirestoreConfig();
     * config.projectId = 'my-project';
     * config.folder = './migrations';
     * const runner = await FirestoreRunner.getInstance({config});
     * await runner.up();
     * await runner.close();
     * ```
     */
    static override getInstance(options: FirestoreRunnerOptions): Promise<FirestoreRunner> {
        return this.createInstance(
            options,
            () => new FirestoreConfig(),
            (config) => FirestoreHandler.getInstance(config),
            (dependencies) => new FirestoreRunner(dependencies),
        );
    }

    /**
     * Returns the underlying Cloud Firestore client for application operations.
     *
     * @returns The Google Cloud Firestore SDK client.
     */
    getDatabase(): IFirestoreDB['firestore'] {
        return this.handler.db.firestore;
    }

    /**
     * Closes the Firestore client after migrations or application work is complete.
     *
     * @returns A promise resolved after the client terminates.
     */
    async close(): Promise<void> {
        await this.handler.db.close();
    }
}
