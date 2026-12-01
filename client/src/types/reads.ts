export interface TblRead { order: number; bullet: string; linkedCard: string; }
export interface TblReadsResponse { client: string; section: string; period: string; reads: TblRead[]; sectionReads?: TblRead[]; pending: boolean; }
