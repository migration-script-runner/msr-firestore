import { BackupMode, Config, RollbackStrategy, TransactionMode } from '@migration-script-runner/core';

/**
 * Configuration for the MSR Cloud Firestore adapter.
 *
 * Authentication is resolved by the Google Cloud SDK through Application Default
 * Credentials. Set `projectId` when the application cannot infer its project.
 */
export class FirestoreConfig extends Config {
    /**
     * Optional Google Cloud project ID. Leave unset when the SDK can infer it.
     */
    projectId?: string;

    constructor() {
        super();
        this.tableName = 'msr_migrations';
        this.transaction.mode = TransactionMode.NONE;
        this.backupMode = BackupMode.MANUAL;
        this.rollbackStrategy = RollbackStrategy.NONE;
        this.locking.enabled = false;
    }
}

/**
 * Ensures the Core settings match the Firestore adapter's supported execution model.
 *
 * @param config - Resolved Firestore configuration.
 * @throws {TypeError} When Core-managed transactions, backup/rollback, or locking are enabled.
 */
export function assertSupportedFirestoreConfig(config: FirestoreConfig): void {
    const isSupported = config.transaction.mode === TransactionMode.NONE
        && config.backupMode === BackupMode.MANUAL
        && config.rollbackStrategy === RollbackStrategy.NONE
        && config.locking.enabled === false;

    if (isSupported) return;

    throw new TypeError(
        'Firestore adapter requires transaction.mode NONE, backupMode MANUAL, rollbackStrategy NONE, and locking disabled.'
    );
}
