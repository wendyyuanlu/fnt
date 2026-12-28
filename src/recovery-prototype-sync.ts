import type {Workbook} from './model';
import {mergeSyncWorkbooks} from './sync-merge';

export async function reconcileRecoveryBooks(base:Workbook,local:Workbook,remote:Workbook):Promise<{book?:Workbook;cloud?:Workbook;conflicts:string[]}> {
  const merged=mergeSyncWorkbooks(base,local,remote);
  return {book:merged.conflicts.length?undefined:merged.local,cloud:merged.conflicts.length?undefined:merged.remote,conflicts:merged.conflicts};
}
