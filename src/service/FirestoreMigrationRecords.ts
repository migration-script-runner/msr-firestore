import { userInfo } from 'node:os';
import { MigrationScript } from '@migration-script-runner/core';
import type { IMigrationInfo, IMigrationScript } from '@migration-script-runner/core';
import type { DocumentData } from '@google-cloud/firestore';
import type { IFirestoreDB } from '../interface/IFirestoreDB';

type HistoryRecord = IMigrationInfo & DocumentData;

interface MigrationHistoryCollection {
    doc(id: string): {
        create(data: DocumentData): Promise<unknown>;
        delete(): Promise<unknown>;
    };
    get(): Promise<{docs: Array<{id: string; data(): unknown}>}>;
}

/** Persists Core migration history in a dedicated Firestore collection. */
export class FirestoreMigrationRecords implements IMigrationScript<IFirestoreDB> {
    /**
     * Creates a history repository for a Firestore collection.
     *
     * @param collection - Collection used for MSR migration records.
     * @param currentUsername - Host username provider used when migration metadata has no username.
     */
    constructor(
        private readonly collection: MigrationHistoryCollection,
        private readonly currentUsername: () => string = () => userInfo().username,
    ) {}

    /**
     * Loads recorded migrations in ascending numeric timestamp order.
     *
     * @returns Core migration records ordered oldest first.
     * @throws {TypeError} If a stored document does not match the Core history contract.
     */
    async getAllExecuted(): Promise<MigrationScript<IFirestoreDB>[]> {
        const snapshot = await this.collection.get();
        const migrations = snapshot.docs.map((document) => {
            const record = parseHistoryRecord(document.data());
            if (document.id !== String(record.timestamp)) {
                throw new TypeError('Firestore migration history document ID does not match its timestamp.');
            }
            const migration = new MigrationScript<IFirestoreDB>(record.name, '', record.timestamp);
            Object.assign(migration, record);
            return migration;
        });
        return migrations.sort((left, right) => left.timestamp - right.timestamp);
    }

    /**
     * Adds a record without overwriting an existing migration timestamp.
     *
     * @param details - Core migration execution metadata.
     * @returns A promise resolved after Firestore creates the history document.
     * @throws If the timestamp is already recorded or Firestore rejects the write.
     */
    async save(details: IMigrationInfo): Promise<void> {
        const record: HistoryRecord = {
            timestamp: details.timestamp,
            name: details.name,
            username: details.username || this.currentUsername() || 'unknown',
            startedAt: details.startedAt,
            finishedAt: details.finishedAt,
        };

        if (details.result !== undefined) record.result = details.result;
        if (details.checksum !== undefined) record.checksum = details.checksum;
        if (details.dryRun !== undefined) record.dryRun = details.dryRun;

        await this.collection.doc(String(details.timestamp)).create(record);
    }

    /**
     * Removes a migration history record by its Core timestamp.
     *
     * @param timestamp - Numeric Core migration timestamp.
     * @returns A promise resolved after Firestore deletes the document.
     */
    async remove(timestamp: number): Promise<void> {
        await this.collection.doc(String(timestamp)).delete();
    }
}

function parseHistoryRecord(value: unknown): IMigrationInfo {
    if (!isRecord(value)
        || typeof value.timestamp !== 'number'
        || typeof value.name !== 'string'
        || typeof value.username !== 'string'
        || typeof value.startedAt !== 'number'
        || typeof value.finishedAt !== 'number'
        || (value.result !== undefined && typeof value.result !== 'string')
        || (value.checksum !== undefined && typeof value.checksum !== 'string')
        || (value.dryRun !== undefined && typeof value.dryRun !== 'boolean')) {
        throw new TypeError('Firestore migration history contains an invalid record.');
    }

    return {
        timestamp: value.timestamp,
        name: value.name,
        username: value.username,
        startedAt: value.startedAt,
        finishedAt: value.finishedAt,
        ...(typeof value.result === 'string' ? {result: value.result} : {}),
        ...(typeof value.checksum === 'string' ? {checksum: value.checksum} : {}),
        ...(typeof value.dryRun === 'boolean' ? {dryRun: value.dryRun} : {}),
    };
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
