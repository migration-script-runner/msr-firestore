import type { Config, IDB, IRunnerOptions } from '@migration-script-runner/core';

/**
 * Minimal Core runner options exposed by the package toolchain.
 *
 * This type alias does not provide a functional Firestore adapter. The real
 * adapter API is planned for issue #7.
 *
 * @template TDB - Database interface extending Core's `IDB` contract.
 * @template TConfig - Configuration type extending Core's `Config` class.
 */
export type FirestoreRunnerOptions<
    TDB extends IDB = IDB,
    TConfig extends Config = Config
> = IRunnerOptions<TDB, TConfig>;
