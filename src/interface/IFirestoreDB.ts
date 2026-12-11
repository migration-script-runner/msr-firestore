import type { ICallbackTransactionalDB } from '@migration-script-runner/core';
import type { Transaction } from '@google-cloud/firestore';
import type { CollectionReference, DocumentReference, Firestore } from '@google-cloud/firestore';

/**
 * Firestore database surface provided to migration scripts.
 *
 * The SDK client is available for collection/document operations. Explicit callback
 * transactions are supported; Core does not wrap whole migrations in transactions.
 */
export interface IFirestoreDB extends ICallbackTransactionalDB<Transaction> {
    /** Underlying Cloud Firestore client. */
    readonly firestore: Firestore;

    /** Returns a Firestore collection reference. */
    collection(collectionPath: string): CollectionReference;

    /** Returns a Firestore document reference. */
    doc(documentPath: string): DocumentReference;

    /** Closes the SDK client. */
    close(): Promise<void>;
}
