import type { ISchemaVersion } from '@migration-script-runner/core';
import type { IFirestoreDB } from '../interface/IFirestoreDB';
import { FirestoreMigrationRecords } from './FirestoreMigrationRecords';

/** Implements Core schema-history lifecycle for Firestore collections. */
export class FirestoreSchemaVersion implements ISchemaVersion<IFirestoreDB> {
    readonly migrationRecords: FirestoreMigrationRecords;

    /**
     * Connects schema-history operations to the configured Firestore collection.
     *
     * @param db - Firestore database wrapper.
     * @param tableName - Collection name used to store migration history.
     */
    constructor(private readonly db: IFirestoreDB, tableName: string) {
        this.migrationRecords = new FirestoreMigrationRecords(db.collection(tableName));
    }

    /**
     * Checks whether the named collection currently contains a document.
     *
     * @param tableName - Firestore collection name.
     * @returns Whether the collection contains at least one document.
     */
    async isInitialized(tableName: string): Promise<boolean> {
        return (await this.db.collection(validateCollectionName(tableName)).limit(1).get()).empty === false;
    }

    /**
     * Validates the collection name; Firestore creates collections on first document write.
     *
     * @param tableName - Firestore collection name.
     * @returns `true` when the collection name is valid.
     */
    async createTable(tableName: string): Promise<boolean> {
        validateCollectionName(tableName);
        return true;
    }

    /**
     * Firestore has no fixed collection schema, so validation checks only the collection path.
     *
     * @param tableName - Firestore collection name.
     * @returns `true` when the collection name is valid.
     */
    async validateTable(tableName: string): Promise<boolean> {
        validateCollectionName(tableName);
        return true;
    }
}

function validateCollectionName(tableName: string): string {
    if (tableName.trim().length === 0 || tableName.includes('/')) {
        throw new TypeError('Firestore migration history must use a non-empty collection name without "/".');
    }
    return tableName;
}
