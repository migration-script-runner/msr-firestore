import type { Transaction } from '@google-cloud/firestore';
import { Firestore } from '@google-cloud/firestore';
import type { CollectionReference, DocumentReference } from '@google-cloud/firestore';
import type { IFirestoreDB } from '../interface/IFirestoreDB';

/**
 * Cloud Firestore connection wrapper used by migrations and Core.
 */
export class FirestoreDB implements IFirestoreDB {
    readonly firestore: Firestore;
    [key: string]: unknown;

    /**
     * Wraps an initialized Cloud Firestore client.
     *
     * @param firestore - Google Cloud Firestore server SDK client.
     */
    constructor(firestore: Firestore) {
        this.firestore = firestore;
    }

    /**
     * Checks connectivity with a lightweight Firestore collection listing.
     *
     * @returns Whether the Firestore service answered successfully.
     */
    async checkConnection(): Promise<boolean> {
        try {
            await this.firestore.listCollections();
            return true;
        } catch {
            return false;
        }
    }

    /**
     * Runs a Firestore callback transaction.
     *
     * @param callback - Firestore transaction work; Firestore may invoke it again after contention.
     * @returns The callback result after Firestore commits the transaction.
     */
    runTransaction<T>(callback: (transaction: Transaction) => Promise<T>): Promise<T> {
        return this.firestore.runTransaction(callback);
    }

    /**
     * Gets a collection reference for migration reads and writes.
     *
     * @param collectionPath - Firestore collection path.
     * @returns The collection reference.
     */
    collection(collectionPath: string): CollectionReference {
        return this.firestore.collection(collectionPath);
    }

    /**
     * Gets a document reference for migration reads and writes.
     *
     * @param documentPath - Firestore document path.
     * @returns The document reference.
     */
    doc(documentPath: string): DocumentReference {
        return this.firestore.doc(documentPath);
    }

    /**
     * Closes the underlying Firestore client.
     *
     * @returns A promise resolved after the client terminates.
     */
    close(): Promise<void> {
        return this.firestore.terminate();
    }
}
