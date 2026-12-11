import { Config, RollbackStrategy, TransactionMode } from '@migration-script-runner/core';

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
        this.rollbackStrategy = RollbackStrategy.NONE;
    }
}
