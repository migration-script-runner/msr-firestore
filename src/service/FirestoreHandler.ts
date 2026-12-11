import { TransactionMode } from '@migration-script-runner/core';
import type { IDatabaseMigrationHandler } from '@migration-script-runner/core';
import { Firestore } from '@google-cloud/firestore';
import { version } from '../../package.json';
import type { IFirestoreDB } from '../interface/IFirestoreDB';
import type { FirestoreConfig } from '../model/FirestoreConfig';
import { FirestoreDB } from './FirestoreDB';
import { FirestoreSchemaVersion } from './FirestoreSchemaVersion';

/** Composes the Firestore client and Core migration history services. */
export class FirestoreHandler implements IDatabaseMigrationHandler<IFirestoreDB> {
    readonly db: IFirestoreDB;
    readonly schemaVersion: FirestoreSchemaVersion;

    private constructor(readonly cfg: FirestoreConfig, firestore: Firestore) {
        if (cfg.transaction.mode !== TransactionMode.NONE) {
            throw new TypeError('Firestore adapter requires transaction.mode NONE; use explicit Firestore callback transactions when needed.');
        }
        this.db = new FirestoreDB(firestore);
        this.schemaVersion = new FirestoreSchemaVersion(this.db, cfg.tableName);
    }

    /**
     * Creates a Firestore client using ADC and the optional project ID.
     *
     * @param cfg - Adapter configuration resolved by Core.
     * @returns A handler with the Firestore client and migration-history services.
     * @throws {TypeError} If Core-managed transaction modes are requested.
     */
    static async getInstance(cfg: FirestoreConfig): Promise<FirestoreHandler> {
        if (cfg.transaction.mode !== TransactionMode.NONE) {
            throw new TypeError('Firestore adapter requires transaction.mode NONE; use explicit Firestore callback transactions when needed.');
        }
        const firestore = new Firestore({projectId: cfg.projectId});
        return new FirestoreHandler(cfg, firestore);
    }

    /**
     * Returns a human-readable handler name.
     *
     * @returns The display name used by Core.
     */
    getName(): string {
        return 'Cloud Firestore Handler';
    }

    /**
     * Returns this adapter package version.
     *
     * @returns The version from package metadata.
     */
    getVersion(): string {
        return version;
    }
}
